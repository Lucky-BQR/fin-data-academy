# -*- coding: utf-8 -*-
"""
脚本 02：全球跨资产核心 ETF 双动量轮动 + 波动率目标控仓回测引擎
-------------------------------------------------------------------------
最适合 10 万 ~ 50 万个人低频实盘落地的核心量化策略范本：
  1. 严格使用「昨日及以前收盘数据」算信号并执行 weights.shift(1)（彻底杜绝未来函数！）
  2. 每周最后一个交易日调仓（大幅降低换手摩擦与滑点）
  3. 动量过滤：仅保留 40 日动量 > 0 且相对强弱排名前 3 的强势 ETF；若风险资产集体走弱则自动切换至国债 ETF 避险
  4. 波动率倒数配权 + 目标年化波动率 10% 动态控仓（防单边闪崩深坑）
  5. 独立汇报样本内 (前 65% IS) vs 样本外 (后 35% OOS) 绩效，并同屏对比「漏写 shift(1) 未来函数假圣杯」反面教材！
"""

from __future__ import annotations

import importlib.util
from pathlib import Path
import numpy as np
import pandas as pd

# 无头模式绘高清图，兼容 Windows/Linux/服务器无桌面环境
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
OUTPUT_DIR = BASE_DIR / "output"

ETF_UNIVERSE = {
    "510300": "沪深300ETF",
    "510500": "中证500ETF",
    "513100": "纳指100ETF",
    "518880": "黄金ETF",
    "511010": "国债ETF",
}

# 设置中文字体回退链，避免图表中文方块
plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "PingFang SC", "DejaVu Sans"]
plt.rcParams["axes.unicode_minus"] = False


def load_close_panel() -> pd.DataFrame:
    pq_path = DATA_DIR / "etf_close_panel.parquet"
    csv_path = DATA_DIR / "etf_close_panel.csv"
    if pq_path.exists():
        try:
            return pd.read_parquet(pq_path).sort_index()
        except Exception:
            pass
    if csv_path.exists():
        return pd.read_csv(csv_path, index_col=0, parse_dates=True).sort_index()
    print("[初始化] 未检测到本地行情缓存，正在自动调用 01 脚本生成 5 年多资产演示数据...")
    spec = importlib.util.spec_from_file_location("fetch_mod", BASE_DIR / "01_fetch_akshare_etf.py")
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    panel = mod.generate_synthetic_etf_panel()
    mod.save_panel(panel, "自动生成演示面板")
    return panel


def compute_metrics(rets: pd.Series, rf_annual: float = 0.02) -> dict[str, float]:
    rets = rets.dropna()
    n = len(rets)
    if n < 10:
        return {"CAGR": 0.0, "AnnVol": 0.0, "Sharpe": 0.0, "MaxDD": 0.0, "Calmar": 0.0}
    nav = (1.0 + rets).cumprod()
    cagr = float(np.power(nav.iloc[-1], 252.0 / n) - 1.0)
    ann_vol = float(rets.std(ddof=1) * np.sqrt(252.0))
    rf_daily = rf_annual / 252.0
    sharpe = float(((rets.mean() - rf_daily) / max(rets.std(ddof=1), 1e-9)) * np.sqrt(252.0))
    dd = nav / nav.cummax() - 1.0
    max_dd = float(dd.min())
    calmar = float(cagr / abs(max_dd)) if max_dd < -1e-6 else 0.0
    return {"CAGR": cagr, "AnnVol": ann_vol, "Sharpe": sharpe, "MaxDD": max_dd, "Calmar": calmar}


def run_etf_rotation_backtest(
    close: pd.DataFrame,
    mom_window: int = 40,
    vol_window: int = 20,
    top_k: int = 3,
    target_vol: float = 0.10,
    cost_bps: float = 5.0,
    rebalance_freq: int = 5,
    safe_asset: str = "511010",
) -> dict[str, object]:
    rets = close.pct_change().fillna(0.0)
    mom = close / close.shift(mom_window) - 1.0
    rolling_vol = (rets.rolling(vol_window).std() * np.sqrt(252.0)).clip(lower=0.04)

    target_weights = pd.DataFrame(0.0, index=close.index, columns=close.columns)
    last_w = pd.Series(0.0, index=close.columns)

    for idx in range(max(mom_window, vol_window) + 1, len(close)):
        if idx % rebalance_freq != 0:
            target_weights.iloc[idx] = last_w
            continue

        row_mom = mom.iloc[idx]
        row_vol = rolling_vol.iloc[idx]

        # 绝对动量过滤 (>0) + 相对动量排序取前 top_k
        positive = row_mom[row_mom > 0.0].sort_values(ascending=False)
        selected = list(positive.index[:top_k])

        w = pd.Series(0.0, index=close.columns)
        if not selected:
            # 所有资产动量为负：全额切换至避险国债 ETF
            if safe_asset in close.columns:
                w[safe_asset] = 1.0
        else:
            # 波动率倒数配权（低波资产配高权重、高波资产降权重）
            inv_vol = 1.0 / row_vol[selected]
            raw_w = inv_vol / inv_vol.sum()
            # 按组合历史波动率缩放到目标年化波动率（不加杠杆，上限 1.0）
            est_port_vol = float(np.sqrt(np.sum((raw_w * row_vol[selected]) ** 2)))
            scale = min(1.0, target_vol / max(est_port_vol, 0.03))
            w[selected] = raw_w * scale
            # 剩余未用风险预算自动停泊在国债安全港
            if safe_asset in close.columns and w.sum() < 1.0:
                w[safe_asset] += 1.0 - w.sum()

        # 单一风险资产硬性仓位上限（非避险国债最高不超过 45%）
        for c in w.index:
            if c != safe_asset and w[c] > 0.45:
                excess = w[c] - 0.45
                w[c] = 0.45
                if safe_asset in w.index:
                    w[safe_asset] += excess

        last_w = w
        target_weights.iloc[idx] = w

    # 【铁律】严格 shift(1)：昨日收盘算出的目标权重，只能吃今日收益！
    exec_weights = target_weights.shift(1).fillna(0.0)
    turnover = exec_weights.diff().abs().sum(axis=1).fillna(0.0)
    cost_rate = cost_bps / 10000.0

    gross_ret = (exec_weights * rets).sum(axis=1)
    net_ret = gross_ret - turnover * cost_rate

    # 基准 1：等权买入并持有 5 只 ETF；基准 2：单买沪深300 ETF
    eq_bench_ret = rets.mean(axis=1)
    hs300_ret = rets["510300"] if "510300" in rets.columns else eq_bench_ret

    # 【反面教材】故意漏写 shift(1) 拿当日权重乘当日收益（演示未来函数有多危险！）
    cheat_ret = (target_weights * rets).sum(axis=1)

    split_idx = int(len(close) * 0.65)
    split_date = close.index[split_idx]

    return {
        "net_ret": net_ret,
        "gross_ret": gross_ret,
        "eq_bench_ret": eq_bench_ret,
        "hs300_ret": hs300_ret,
        "cheat_ret": cheat_ret,
        "exec_weights": exec_weights,
        "ann_turnover": float(turnover.mean() * 252.0),
        "split_date": split_date,
        "full_metrics": compute_metrics(net_ret),
        "is_metrics": compute_metrics(net_ret.iloc[:split_idx]),
        "oos_metrics": compute_metrics(net_ret.iloc[split_idx:]),
        "bench_metrics": compute_metrics(eq_bench_ret),
        "hs300_metrics": compute_metrics(hs300_ret),
        "cheat_metrics": compute_metrics(cheat_ret),
    }


def save_report_chart(res: dict[str, object]) -> Path:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUTPUT_DIR / "02_etf_rotation_report.png"

    net_nav = (1.0 + res["net_ret"]).cumprod()
    eq_nav = (1.0 + res["eq_bench_ret"]).cumprod()
    hs300_nav = (1.0 + res["hs300_ret"]).cumprod()
    cheat_nav = (1.0 + res["cheat_ret"]).cumprod()

    net_dd = (net_nav / net_nav.cummax() - 1.0) * 100.0
    hs300_dd = (hs300_nav / hs300_nav.cummax() - 1.0) * 100.0
    split_date = res["split_date"]

    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(11, 7), sharex=True, gridspec_kw={"height_ratios": [2.2, 1]})
    fig.patch.set_facecolor("#0B111E")

    for ax in (ax1, ax2):
        ax.set_facecolor("#0F172A")
        ax.tick_params(colors="#94A3B8", labelsize=9)
        ax.grid(color="#334155", linestyle="--", linewidth=0.5, alpha=0.45)
        for sp in ax.spines.values():
            sp.set_color("#334155")

    ax1.plot(net_nav.index, net_nav, color="#10B981", lw=2.2, label="跨资产动量+波动率控仓 (费后真实)")
    ax1.plot(eq_nav.index, eq_nav, color="#38BDF8", lw=1.4, linestyle="--", label="5只ETF等权持有基准")
    ax1.plot(hs300_nav.index, hs300_nav, color="#94A3B8", lw=1.3, alpha=0.85, label="单买沪深300 ETF")
    ax1.plot(cheat_nav.index, cheat_nav, color="#F43F5E", lw=1.4, linestyle=":", label="反面教材: 漏写shift(1)未来函数")
    ax1.axvspan(split_date, net_nav.index[-1], color="#38BDF8", alpha=0.08, label="样本外盲测区 (OOS 35%)")
    ax1.set_title("FinData Quant Starter · 跨资产 ETF 双动量轮动与波动率控仓回测报告", color="#F8FAFC", fontsize=12, fontweight="bold", pad=10)
    ax1.set_ylabel("累计净值", color="#CBD5E1", fontsize=10)
    ax1.legend(loc="upper left", facecolor="#0B111E", edgecolor="#334155", labelcolor="#E2E8F0", fontsize=8.5)

    ax2.fill_between(net_dd.index, net_dd, 0, color="#10B981", alpha=0.25)
    ax2.plot(net_dd.index, net_dd, color="#10B981", lw=1.6, label="策略水下回撤 (%)")
    ax2.plot(hs300_dd.index, hs300_dd, color="#F43F5E", lw=1.2, alpha=0.8, label="沪深300水下回撤 (%)")
    ax2.axvspan(split_date, net_nav.index[-1], color="#38BDF8", alpha=0.08)
    ax2.set_ylabel("回撤 (%)", color="#CBD5E1", fontsize=10)
    ax2.legend(loc="lower left", facecolor="#0B111E", edgecolor="#334155", labelcolor="#E2E8F0", fontsize=8.5)

    plt.tight_layout()
    plt.savefig(out_path, dpi=150, facecolor=fig.get_facecolor())
    plt.close(fig)
    return out_path


def main() -> None:
    close = load_close_panel()
    res = run_etf_rotation_backtest(close)
    out_img = save_report_chart(res)

    print("\n================ 跨资产 ETF 双动量 + 波动率控仓回测体检表 ================")
    rows = [
        ("策略全周期 (费后真实)", res["full_metrics"]),
        ("  ├─ 样本内 (IS 前65%)", res["is_metrics"]),
        ("  └─ 样本外 (OOS后35%)", res["oos_metrics"]),
        ("基准：5只ETF等权持有", res["bench_metrics"]),
        ("基准：单买沪深300 ETF", res["hs300_metrics"]),
        ("警告：漏写shift(1)假圣杯", res["cheat_metrics"]),
    ]
    print(f"{'组合/阶段':<26} {'年化CAGR':>9} {'年化波动':>9} {'夏普SR':>8} {'最大回撤':>9} {'卡玛Calmar':>10}")
    print("-" * 76)
    for label, m in rows:
        print(
            f"{label:<24} {m['CAGR']*100:>8.2f}% {m['AnnVol']*100:>8.2f}% "
            f"{m['Sharpe']:>8.2f} {m['MaxDD']*100:>8.2f}% {m['Calmar']:>10.2f}"
        )

    print("-" * 76)
    print(f"年化双边换手率: {res['ann_turnover']:.2f} 倍/年 | 样本外起止分界日: {res['split_date'].strftime('%Y-%m-%d')}")
    latest_w = res["exec_weights"].iloc[-1]
    print("\n--- 最新一期目标参考权重（供次日开盘人工终审核查）---")
    for code, w in latest_w.items():
        if w > 0.001:
            print(f"  {code} ({ETF_UNIVERSE.get(code, code)}): {w * 100:.1f}%")
    print(f"\n[高清绩效对比图已保存] {out_img}")


if __name__ == "__main__":
    main()
