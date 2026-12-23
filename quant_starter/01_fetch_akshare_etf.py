# -*- coding: utf-8 -*-
"""
脚本 01：免费拉取全球跨资产核心 ETF 历史行情并落盘本地冷存储（CSV + Parquet）
-------------------------------------------------------------------------
覆盖个人低频大类轮动最经典的 5 大低相关高流动性 ETF：
  - 510300 : 沪深300 ETF（中国大盘核心权益）
  - 510500 : 中证500 ETF（中国中盘成长权益）
  - 513100 : 纳指100 ETF（美国全球科技权益）
  - 518880 : 黄金 ETF   （跨周期抗通胀与避险锚）
  - 511010 : 国债 ETF   （长久期利率债安全港）

用法：
  python 01_fetch_akshare_etf.py              # 优先通过 AKShare 拉取真实行情；若未装库或断网自动提示并降级生成演示面板
  python 01_fetch_akshare_etf.py --demo       # 强制生成 5 年（1260 交易日）高拟真多体制离线行情面板（秒级运行）
"""

from __future__ import annotations

import argparse
from pathlib import Path
import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"

ETF_UNIVERSE = {
    "510300": "沪深300ETF",
    "510500": "中证500ETF",
    "513100": "纳指100ETF",
    "518880": "黄金ETF",
    "511010": "国债ETF",
}


def fetch_real_etf_panel(start_date: str = "20190101", end_date: str = "20261231") -> pd.DataFrame:
    """使用免费开源库 AKShare 拉取东财前复权 ETF 日线收盘价，并对齐公共交易日。"""
    import akshare as ak  # 按需导入，未安装时优雅降级

    series_map: dict[str, pd.Series] = {}
    for code, cn_name in ETF_UNIVERSE.items():
        print(f"[AKShare] 正在拉取 {code} ({cn_name}) ...")
        df = ak.fund_etf_hist_em(
            symbol=code,
            period="daily",
            start_date=start_date,
            end_date=end_date,
            adjust="qfq",
        )
        if df is None or df.empty:
            raise RuntimeError(f"未能获取到 {code} 的历史行情")
        df["日期"] = pd.to_datetime(df["日期"])
        s = df.set_index("日期")["收盘"].astype(float).sort_index()
        series_map[code] = s

    panel = pd.DataFrame(series_map).sort_index().ffill().dropna()
    return panel


def generate_synthetic_etf_panel(n_days: int = 1260, seed: int = 202606) -> pd.DataFrame:
    """
    生成 5 年（1260 个交易日）高度贴近真实跨资产相关性与多阶段宏观体制的演示行情：
    - 阶段 1 (0~320)  ：权益牛市主升浪，债市震荡
    - 阶段 2 (320~620)：通胀冲击与成长回调，黄金/商品走强
    - 阶段 3 (620~900)：流动性紧缩闪崩，国债与黄金强势避险
    - 阶段 4 (900~1260)：样本外 OOS 新周期（美股科技+黄金趋势+A股反转修复）
    """
    rng = np.random.default_rng(seed)
    dates = pd.bdate_range("2021-01-04", periods=n_days)

    # 设定 5 大资产底层相关性矩阵（沪深300、中证500、纳指100、黄金、国债）
    corr = np.array([
        [1.00, 0.84, 0.25, 0.05, -0.22],
        [0.84, 1.00, 0.22, 0.06, -0.18],
        [0.25, 0.22, 1.00, 0.12, -0.10],
        [0.05, 0.06, 0.12, 1.00,  0.28],
        [-0.22, -0.18, -0.10, 0.28, 1.00],
    ])
    chol = np.linalg.cholesky(corr)
    vols = np.array([0.0125, 0.0155, 0.0145, 0.0088, 0.0028])

    rets = np.zeros((n_days, 5))
    for t in range(n_days):
        if t < 320:
            mu = np.array([0.00075, 0.00095, 0.00085, 0.00025, 0.00010])
            v_mult = 1.0
        elif t < 620:
            mu = np.array([-0.00055, -0.00045, -0.00025, 0.00065, 0.00022])
            v_mult = 1.25
        elif t < 900:
            mu = np.array([-0.00085, -0.00110, 0.00075, 0.00070, 0.00032])
            v_mult = 1.35
        else:
            # 样本外 OOS 新体制
            mu = np.array([0.00065, 0.00080, 0.00060, 0.00055, 0.00018])
            v_mult = 1.10

        z = chol @ rng.standard_normal(5)
        rets[t] = np.clip(mu + z * vols * v_mult, -0.095, 0.095)

    init_prices = np.array([4.20, 6.50, 1.15, 3.80, 122.0])
    prices = init_prices * np.cumprod(1.0 + rets, axis=0)
    panel = pd.DataFrame(prices, index=dates, columns=list(ETF_UNIVERSE.keys()))
    panel.index.name = "date"
    return panel.round(4)


def save_panel(panel: pd.DataFrame, source_tag: str) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    csv_path = DATA_DIR / "etf_close_panel.csv"
    panel.to_csv(csv_path, encoding="utf-8-sig")
    print(f"[落盘成功] CSV 已保存至: {csv_path} ({len(panel)} 个交易日 × {panel.shape[1]} 只核心 ETF | 来源: {source_tag})")

    # 若环境安装了 pyarrow / fastparquet，同步写入工业级 Parquet 列式文件
    try:
        pq_path = DATA_DIR / "etf_close_panel.parquet"
        panel.to_parquet(pq_path)
        print(f"[落盘成功] Parquet 列式库已同步保存至: {pq_path}")
    except Exception:
        print("[提示] 当前环境未安装 pyarrow，已自动使用 CSV 存储（安装 `pip install pyarrow` 后可开启 Parquet 毫秒读取）")


def main() -> None:
    parser = argparse.ArgumentParser(description="拉取 5 大跨资产核心 ETF 历史收盘价并落盘本地库")
    parser.add_argument("--demo", action="store_true", help="强制生成 5 年高拟真离线演示数据（断网可跑）")
    args = parser.parse_args()

    if args.demo:
        panel = generate_synthetic_etf_panel()
        save_panel(panel, "离线高拟真多体制演示数据")
    else:
        try:
            panel = fetch_real_etf_panel()
            save_panel(panel, "AKShare 东方财富真实前复权日线")
        except Exception as exc:
            print(f"[降级提示] 实时拉取 AKShare 未成功（原因: {exc}）。")
            print("[降级提示] 自动切换为 5 年高拟真跨资产演示面板，保证后续全部脚本立即跑通！")
            panel = generate_synthetic_etf_panel()
            save_panel(panel, "离线高拟真多体制演示数据(降级)")

    print("\n--- 最新 5 个交易日收盘价预览 ---")
    print(panel.tail(5))


if __name__ == "__main__":
    main()
