# -*- coding: utf-8 -*-
"""
脚本 04：统计套利协整检验 (Engle-Granger) + OU 半衰期 + Z-Score 硬止损配对实战
-------------------------------------------------------------------------
用完整可运行数学代码演练统计套利 4 大核心支柱（绝不把“高相关性”误当成“协整”！）：
  1. 构造一对共享同一非平稳随机趋势、但价差服从 Ornstein-Uhlenbeck (OU) 均值回归的跨品种资产 (Asset A / Asset B)
  2. 在前 60% 样本内用 OLS 回归估算对冲比率 β，计算残差价差 S_t = ln(A_t) - β·ln(B_t)
  3. 对残差价差做 Dickey-Fuller 单位根 t 检验 + AR(1) 估算精准 OU 回归半衰期 HL = -ln(2)/ln(φ)
  4. 按 2×HL 设定滚动均值窗口，执行严格 shift(1) 的 Z-Score 开平仓（|Z|>1.8 进、|Z|<0.3 平、|Z|>3.5 强平防结构破裂）！
"""

from __future__ import annotations

from pathlib import Path
import numpy as np
import pandas as pd

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = BASE_DIR / "output"

plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "PingFang SC", "DejaVu Sans"]
plt.rcParams["axes.unicode_minus"] = False


def simulate_cointegrated_pair(n_days: int = 600, seed: int = 202612) -> pd.DataFrame:
    """生成受同一产业基本面驱动的一对协整资产（如工商银行 vs 建设银行 / 焦煤 vs 焦炭）。"""
    rng = np.random.default_rng(seed)
    dates = pd.bdate_range("2023-09-01", periods=n_days)

    # 共同非平稳随机游走因子（带温和牛熊漂移）
    common_shocks = rng.normal(0.0002, 0.013, size=n_days)
    log_b = np.log(50.0) + np.cumsum(common_shocks)

    # 平稳 OU 均值回归价差（真实理论半衰期 ≈ 14 个交易日 => phi = exp(-ln2/14) ≈ 0.9517）
    phi_true = float(np.exp(-np.log(2.0) / 14.0))
    spread = np.zeros(n_days)
    for t in range(1, n_days):
        spread[t] = phi_true * spread[t - 1] + rng.normal(0.0, 0.011)

    true_beta = 1.18
    log_a = 0.25 + true_beta * log_b + spread
    return pd.DataFrame({"A": np.exp(log_a), "B": np.exp(log_b)}, index=dates)


def dickey_fuller_and_ou_halflife(spread: pd.Series) -> dict[str, float]:
    """
    纯 NumPy 实现标准 Dickey-Fuller 单位根 t 检验 + OU 半衰期估算（零外部依赖，同时兼容 statsmodels）。
    方程：ΔS_t = α + γ · S_{t-1} + ε_t   (其中 φ = 1 + γ)
    """
    s = spread.dropna().values
    s_lag = s[:-1]
    ds = np.diff(s)

    X = np.column_stack([np.ones(len(s_lag)), s_lag])
    coef, *_ = np.linalg.lstsq(X, ds, rcond=None)
    gamma = float(coef[1])
    resid = ds - X @ coef
    sigma2 = float(np.sum(resid ** 2) / max(len(ds) - 2, 1))
    cov_beta = sigma2 * np.linalg.inv(X.T @ X)
    se_gamma = float(np.sqrt(cov_beta[1, 1]))
    df_t_stat = gamma / max(se_gamma, 1e-9)

    phi = 1.0 + gamma
    halflife = float(-np.log(2.0) / np.log(phi)) if 0.0 < phi < 1.0 else np.inf
    return {"df_t_stat": df_t_stat, "phi": phi, "halflife_days": halflife}


def run_pairs_trading_lab() -> None:
    prices = simulate_cointegrated_pair()
    log_p = np.log(prices)
    split_idx = int(len(prices) * 0.60)
    split_date = prices.index[split_idx]

    # 1. 仅使用前 60% 样本内数据估算对冲比率 β（严禁全样本偷看未来！）
    X_is = np.column_stack([np.ones(split_idx), log_p["B"].iloc[:split_idx].values])
    y_is = log_p["A"].iloc[:split_idx].values
    alpha_hat, beta_hat = np.linalg.lstsq(X_is, y_is, rcond=None)[0]

    # 2. 用样本内锁定好的 β 计算全周期价差并检验平稳性与 OU 半衰期
    spread = log_p["A"] - beta_hat * log_p["B"] - alpha_hat
    ou_info = dickey_fuller_and_ou_halflife(spread.iloc[:split_idx])

    # 窗口严格取 OU 半衰期的 2 倍（约束在 15~60 日）
    win = int(np.clip(round(ou_info["halflife_days"] * 2.0), 15, 60))
    roll_mean = spread.rolling(win).mean()
    roll_std = spread.rolling(win).std().clip(lower=1e-6)
    z_score = (spread - roll_mean) / roll_std

    # 3. 状态机生成持仓信号：+1 代表「做多 A、做空 β份 B」（押注价差向上回归）；-1 代表反向
    pos = np.zeros(len(prices))
    for i in range(win, len(prices)):
        z = float(z_score.iloc[i])
        prev = pos[i - 1]
        if abs(z) > 3.5:
            # 极端结构破裂硬止损（防 LME 镍逼仓式单边拉爆！）
            pos[i] = 0.0
        elif prev == 0.0:
            if z < -1.8:
                pos[i] = 1.0
            elif z > 1.8:
                pos[i] = -1.0
        elif prev > 0.0:
            pos[i] = 0.0 if z > -0.3 else 1.0
        else:
            pos[i] = 0.0 if z < 0.3 else -1.0

    pos_s = pd.Series(pos, index=prices.index)
    # 严格 shift(1) 执行配对套利收益（双边按 1/(1+beta) 资金归一化，扣单边 8bp 成本）
    ret_a = prices["A"].pct_change().fillna(0.0)
    ret_b = prices["B"].pct_change().fillna(0.0)
    pair_unit_ret = (ret_a - beta_hat * ret_b) / (1.0 + abs(beta_hat))

    exec_pos = pos_s.shift(1).fillna(0.0)
    turnover = exec_pos.diff().abs().fillna(0.0)
    net_ret = exec_pos * pair_unit_ret - turnover * (8.0 / 10000.0)
    nav = (1.0 + net_ret).cumprod()

    def quick_sr(s: pd.Series) -> tuple[float, float, float]:
        cagr = float(np.power((1.0 + s).cumprod().iloc[-1], 252.0 / len(s)) - 1.0)
        sr = float(s.mean() / max(float(s.std(ddof=1)), 1e-9) * np.sqrt(252.0))
        nv = (1.0 + s).cumprod()
        mdd = float((nv / nv.cummax() - 1.0).min())
        return cagr, sr, mdd

    full_cagr, full_sr, full_mdd = quick_sr(net_ret.iloc[win:])
    oos_cagr, oos_sr, oos_mdd = quick_sr(net_ret.iloc[split_idx:])

    print("\n================ 协整检验与 OU 半衰期配对套利体检报告 ================")
    print(f"样本内 OLS 对冲比率 β       : {beta_hat:.4f} (真实生成值 1.1800)")
    print(f"Dickey-Fuller 检验 t 值     : {ou_info['df_t_stat']:.2f} (临界值 -3.37 以下为 95% 显著协整平稳)")
    print(f"OU 均值回归半衰期 (HalfLife): {ou_info['halflife_days']:.1f} 个交易日  =>  自动采用 {win} 日滚动窗口")
    print("-" * 74)
    print(f"全周期费后表现 | 年化: {full_cagr*100:+.2f}% | 夏普: {full_sr:.2f} | 最大回撤: {full_mdd*100:.2f}%")
    print(f"样本外 OOS表现 | 年化: {oos_cagr*100:+.2f}% | 夏普: {oos_sr:.2f} | 最大回撤: {oos_mdd*100:.2f}%")

    # 绘高清价差 Z-Score 信号与配对套利净值图
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    out_img = OUTPUT_DIR / "04_cointegration_pairs.png"
    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(11, 6.8), sharex=True, gridspec_kw={"height_ratios": [1.5, 1.3]})
    fig.patch.set_facecolor("#0B111E")
    for ax in (ax1, ax2):
        ax.set_facecolor("#0F172A")
        ax.tick_params(colors="#94A3B8", labelsize=9)
        ax.grid(color="#334155", linestyle="--", linewidth=0.5, alpha=0.45)
        for sp in ax.spines.values():
            sp.set_color("#334155")

    ax1.plot(nav.index, nav, color="#14B8A6", lw=2.2, label="协整配对市场中性净值 (费后)")
    ax1.axvspan(split_date, nav.index[-1], color="#38BDF8", alpha=0.08, label="样本外盲测区 (OOS 40%)")
    ax1.set_title(f"统计套利协整配对实战 · β={beta_hat:.2f} | OU半衰期={ou_info['halflife_days']:.1f}日 | OOS夏普={oos_sr:.2f}", color="#F8FAFC", fontsize=12, fontweight="bold")
    ax1.set_ylabel("策略净值", color="#CBD5E1")
    ax1.legend(loc="upper left", facecolor="#0B111E", edgecolor="#334155", labelcolor="#E2E8F0", fontsize=8.5)

    ax2.plot(z_score.index, z_score, color="#E2E8F0", lw=1.2, label="价差滚动 Z-Score")
    ax2.axhline(1.8, color="#F43F5E", linestyle="--", lw=1.0, label="±1.8σ 开仓阈值")
    ax2.axhline(-1.8, color="#10B981", linestyle="--", lw=1.0)
    ax2.axhline(3.5, color="#F59E0B", linestyle=":", lw=1.0, label="±3.5σ 结构破裂止损红线")
    ax2.axhline(-3.5, color="#F59E0B", linestyle=":", lw=1.0)
    ax2.axvspan(split_date, nav.index[-1], color="#38BDF8", alpha=0.08)
    ax2.set_ylabel("Z-Score (σ)", color="#CBD5E1")
    ax2.legend(loc="upper left", ncol=3, facecolor="#0B111E", edgecolor="#334155", labelcolor="#E2E8F0", fontsize=8)

    plt.tight_layout()
    plt.savefig(out_img, dpi=150, facecolor=fig.get_facecolor())
    plt.close(fig)
    print(f"[高清配对套利图已保存] {out_img}")


if __name__ == "__main__":
    run_pairs_trading_lab()
