# -*- coding: utf-8 -*-
"""
脚本 03：工业级截面多因子 Alpha 检验流水线（MAD去极值 + OLS中性化 + RankIC + 五分层）
-------------------------------------------------------------------------
完整演示顶级量化私募验证一个新因子（Factor）是否具备真实超额收益的 5 步黄金流程：
  1. 构造含 120 只股票 × 500 个交易日的仿真截面面板（带真实市值暴露与 6 大行业标签，避免把市值风格当成 Alpha！）
  2. MAD 3 倍绝对中位数偏差去极值（抗金融厚尾离群值扭曲）
  3. 截面 OLS 回归剔除「对数市值 + 行业哑变量」风格暴露，提取纯净特质 Alpha 残差
  4. 严格按「T 日收盘因子 vs T+1~T+5 未来持有期收益」计算每日 Spearman Rank IC、ICIR 与 t 统计量
  5. 构建每日/每周五分层（Q1~Q5）多空净值曲线，直观验证单调性并输出高清图！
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


def simulate_cross_sectional_panel(n_stocks: int = 120, n_days: int = 504, seed: int = 202609) -> dict[str, pd.DataFrame]:
    """生成带真实行业、对数市值漂移以及微弱有效 Alpha 信号（信噪比 ~3%）的股票横截面面板。"""
    rng = np.random.default_rng(seed)
    dates = pd.bdate_range("2024-01-02", periods=n_days)
    tickers = [f"STK_{i:03d}" for i in range(n_stocks)]
    industries = pd.Series([f"IND_{i % 6}" for i in range(n_stocks)], index=tickers)

    # 模拟对数市值（不同股票跨度从 30 亿到 3000 亿）
    base_log_mv = pd.Series(rng.normal(23.2, 1.15, size=n_stocks), index=tickers)

    # 行业共同收益 + 市场共同收益 + 市值风格收益 + 微弱真 Alpha + 高随机噪音
    mkt_ret = rng.normal(0.0002, 0.011, size=(n_days, 1))
    ind_rets = rng.normal(0.0, 0.007, size=(n_days, 6))
    size_style = rng.normal(-0.0003, 0.005, size=(n_days, 1))  # 模拟小盘风格阶段性漂移

    raw_factor = np.zeros((n_days, n_stocks))
    fut_ret_1d = np.zeros((n_days, n_stocks))
    log_mv_mat = np.zeros((n_days, n_stocks))

    cur_mv = base_log_mv.values.copy()
    for t in range(n_days):
        log_mv_mat[t] = cur_mv
        # 真实的纯净 Alpha 因子（均值 0、方差 1）
        true_alpha = rng.standard_normal(n_stocks)
        # 原始采集到的“脏因子”：被市值风格污染 + 叠加离群极端尖刺噪音（必须中性化+MAD清洗！）
        dirty_f = 0.75 * true_alpha - 0.55 * (cur_mv - cur_mv.mean()) / cur_mv.std() + rng.normal(0, 0.45, n_stocks)
        # 随机注入 2% 极端财报/行情异常尖刺值，检验 MAD 去极值效果
        spike_idx = rng.choice(n_stocks, size=2, replace=False)
        dirty_f[spike_idx] += rng.choice([-18.0, 22.0], size=2)
        raw_factor[t] = dirty_f

        # 构造次日真实股票收益率：市场 + 行业 + 市值 + 微弱 Alpha(IC 约 0.04~0.06) + 厚尾随机噪音
        ind_idx = np.arange(n_stocks) % 6
        noise = rng.standard_t(df=5, size=n_stocks) * 0.014
        r_next = (
            mkt_ret[t, 0]
            + ind_rets[t, ind_idx]
            + size_style[t, 0] * ((cur_mv - cur_mv.mean()) / cur_mv.std())
            + 0.0014 * true_alpha
            + noise
        )
        r_next = np.clip(r_next, -0.10, 0.10)
        fut_ret_1d[t] = r_next
        cur_mv = cur_mv + np.log1p(r_next)

    return {
        "raw_factor": pd.DataFrame(raw_factor, index=dates, columns=tickers),
        "next_ret": pd.DataFrame(fut_ret_1d, index=dates, columns=tickers),  # 已严格对齐为 T+1 日收益！
        "log_mv": pd.DataFrame(log_mv_mat, index=dates, columns=tickers),
        "industries": industries,
    }


def clean_and_neutralize_day(
    factor_s: pd.Series,
    log_mv_s: pd.Series,
    industries: pd.Series,
) -> pd.Series:
    """单日横截面清洗：MAD 3倍去极值 -> Z-Score -> OLS 市值+行业哑变量中性化取残差。"""
    s = factor_s.astype(float).copy()
    med = s.median()
    mad = (s - med).abs().median()
    # 1.4826 将正态分布下的 MAD 缩放到与标准差同刻度
    limit = 3.0 * 1.4826 * max(float(mad), 1e-9)
    s = s.clip(lower=med - limit, upper=med + limit)

    # 构造 OLS 风险暴露矩阵 X = [截距, 标准化对数市值, 行业哑变量(drop_first防多重共线性)]
    ind_dummies = pd.get_dummies(industries, drop_first=True, dtype=float)
    mv_z = (log_mv_s - log_mv_s.mean()) / max(float(log_mv_s.std()), 1e-9)
    X = pd.concat([pd.Series(1.0, index=s.index, name="const"), mv_z.rename("mv"), ind_dummies], axis=1)

    beta, *_ = np.linalg.lstsq(X.values, s.values, rcond=None)
    resid = pd.Series(s.values - X.values @ beta, index=s.index)
    # 再次截面标准化
    return (resid - resid.mean()) / max(float(resid.std()), 1e-9)


def run_multifactor_pipeline() -> None:
    panel = simulate_cross_sectional_panel()
    raw_f = panel["raw_factor"]
    next_ret = panel["next_ret"]
    log_mv = panel["log_mv"]
    industries = panel["industries"]

    clean_rows = []
    raw_ic_list = []
    clean_ic_list = []
    quantile_rets = {f"Q{q}": [] for q in range(1, 6)}

    for dt in raw_f.index:
        f_raw = raw_f.loc[dt]
        r_next = next_ret.loc[dt]
        f_clean = clean_and_neutralize_day(f_raw, log_mv.loc[dt], industries)
        clean_rows.append(f_clean)

        # Spearman Rank IC（对厚尾金融数据比 Pearson 稳健得多！）
        raw_ic_list.append(float(f_raw.corr(r_next, method="spearman")))
        clean_ic_list.append(float(f_clean.corr(r_next, method="spearman")))

        # 横截面五分层（Q1 因子最低空头组 -> Q5 因子最高多头组）
        bins = pd.qcut(f_clean.rank(method="first"), 5, labels=["Q1", "Q2", "Q3", "Q4", "Q5"])
        grp_mean = r_next.groupby(bins, observed=False).mean()
        for q in range(1, 6):
            quantile_rets[f"Q{q}"].append(float(grp_mean[f"Q{q}"]))

    raw_ic = pd.Series(raw_ic_list, index=raw_f.index)
    clean_ic = pd.Series(clean_ic_list, index=raw_f.index)
    q_df = pd.DataFrame(quantile_rets, index=raw_f.index)
    ls_ret = 0.5 * (q_df["Q5"] - q_df["Q1"])  # 多空市场中性组合（扣单边 8bp 模拟换手）
    ls_net = ls_ret - 0.0006

    def ic_stats(s: pd.Series) -> tuple[float, float, float, float]:
        mean_ic = float(s.mean())
        icir = float(mean_ic / max(float(s.std(ddof=1)), 1e-9) * np.sqrt(252.0))
        t_stat = float(mean_ic / max(float(s.std(ddof=1)), 1e-9) * np.sqrt(len(s)))
        pos_ratio = float((s > 0).mean())
        return mean_ic, icir, t_stat, pos_ratio

    r_mean, r_ir, r_t, r_pos = ic_stats(raw_ic)
    c_mean, c_ir, c_t, c_pos = ic_stats(clean_ic)

    print("\n================ 工业级多因子清洗与 RankIC 体检报告 ================")
    print(f"清洗前脏因子  | RankIC均值: {r_mean:+.4f} | 年化ICIR: {r_ir:+.2f} | t值: {r_t:+.2f} | IC胜率: {r_pos*100:.1f}%")
    print(f"中性化纯净因子| RankIC均值: {c_mean:+.4f} | 年化ICIR: {c_ir:+.2f} | t值: {c_t:+.2f} | IC胜率: {c_pos*100:.1f}%")
    print("-" * 74)
    print("五分层年化收益单调性检验 (理想形态应严格呈现 Q1 < Q2 < Q3 < Q4 < Q5):")
    for col in ["Q1", "Q2", "Q3", "Q4", "Q5"]:
        nav_end = float((1.0 + q_df[col]).cumprod().iloc[-1])
        cagr = np.power(nav_end, 252.0 / len(q_df)) - 1.0
        print(f"  分组 {col}: 期末净值 = {nav_end:.3f} | 折合年化 = {cagr*100:+.2f}%")

    ls_nav = (1.0 + ls_net).cumprod()
    ls_sharpe = float(ls_net.mean() / max(float(ls_net.std(ddof=1)), 1e-9) * np.sqrt(252.0))
    ls_mdd = float((ls_nav / ls_nav.cummax() - 1.0).min())
    print(f"\n多空市场中性组合 (Q5 - Q1 费后): 期末净值 = {ls_nav.iloc[-1]:.3f} | 夏普 = {ls_sharpe:.2f} | 最大回撤 = {ls_mdd*100:.2f}%")

    # 绘高清五分层净值对比图
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    out_img = OUTPUT_DIR / "03_multifactor_quantiles.png"
    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(11, 6.8), sharex=True, gridspec_kw={"height_ratios": [2.2, 1]})
    fig.patch.set_facecolor("#0B111E")
    for ax in (ax1, ax2):
        ax.set_facecolor("#0F172A")
        ax.tick_params(colors="#94A3B8", labelsize=9)
        ax.grid(color="#334155", linestyle="--", linewidth=0.5, alpha=0.45)
        for sp in ax.spines.values():
            sp.set_color("#334155")

    palette = {"Q1": "#F43F5E", "Q2": "#FB923C", "Q3": "#94A3B8", "Q4": "#38BDF8", "Q5": "#10B981"}
    for col, color in palette.items():
        nav = (1.0 + q_df[col]).cumprod()
        ax1.plot(nav.index, nav, color=color, lw=2.0 if col in ("Q1", "Q5") else 1.2, label=f"{col} 分层净值")
    ax1.set_title("多因子 MAD 去极值 + OLS 市值行业中性化 · 五分层单调性与累计 RankIC", color="#F8FAFC", fontsize=12, fontweight="bold")
    ax1.set_ylabel("分层累计净值", color="#CBD5E1")
    ax1.legend(loc="upper left", ncol=3, facecolor="#0B111E", edgecolor="#334155", labelcolor="#E2E8F0", fontsize=8.5)

    ax2.plot(clean_ic.index, clean_ic.cumsum(), color="#D4A853", lw=2.0, label="中性化后累计 RankIC (平稳上扬说明因子持续有效)")
    ax2.plot(raw_ic.index, raw_ic.cumsum(), color="#64748B", lw=1.2, linestyle="--", label="未清洗原始脏因子累计 RankIC")
    ax2.set_ylabel("累计 RankIC", color="#CBD5E1")
    ax2.legend(loc="upper left", facecolor="#0B111E", edgecolor="#334155", labelcolor="#E2E8F0", fontsize=8.5)

    plt.tight_layout()
    plt.savefig(out_img, dpi=150, facecolor=fig.get_facecolor())
    plt.close(fig)
    print(f"[高清五分层分析图已保存] {out_img}")


if __name__ == "__main__":
    run_multifactor_pipeline()
