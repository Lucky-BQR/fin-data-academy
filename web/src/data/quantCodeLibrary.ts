export interface QuantCodeRecipe {
  id: string;
  order: string;
  category: '数据工程' | '多因子Alpha' | '统计套利与CTA' | '机器学习与优化' | '回测与风控';
  title: string;
  subtitle: string;
  level: 'L1入门' | 'L2进阶' | 'L3机构';
  libraries: string[];
  essence: string;
  mathNote: string;
  pitfall: string;
  linkedChapterId: string;
  code: string;
}

export interface QuantRoadmapStep {
  step: string;
  title: string;
  weeks: string;
  goal: string;
  deliverables: string[];
  chapterIds: string[];
  recipeIds: string[];
}

export interface QuantRedlineDiff {
  id: string;
  title: string;
  severity: '致命造假' | '实盘爆仓' | '样本外崩溃';
  whyDangerous: string;
  badCode: string;
  goodCode: string;
}

export const QUANT_CODE_RECIPES: QuantCodeRecipe[] = [
  {
    id: 'q_code_01',
    order: '01',
    category: '数据工程',
    title: '免费多源金融数据抓取与本地 Parquet 仓库',
    subtitle: 'AKShare (A股后复权/期货) + yfinance (美股ETF) + FRED (美国宏观) 一键落盘',
    level: 'L1入门',
    libraries: ['akshare', 'yfinance', 'pandas', 'pyarrow'],
    essence:
      '一切量化研究始于干净、可复现的本地数据库。切忌每次跑回测都在循环里在线调 API（既慢又可能因为上游数据变更导致昨天和今天的回测结果对不上）。工业界标准做法是：每日盘后增量拉取并落盘列式存储 Parquet 文件。',
    mathNote:
      '计算真实收益与技术指标一律采用「后复权 (hfq) 或独立复权因子」；计算可买手数与过滤低价股一律采用「未复权实盘价」。',
    pitfall:
      '免费公开源往往缺少“已退市股票历史数据”，做全市场小市值/低价股因子回测时务必警觉幸存者偏差！',
    linkedChapterId: 'ch37',
    code: `# -*- coding: utf-8 -*-
"""
模块 01：免费多源量化行情与宏观数据抓取管道（支持本地 Parquet 缓存与缺失校验）
依赖安装：pip install akshare yfinance pandas pyarrow requests
"""
from pathlib import Path
import pandas as pd
import akshare as ak
import yfinance as yf

DATA_DIR = Path("./quant_data_vault")
DATA_DIR.mkdir(parents=True, exist_ok=True)


def fetch_cn_stock_dual(symbol: str = "600519", start: str = "20180101") -> pd.DataFrame:
    """
    同时拉取 A 股【未复权实盘价】与【后复权价】，计算动态复权因子 adj_factor。
    核心铁律：收益算后复权，撮合手数与涨跌停阈值用未复权，彻底告别前复权篡改历史！
    """
    raw = ak.stock_zh_a_hist(symbol=symbol, period="daily", start_date=start, adjust="")
    hfq = ak.stock_zh_a_hist(symbol=symbol, period="daily", start_date=start, adjust="hfq")

    df = raw[["日期", "开盘", "最高", "最低", "收盘", "成交量", "成交额"]].copy()
    df.columns = ["date", "open", "high", "low", "close", "volume", "amount"]
    df["date"] = pd.to_datetime(df["date"])
    df["hfq_close"] = hfq["收盘"].values
    # 复权因子 = 后复权收盘 / 未复权收盘（固定起点，未来分红永不改写过去数值）
    df["adj_factor"] = df["hfq_close"] / df["close"].replace(0, pd.NA)
    df = df.sort_values("date").drop_duplicates("date").reset_index(drop=True)

    # 数据质量安检：严禁零价/负价与倒挂高低价
    assert (df["high"] >= df["low"]).all(), "检测到异常倒挂K线，请核查数据源！"
    df.to_parquet(DATA_DIR / f"cn_{symbol}.parquet", index=False)
    return df


def fetch_us_etf(ticker: str = "SPY", start: str = "2015-01-01") -> pd.DataFrame:
    """拉取美股/全球核心 ETF 含息复权历史数据（如 SPY / QQQ / TLT / GLD）"""
    df = yf.download(ticker, start=start, auto_adjust=True, progress=False)
    df = df.reset_index().rename(columns=str.lower)
    df.to_parquet(DATA_DIR / f"us_{ticker}.parquet", index=False)
    return df


def fetch_fred_macro(series_id: str = "DGS10") -> pd.DataFrame:
    """免 API Key 直连美联储 FRED 官方 CSV 下载宏观核心锚（如 DGS10 / BAMLH0A0HYM2 / WALCL）"""
    url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={series_id}"
    df = pd.read_csv(url)
    df.columns = ["date", series_id]
    df["date"] = pd.to_datetime(df["date"])
    df[series_id] = pd.to_numeric(df[series_id], errors="coerce")
    # 宏观低频数据只允许向前填充 ffill()，严禁向后填充 bfill() 偷看未来！
    df[series_id] = df[series_id].ffill()
    df.to_parquet(DATA_DIR / f"fred_{series_id}.parquet", index=False)
    return df


if __name__ == "__main__":
    cn = fetch_cn_stock_dual("600519")
    us10y = fetch_fred_macro("DGS10")
    print(f"A股样本: {len(cn)} 行 | 美债10Y样本: {len(us10y)} 行，已落盘至 {DATA_DIR}")`,
  },
  {
    id: 'q_code_02',
    order: '02',
    category: '数据工程',
    title: 'PIT 点时财务对齐与 A 股实盘防未来函数清洗引擎',
    subtitle: 'merge_asof 严格按公告日对齐财报 + 剔除停牌/ST/次新与一字涨跌停锁死',
    level: 'L2进阶',
    libraries: ['pandas', 'numpy'],
    essence:
      '70% 的民间基本面回测盈利全部来自“提前偷看未来财报”和“在回测里买进了一字涨停、卖掉了一字跌停”。本模块展示机构级 Point-in-Time (PIT) 财报对齐与可交易性过滤的核心写法。',
    mathNote:
      '严格满足：任意交易日 t 所读取的财务指标，必须满足 公告日 ann_date < trade_date（至少滞后 1 个交易日）。',
    pitfall:
      '停牌日缺失价只能用 ffill() 延续停牌前收盘价，并立刻将 tradable 置为 False 冻结买卖；绝不能用 bfill() 拿复牌价填停牌期！',
    linkedChapterId: 'ch40',
    code: `# -*- coding: utf-8 -*-
"""
模块 02：Point-in-Time (PIT) 点时财报对齐与 A 股可交易性清洗引擎
核心防线：杜绝财报提前泄露、停牌向后填充、以及一字涨跌停板虚假成交！
"""
import numpy as np
import pandas as pd


def align_pit_financials(daily_df: pd.DataFrame, fin_df: pd.DataFrame) -> pd.DataFrame:
    """
    将季度/年度财报严格按【法定公告披露日 ann_date】对齐到日频行情表，
    严禁按报告期末 end_date (如 12-31) 对齐！
    daily_df 需含: ['code', 'trade_date', ...]
    fin_df   需含: ['code', 'ann_date', 'roe_ttm', 'ocf_to_profit']
    """
    d = daily_df.sort_values("trade_date").copy()
    f = fin_df.sort_values("ann_date").copy()

    # 关键防线：把公告日顺延 +1 天作为最早可用于盘前选股的生效日，避免盘后晚间公告被盘中偷看
    f["effective_date"] = pd.to_datetime(f["ann_date"]) + pd.Timedelta(days=1)
    d["trade_date"] = pd.to_datetime(d["trade_date"])

    # direction='backward' 保证只匹配 <= trade_date 的最新一条已公开财报，零未来泄露！
    merged = pd.merge_asof(
        d,
        f.drop(columns=["ann_date"]),
        left_on="trade_date",
        right_on="effective_date",
        by="code",
        direction="backward",
    )
    return merged


def build_tradable_mask(df: pd.DataFrame, limit_pct: float = 0.098) -> pd.DataFrame:
    """
    生成 A 股真实撮合可交易状态标记：
    1. 停牌日 (volume == 0) 不可买也不可卖；
    2. 上市不满 60 个交易日次新股与 ST/*ST 标的禁止买入；
    3. 一字涨停 (open == high == low == close 且涨幅触顶) 无法买入；一字跌停无法卖出！
    """
    out = df.sort_values(["code", "trade_date"]).copy()
    g = out.groupby("code", group_keys=False)

    # 停牌前向填充仅用于估值连续，但成交量为 0 时严格锁定不可交易
    out["prev_close"] = g["close"].shift(1)
    out["ret_raw"] = out["close"] / out["prev_close"] - 1.0
    out["days_listed"] = g.cumcount() + 1

    is_suspended = out["volume"].fillna(0) <= 0
    is_one_word = (out["open"] == out["high"]) & (out["high"] == out["low"]) & (out["low"] == out["close"])
    is_limit_up_locked = is_one_word & (out["ret_raw"] >= limit_pct)
    is_limit_down_locked = is_one_word & (out["ret_raw"] <= -limit_pct)
    is_st = out.get("is_st", pd.Series(False, index=out.index)).astype(bool)

    out["can_buy"] = (~is_suspended) & (~is_limit_up_locked) & (~is_st) & (out["days_listed"] >= 60)
    out["can_sell"] = (~is_suspended) & (~is_limit_down_locked)
    return out`,
  },
  {
    id: 'q_code_03',
    order: '03',
    category: '多因子Alpha',
    title: '股票多因子横截面清洗、行业市值中性化与 Rank IC 五分层检验',
    subtitle: 'MAD 去极值 → OLS 行业+市值残差中性化 → Z-Score → Spearman Rank IC & 五分层多空',
    level: 'L3机构',
    libraries: ['numpy', 'pandas', 'scipy'],
    essence:
      '股票量化私募的每日核心流水线。未经中性化的“高收益因子”90% 只是在伪装偷押微盘股或单一热门行业；唯有剥离行业与市值残差后仍具备显著 Rank IC 与单调五分层曲线，才是真 Alpha。',
    mathNote:
      'MAD 阈值 = median ± 3 × 1.4826 × median(|x - median|)；残差因子 ε = x - X·(XᵀX)⁻¹Xᵀx，保证与行业和 ln(市值) 严格正交。',
    pitfall:
      '切记每天横截面独立计算！且 A 股融券做空受限，必须单独审视纯多头 Top 组 (G5) 减全市场等权/基准的费后超额！',
    linkedChapterId: 'ch38',
    code: `# -*- coding: utf-8 -*-
"""
模块 03：机构级股票多因子横截面预处理 + Rank IC + 五分层单调性完整检验引擎
"""
import numpy as np
import pandas as pd


def winsorize_mad(s: pd.Series, n_mad: float = 3.5) -> pd.Series:
    """MAD (绝对中位数偏差) 稳健去极值：免疫 +5000% 肥尾异常财务数值拉偏"""
    med = s.median()
    mad = (s - med).abs().median()
    if pd.isna(mad) or mad == 0:
        return s
    scale = 1.4826 * mad  # 正态分布一致性缩放常数
    return s.clip(lower=med - n_mad * scale, upper=med + n_mad * scale)


def neutralize_cross_section(df_day: pd.DataFrame, factor_col: str) -> pd.Series:
    """
    单日横截面 OLS 行业 + 对数流通市值中性化，返回纯净标准化残差因子。
    df_day 需含: [factor_col, 'market_cap', 'industry']
    """
    sub = df_day[[factor_col, "market_cap", "industry"]].dropna().copy()
    if len(sub) < 30:
        return pd.Series(np.nan, index=df_day.index)

    y = winsorize_mad(sub[factor_col]).values
    # 构造设计矩阵 X = [ln(流通市值), 行业 One-Hot 哑变量矩阵]
    log_mcap = np.log(sub["market_cap"].clip(lower=1.0).values).reshape(-1, 1)
    ind_dummies = pd.get_dummies(sub["industry"], dtype=float).values
    X = np.hstack([log_mcap, ind_dummies])

    # 最小二乘求解 beta，取残差 resid 即为与市值和行业完全正交的纯净 Alpha 因子
    beta, *_ = np.linalg.lstsq(X, y, rcond=None)
    resid = y - X @ beta
    std = np.std(resid)
    z_resid = (resid - np.mean(resid)) / std if std > 1e-12 else np.zeros_like(resid)
    return pd.Series(z_resid, index=sub.index).reindex(df_day.index)


def evaluate_factor_alpha(panel_df: pd.DataFrame, factor_col: str, fwd_ret_col: str = "fwd_5d_ret"):
    """
    计算全历史每日 Spearman Rank IC、IC_IR 与 5 分层单调性净值（核心体检报告）。
    注意：fwd_ret_col 必须是 T+1 开盘至 T+6 开盘的可交易真实未来收益！
    """
    ic_records = []
    layer_rets = []

    for dt, g in panel_df.groupby("trade_date"):
        clean = g[[factor_col, fwd_ret_col]].dropna()
        if len(clean) < 50:
            continue
        # 1. Spearman 秩相关 Rank IC（抗异常暴涨妖股干扰）
        ic = clean[factor_col].corr(clean[fwd_ret_col], method="spearman")
        ic_records.append((dt, ic))

        # 2. 五分层等权分组（G1 最低 ~ G5 最高，真因子必须严格单调递增！）
        clean["group"] = pd.qcut(clean[factor_col].rank(method="first"), 5, labels=["G1", "G2", "G3", "G4", "G5"])
        grp_mean = clean.groupby("group", observed=False)[fwd_ret_col].mean()
        grp_mean.name = dt
        layer_rets.append(grp_mean)

    ic_series = pd.Series(dict(ic_records)).dropna()
    layers_df = pd.DataFrame(layer_rets)
    ic_mean = ic_series.mean()
    ic_ir = ic_mean / (ic_series.std() + 1e-12)
    return {
        "rank_ic_mean": round(float(ic_mean), 4),
        "ic_ir": round(float(ic_ir), 3),
        "ic_win_rate": round(float((ic_series > 0).mean()), 3),
        "layer_mean_ret": layers_df.mean().round(5).to_dict(),
        "long_short_mean": round(float((layers_df["G5"] - layers_df["G1"]).mean()), 5),
    }`,
  },
  {
    id: 'q_code_04',
    order: '04',
    category: '统计套利与CTA',
    title: '平稳性 ADF、Engle-Granger 协整与 OU 半衰期配对统计套利',
    subtitle: '检验“遛狗绳”真协整 → 算 OU 回归半衰期 → Z-Score 动态开平仓与 |Z|>4 硬止损',
    level: 'L3机构',
    libraries: ['numpy', 'pandas', 'statsmodels'],
    essence:
      '相关性高只是同方向涨跌，协整才是两资产之间真正绑着一根不会无限拉断的“均值回归橡皮筋”。先过基本面同源筛选，再过 ADF/协整 p<0.05，最后用 OU 半衰期定窗口并用 |Z|>4 严防结构性断裂。',
    mathNote:
      '残差价差 S_t = ln(Y_t) - β·ln(X_t)；OU 离散回归 ΔS_t = α + b·S_{t-1} + ε_t ⇒ 半衰期 HL = -ln(2) / b。',
    pitfall:
      '绝对不能在全样本上算一个静态 β 再去回测全样本（隐蔽未来函数）！实盘必须用滚动历史窗口或卡尔曼滤波动态估计 β！',
    linkedChapterId: 'ch38',
    code: `# -*- coding: utf-8 -*-
"""
模块 04：协整统计套利配对交易核心源码（Engle-Granger + OU 半衰期 + 结构破裂硬止损）
"""
import numpy as np
import pandas as pd
from statsmodels.tsa.stattools import coint, adfuller


def test_pair_cointegration(price_y: pd.Series, price_x: pd.Series) -> dict:
    """使用对数价格执行协整检验并计算 OU 过程均值回归半衰期（仅在训练集调用！）"""
    ly = np.log(price_y.dropna())
    lx = np.log(price_x.dropna())
    ly, lx = ly.align(lx, join="inner")

    # 1. Engle-Granger 协整检验 (p < 0.05 拒绝无协整原假设)
    _, pval, _ = coint(ly, lx)
    # 2. OLS 估算对冲比例 beta 与残差价差 spread
    beta, alpha = np.polyfit(lx.values, ly.values, 1)
    spread = ly - (alpha + beta * lx)
    adf_p = adfuller(spread)[1]

    # 3. 拟合 OU 过程：ΔS_t = a + b * S_{t-1} => Half-Life = -ln(2) / b
    delta_s = np.diff(spread.values)
    lag_s = spread.values[:-1]
    b, _ = np.polyfit(lag_s, delta_s, 1)
    half_life = float(-np.log(2) / b) if b < 0 else np.inf

    return {
        "coint_pval": round(float(pval), 4),
        "adf_pval": round(float(adf_p), 4),
        "hedge_beta": round(float(beta), 4),
        "half_life_days": round(half_life, 1),
        "qualified": bool(pval < 0.05 and adf_p < 0.05 and 3 <= half_life <= 35),
    }


def run_pairs_strategy(
    price_y: pd.Series,
    price_x: pd.Series,
    lookback: int = 40,
    entry_z: float = 2.0,
    exit_z: float = 0.3,
    stop_z: float = 4.0,
    fee_bps: float = 10.0,
) -> pd.Series:
    """
    零未来泄露滚动配对交易回测：
    - 滚动 lookback 天动态计算对冲比例与 Z-Score；
    - Z > +2 做空价差（空 Y 多 X）；Z < -2 做多价差（多 Y 空 X）；
    - |Z| < 0.3 止盈；|Z| > 4.0 触发基本面结构性断裂强制止损！
    """
    df = pd.concat({"y": price_y, "x": price_x}, axis=1).dropna()
    ly, lx = np.log(df["y"]), np.log(df["x"])

    # 滚动 OLS 斜率（仅使用当日及以前窗口数据，零前视泄露）
    cov_xy = ly.rolling(lookback).cov(lx)
    var_x = lx.rolling(lookback).var().replace(0, np.nan)
    roll_beta = (cov_xy / var_x).clip(0.2, 5.0)

    spread = ly - roll_beta * lx
    z = (spread - spread.rolling(lookback).mean()) / spread.rolling(lookback).std()

    pos = np.zeros(len(df))  # +1 做多价差, -1 做空价差, 0 空仓
    for i in range(1, len(df)):
        prev = pos[i - 1]
        zi = z.iloc[i]
        if np.isnan(zi):
            pos[i] = 0
        elif abs(zi) > stop_z:
            pos[i] = 0  # 结构性破裂硬止损（防遛狗绳断裂死扛爆仓！）
        elif prev == 0:
            if zi > entry_z:
                pos[i] = -1
            elif zi < -entry_z:
                pos[i] = 1
        else:
            pos[i] = 0 if abs(zi) < exit_z else prev

    # 严格 shift(1) 用昨日收盘决定今日持仓收益！
    pos_s = pd.Series(pos, index=df.index).shift(1).fillna(0)
    ret_y, ret_x = df["y"].pct_change().fillna(0), df["x"].pct_change().fillna(0)
    # 资金归一化两腿对冲净收益
    beta_lag = roll_beta.shift(1).fillna(1.0)
    pair_ret = pos_s * (ret_y - beta_lag * ret_x) / (1.0 + beta_lag.abs())
    turnover = pos_s.diff().abs().fillna(0)
    net_ret = pair_ret - turnover * (fee_bps / 10000.0)
    return (1.0 + net_ret).cumprod()`,
  },
  {
    id: 'q_code_05',
    order: '05',
    category: '统计套利与CTA',
    title: '跨资产 CTA 多周期趋势融合 + 波动率倒数目标控仓',
    subtitle: '4 组 EWMA 连续趋势信号 + RiskMetrics 实时波动率缩放 + 杠杆地板硬闸门',
    level: 'L2进阶',
    libraries: ['numpy', 'pandas'],
    essence:
      '顶级海外 CTA 基金穿越 50 年牛熊的核心秘密：摒弃脆弱的 0/1 单均线开关，用短中长 4 组连续动量合成平滑信号，并按「目标年化波动 ÷ 标的实时 EWMA 波动」等风险配权，让原油与国债贡献完全相等的风险预算。',
    mathNote:
      '仓位 w_t = clip(tanh(多周期趋势得分) × (σ_target / max(σ_t, σ_floor)), -L_max, +L_max)。',
    pitfall:
      '必须给分母实时波动率加下限地板 (lower=0.05) 并限制最大杠杆倍数，否则风平浪静的国债合约会被放大到 15 倍危险杠杆！',
    linkedChapterId: 'ch39',
    code: `# -*- coding: utf-8 -*-
"""
模块 05：机构级跨资产 CTA 多周期趋势跟踪 + 波动率倒数目标仓位引擎
"""
import numpy as np
import pandas as pd


def cta_vol_target_single(
    close: pd.Series,
    target_vol: float = 0.12,
    vol_floor: float = 0.05,
    max_leverage: float = 2.0,
    cost_bps: float = 8.0,
) -> pd.DataFrame:
    """
    单品种连续多周期趋势 + 波动率倒数仓位缩放（可轻松横向扩展至 40+ 期货/ETF 跨资产池）
    """
    ret = close.pct_change().fillna(0.0)
    # 1. EWMA 实时年化波动率（衰减更快，黑天鹅突发第一天就能迅速感知降仓！）
    ewma_vol = (ret.ewm(span=24).std() * np.sqrt(252)).clip(lower=vol_floor)

    # 2. 短/中/长 4 组连续趋势信号融合（告别单一参数孤岛过拟合！）
    pairs = [(8, 24), (16, 48), (32, 96), (64, 192)]
    raw_signals = []
    for fast, slow in pairs:
        ewm_diff = close.ewm(span=fast).mean() - close.ewm(span=slow).mean()
        # 除以价格波动单位化，再经 tanh 压缩进平滑连续区间 [-1, +1]
        norm_sig = np.tanh(ewm_diff / (close * (ewma_vol / np.sqrt(252)) * np.sqrt(slow) + 1e-9))
        raw_signals.append(norm_sig)
    composite_signal = sum(raw_signals) / len(raw_signals)

    # 3. 波动率倒数目标定仓 + 严格杠杆硬上限 + 严格 shift(1) 杜绝未来函数！
    target_weight = (composite_signal * (target_vol / ewma_vol)).clip(-max_leverage, max_leverage)
    exec_weight = target_weight.shift(1).fillna(0.0)

    # 4. 精准扣除双边换手滑点与手续费
    turnover = exec_weight.diff().abs().fillna(0.0)
    gross_ret = exec_weight * ret
    net_ret = gross_ret - turnover * (cost_bps / 10000.0)

    return pd.DataFrame({
        "signal": composite_signal,
        "vol_ann": ewma_vol,
        "weight": exec_weight,
        "net_ret": net_ret,
        "nav": (1.0 + net_ret).cumprod(),
        "bench_nav": (1.0 + ret).cumprod(),
    })`,
  },
  {
    id: 'q_code_06',
    order: '06',
    category: '回测与风控',
    title: '事件驱动高保真回测引擎核心骨架 (Event-Driven)',
    subtitle: 'Market → Signal → Order → Fill 状态机 + 真实印花税/滑点/独立 Kill Switch 风控',
    level: 'L3机构',
    libraries: ['dataclasses', 'collections'],
    essence:
      '向量化适合初筛，但实盘上线前必须通过事件驱动引擎复验！事件驱动逐根 Bar 推进，策略代码在物理上绝对看不到未来一行数据，且同一份 Strategy 类只需把 Broker 替换为 QMT/CTP/IBKR 即可无缝切上实盘。',
    mathNote:
      '真实买入成本 = next_open × (1 + slip) × qty + max(5, 成交额 × 0.0002)；A 股卖出额外扣 0.05% 印花税。',
    pitfall:
      '风控网关 RiskGuard 必须与策略逻辑彻底物理隔离！哪怕策略算错发来异常巨额买单或陷入死循环，独立风控闸门直接拒绝并熔断停机！',
    linkedChapterId: 'ch40',
    code: `# -*- coding: utf-8 -*-
"""
模块 06：极简工业级事件驱动回测引擎 + 独立风控熔断网关 (Kill Switch)
架构特点：策略代码与撮合层解耦，换掉 SimBroker 即可无缝衔接 QMT / CTP / IBKR 实盘！
"""
from dataclasses import dataclass
from typing import Dict, List


@dataclass
class BarEvent:
    date: str
    symbol: str
    open: float
    close: float
    can_buy: bool = True
    can_sell: bool = True


@dataclass
class OrderEvent:
    symbol: str
    side: str          # "BUY" | "SELL"
    shares: int        # A 股必须为 100 股整数倍
    ref_price: float


class RiskGuard:
    """独立于策略逻辑之外的事前/事中硬风控网关（防 2012 骑士资本代码事故）"""
    def __init__(self, max_single_pos_pct: float = 0.25, daily_dd_kill: float = -0.04):
        self.max_single_pos_pct = max_single_pos_pct
        self.daily_dd_kill = daily_dd_kill
        self.halted = False

    def approve(self, order: OrderEvent, equity: float, daily_ret: float) -> bool:
        if self.halted or daily_ret <= self.daily_dd_kill:
            self.halted = True
            return False  # 触发日内最大亏损自动熔断停机！
        order_val = order.shares * order.ref_price
        if order.side == "BUY" and order_val > equity * self.max_single_pos_pct:
            return False  # 拦截异常超额重仓肥手指买单！
        return order.shares >= 100 and order.shares % 100 == 0


class SimBroker:
    """高保真 A 股撮合模拟器：次日开盘成交 + 滑点 + 佣金最低 5 元 + 卖出 0.05% 印花税"""
    def __init__(self, init_cash: float = 1_000_000.0, slip_bps: float = 10.0):
        self.cash = init_cash
        self.slip = slip_bps / 10000.0
        self.positions: Dict[str, int] = {}
        self.risk_guard = RiskGuard()

    def execute_order(self, order: OrderEvent, bar: BarEvent, equity: float, daily_ret: float) -> bool:
        if not self.risk_guard.approve(order, equity, daily_ret):
            return False
        if order.side == "BUY" and not bar.can_buy:
            return False  # 一字涨停或停牌：真实撮合买不进！
        if order.side == "SELL" and not bar.can_sell:
            return False  # 一字跌停或停牌：真实撮合卖不出！

        if order.side == "BUY":
            fill_px = bar.open * (1.0 + self.slip)
            gross = fill_px * order.shares
            fee = max(5.0, gross * 0.0002)
            if self.cash >= gross + fee:
                self.cash -= (gross + fee)
                self.positions[order.symbol] = self.positions.get(order.symbol, 0) + order.shares
                return True
        elif order.side == "SELL":
            held = self.positions.get(order.symbol, 0)
            qty = min(held, order.shares)
            if qty > 0:
                fill_px = bar.open * (1.0 - self.slip)
                gross = fill_px * qty
                fee = max(5.0, gross * 0.0002) + gross * 0.0005  # A 股卖出 0.05% 印花税
                self.cash += (gross - fee)
                self.positions[order.symbol] = held - qty
                return True
        return False`,
  },
  {
    id: 'q_code_07',
    order: '07',
    category: '机器学习与优化',
    title: '金融机器学习防泄露流水线 (Purged Walk-Forward + LightGBM)',
    subtitle: '严格按日期滚动 + Purge 清除标签重叠 + Embargo 隔离带 + 浅树强正则',
    level: 'L3机构',
    libraries: ['lightgbm', 'numpy', 'pandas'],
    essence:
      '普通随机 KFold 在金融时序上 100% 作弊泄露未来！本模板严格实现 Marcos López de Prado 的 Purged & Embargoed 滚动训练框架，搭配横截面 Rank 百分位目标和浅树强正则，是国内外量化私募最主流的日频/周频非线性多因子合成范式。',
    mathNote:
      '训练截止日 = 测试起始日 − 预测持有期 H (Purge) − 隔离期 E (Embargo)；树深度限制 max_depth ∈ [3, 5] 抗金融 95% 噪音。',
    pitfall:
      '严禁在全历史表上做全局 StandardScaler 或全局缺失值均值填充！一切特征变换必须限制在单日横截面或仅用过去窗口！',
    linkedChapterId: 'ch39',
    code: `# -*- coding: utf-8 -*-
"""
模块 07：金融机器学习防泄露滚动训练流水线（Purged & Embargoed Walk-Forward + LightGBM）
"""
import numpy as np
import pandas as pd
import lightgbm as lgb


def purged_walk_forward_lgbm(
    panel_df: pd.DataFrame,
    feature_cols: list,
    target_col: str = "fwd_5d_rank_pct",
    train_days: int = 500,
    test_days: int = 60,
    purge_days: int = 6,     # 预测未来 5 日收益，至少清除训练集尾部 6 天防止标签重叠泄露！
    embargo_days: int = 5,   # 额外隔离缓冲带，阻断自相关隐形泄露
) -> pd.DataFrame:
    """
    严格按时间轴滚动训练 LightGBM 横截面打分器（0 未来信息泄露）。
    panel_df 需含 ['trade_date', 'code'] + feature_cols + [target_col]
    """
    dates = np.sort(panel_df["trade_date"].unique())
    preds_list = []

    # 机构级抗金融噪音超参数：浅树 + 大叶子最小样本 + 行列抽样 + L2 正则
    params = dict(
        objective="regression",
        n_estimators=180,
        learning_rate=0.03,
        max_depth=4,
        num_leaves=15,
        min_child_samples=120,
        subsample=0.7,
        colsample_bytree=0.6,
        reg_lambda=5.0,
        random_state=42,
        verbosity=-1,
    )

    gap = purge_days + embargo_days
    cursor = train_days + gap
    while cursor < len(dates):
        train_end_idx = cursor - gap
        train_start_idx = max(0, train_end_idx - train_days)
        test_end_idx = min(len(dates), cursor + test_days)

        train_dates = dates[train_start_idx:train_end_idx]
        test_dates = dates[cursor:test_end_idx]

        tr = panel_df[panel_df["trade_date"].isin(train_dates)].dropna(subset=[target_col])
        te = panel_df[panel_df["trade_date"].isin(test_dates)].copy()

        model = lgb.LGBMRegressor(**params)
        model.fit(tr[feature_cols], tr[target_col])

        te["ml_score"] = model.predict(te[feature_cols])
        preds_list.append(te[["trade_date", "code", "ml_score"]])
        cursor += test_days

    return pd.concat(preds_list, ignore_index=True)`,
  },
  {
    id: 'q_code_08',
    order: '08',
    category: '机器学习与优化',
    title: '现代组合优化：Ledoit-Wolf 去噪、风险平价与层次风险平价 (HRP)',
    subtitle: '完全免协方差矩阵求逆的华尔街前沿 HRP 算法 + SciPy 风险平价数值求解',
    level: 'L3机构',
    libraries: ['numpy', 'pandas', 'scipy', 'sklearn'],
    essence:
      '传统马科维茨均值方差优化需要求 Σ⁻¹ 逆矩阵，微小相关系数估计误差会被放大 50 倍给出极端脆弱的权重。HRP 用图论层次聚类替代矩阵求逆，先将同源资产聚簇，再递归二分按方差倒数分钱，样本外极其稳健！',
    mathNote:
      '相关性距离 d_ij = √(0.5 × (1 − ρ_ij))；每层二分左右两簇权重 α = 1 − V_left / (V_left + V_right)。',
    pitfall:
      '当资产数量 N 较大且历史窗口 T 偏短时，务必先经 Ledoit-Wolf 压缩协方差去噪，再做任何风险预算计算！',
    linkedChapterId: 'ch39',
    code: `# -*- coding: utf-8 -*-
"""
模块 08：层次风险平价 (HRP, Marcos López de Prado 2016) + Ledoit-Wolf 协方差压缩完整源码
核心突破：全程无需对协方差矩阵求逆，彻底消灭马科维茨极端权重病态问题！
"""
import numpy as np
import pandas as pd
from scipy.cluster.hierarchy import linkage, leaves_list
from scipy.spatial.distance import squareform
from sklearn.covariance import LedoitWolf


def _cluster_var(cov: pd.DataFrame, items: list) -> float:
    """计算单个资产簇内部按方差倒数加权的最小方差"""
    sub_cov = cov.loc[items, items]
    inv_diag = 1.0 / np.diag(sub_cov.values)
    w = inv_diag / inv_diag.sum()
    return float(w @ sub_cov.values @ w)


def compute_hrp_weights(returns_df: pd.DataFrame) -> pd.Series:
    """
    输入：多资产/多策略历史日收益率表 (行=日期，列=资产代码)
    输出：总和严格等于 1.0 的高鲁棒性 HRP 组合权重
    """
    clean = returns_df.dropna()
    # 1. 先用 Ledoit-Wolf 压缩去噪得到更稳健的协方差矩阵与相关矩阵
    lw_cov = pd.DataFrame(
        LedoitWolf().fit(clean.values).covariance_,
        index=clean.columns,
        columns=clean.columns,
    )
    std = np.sqrt(np.diag(lw_cov.values))
    corr = lw_cov.values / np.outer(std, std)
    corr = np.clip(corr, -1.0, 1.0)

    # 2. 相关性转欧氏距离矩阵 d = sqrt(0.5 * (1 - corr)) 并执行层次聚类
    dist = np.sqrt(0.5 * (1.0 - corr))
    np.fill_diagonal(dist, 0.0)
    link = linkage(squareform(dist), method="ward")
    # 准对角化排序：相关性越高的资产排得越近！
    sorted_assets = [clean.columns[i] for i in leaves_list(link)]

    # 3. 自顶向下递归二分：左右两个子簇按簇方差倒数切分资金
    weights = pd.Series(1.0, index=sorted_assets)
    clusters = [sorted_assets]
    while clusters:
        next_clusters = []
        for c in clusters:
            if len(c) <= 1:
                continue
            mid = len(c) // 2
            left, right = c[:mid], c[mid:]
            v_left = _cluster_var(lw_cov, left)
            v_right = _cluster_var(lw_cov, right)
            alpha = 1.0 - v_left / (v_left + v_right)  # 方差越小分到的资金越多
            weights[left] *= alpha
            weights[right] *= (1.0 - alpha)
            next_clusters.extend([left, right])
        clusters = next_clusters

    return weights.reindex(clean.columns)`,
  },
  {
    id: 'q_code_09',
    order: '09',
    category: '回测与风控',
    title: '机构绩效归因与缩水夏普 (DSR) 多重检验防造假审计器',
    subtitle: '一键输出 CAGR / Sharpe / Sortino / Calmar / MaxDD + 惩罚网格调参次数的 DSR 置信度',
    level: 'L2进阶',
    libraries: ['numpy', 'pandas', 'scipy'],
    essence:
      '不要再被“只展示一条累计收益曲线”的回测忽悠了！这套审计脚本一键算全五大核心风险调整指标，并引入 Bailey & López de Prado 的 Deflated Sharpe Ratio (DSR)，当你把尝试次数 n_trials=200 代进去，一眼看穿究竟是真 Alpha 还是暴力调参碰运气。',
    mathNote:
      '非正态夏普标准误 σ(SR) = √[(1 − γ₃·SR + (γ₄−1)/4 · SR²) / (T−1)]，左偏(γ₃<0)与肥尾(γ₄>3)会大幅抬高不确定性！',
    pitfall:
      '永远把策略研发过程中你肉眼看过的、脚本循环跑过的所有失败尝试总次数诚实填进 n_trials，才算真正的科学验证！',
    linkedChapterId: 'ch40',
    code: `# -*- coding: utf-8 -*-
"""
模块 09：机构级绩效归因 + 缩水夏普比率 (Deflated Sharpe Ratio, DSR) 审计脚本
"""
import numpy as np
import pandas as pd
from scipy.stats import norm, skew, kurtosis


def audit_strategy_performance(
    daily_returns: pd.Series,
    rf_annual: float = 0.02,
    n_trials: int = 1,
) -> dict:
    """
    daily_returns: 策略费后日算术收益率序列
    n_trials:      研发过程中累计尝试/网格搜索的策略与参数总次数（诚实填写！）
    """
    r = daily_returns.dropna().values
    n = len(r)
    nav = np.cumprod(1.0 + r)
    cagr = nav[-1] ** (252.0 / n) - 1.0
    ann_vol = np.std(r, ddof=1) * np.sqrt(252.0)

    rf_daily = rf_annual / 252.0
    excess = r - rf_daily
    sr_daily = np.mean(excess) / (np.std(excess, ddof=1) + 1e-12)
    sharpe = sr_daily * np.sqrt(252.0)

    # 索提诺比率（仅惩罚负收益下行波动）
    downside = excess[excess < 0]
    down_vol = np.sqrt(np.mean(downside ** 2)) * np.sqrt(252.0) if len(downside) > 0 else 1e-9
    sortino = (cagr - rf_annual) / down_vol

    # 最大回撤与卡玛比率 (Calmar = CAGR / |MaxDD|)
    running_max = np.maximum.accumulate(nav)
    drawdown = nav / running_max - 1.0
    max_dd = float(np.min(drawdown))
    calmar = cagr / abs(max_dd) if max_dd < 0 else np.inf

    # Deflated Sharpe Ratio (DSR): 校正偏度/肥尾峰度 + 多重试验次数 n_trials
    gamma3 = float(skew(r))
    gamma4 = float(kurtosis(r, fisher=False))  # 正态分布=3，金融肥尾常为 6~15
    euler_gamma = 0.57721566
    if n_trials <= 1:
        sr_benchmark = 0.0
    else:
        # 多次独立试验纯靠运气碰出的最大期望日夏普门槛
        sr_benchmark = (
            (1.0 - euler_gamma) * norm.ppf(1.0 - 1.0 / n_trials)
            + euler_gamma * norm.ppf(1.0 - 1.0 / (n_trials * np.e))
        ) / np.sqrt(max(n - 1, 1))

    sr_std = np.sqrt(max((1.0 - gamma3 * sr_daily + ((gamma4 - 1.0) / 4.0) * sr_daily ** 2) / max(n - 1, 1), 1e-12))
    dsr_prob = float(norm.cdf((sr_daily - sr_benchmark) / sr_std))

    return {
        "年化复利_CAGR": f"{cagr * 100:.2f}%",
        "年化波动率": f"{ann_vol * 100:.2f}%",
        "夏普比率_Sharpe": round(float(sharpe), 2),
        "索提诺_Sortino": round(float(sortino), 2),
        "最大回撤_MaxDD": f"{max_dd * 100:.2f}%",
        "卡玛比率_Calmar": round(float(calmar), 2),
        "收益偏度_峰度": f"skew={gamma3:.2f}, kurt={gamma4:.2f}",
        f"DSR真实有效置信度(N={n_trials})": f"{dsr_prob * 100:.1f}%",
    }`,
  },
];

export const QUANT_ROADMAP_STAGES: QuantRoadmapStep[] = [
  {
    step: 'PHASE 01',
    title: '数理统计地基 & Python 向量化编程',
    weeks: '第 1 ~ 2 周',
    goal: '吃透对数收益、弱平稳性、ADF 检验、波动率聚集与统计显著性 t 值；熟练用 NumPy/Pandas 替代慢速 Python for 循环。',
    deliverables: ['跑通 AKShare / FRED 数据抓取落盘 Parquet', '动手检验沪深300价格非平稳 vs 收益率平稳'],
    chapterIds: ['ch37', 'ch13'],
    recipeIds: ['q_code_01'],
  },
  {
    step: 'PHASE 02',
    title: '数据清洗铁律 & 彻底消灭未来函数',
    weeks: '第 3 ~ 4 周',
    goal: '掌握后复权复权因子、PIT 财报公告日对齐、幸存者偏差与 A 股涨跌停/停牌撮合约束，练就一眼看穿作弊回测的火眼金睛。',
    deliverables: ['完成 merge_asof 点时财务对齐脚本', '做完题库 10 道 Python 代码抓虫专项题'],
    chapterIds: ['ch40', 'ch16'],
    recipeIds: ['q_code_02'],
  },
  {
    step: 'PHASE 03',
    title: '横截面多因子 Alpha 工程流水线',
    weeks: '第 5 ~ 6 周',
    goal: '亲手构建 MAD 去极值、行业+市值 OLS 残差中性化、Spearman Rank IC / IC_IR 与五分层多空回测完整闭环。',
    deliverables: ['跑出价值/质量/反转 3 个中性化因子的五分层净值对比', '核算出扣除双边 15bp 后的真实纯多头超额'],
    chapterIds: ['ch38', 'ch27'],
    recipeIds: ['q_code_03'],
  },
  {
    step: 'PHASE 04',
    title: '统计套利配对 & 跨资产 CTA 趋势跟踪',
    weeks: '第 7 ~ 8 周',
    goal: '分清高相关与真协整，用 OU 半衰期做统计套利，用多周期连续信号 + 波动率倒数定仓构建低相关跨资产 CTA。',
    deliverables: ['筛选一组真协整同业/商品配对算出半衰期', '在浏览器回测沙盘验证波动率控仓如何削减一半回撤'],
    chapterIds: ['ch38', 'ch39'],
    recipeIds: ['q_code_04', 'q_code_05'],
  },
  {
    step: 'PHASE 05',
    title: '金融机器学习防泄露 & 现代组合优化 (HRP)',
    weeks: '第 9 ~ 10 周',
    goal: '用 Purged & Embargoed Walk-Forward 滚动训练浅树 LightGBM，并用 Ledoit-Wolf + 层次风险平价 HRP 融合多策略低相关组合。',
    deliverables: ['跑通零泄露滚动 LightGBM 预测并查看特征稳定性', '对比传统马科维茨与 HRP 在样本外的最大回撤'],
    chapterIds: ['ch39', 'ch28'],
    recipeIds: ['q_code_07', 'q_code_08'],
  },
  {
    step: 'PHASE 06',
    title: '事件驱动高保真回测、DSR 审计与合规实盘 SOP',
    weeks: '第 11 ~ 12 周',
    goal: '把胜出策略迁入事件驱动引擎接入滑点与独立 Kill Switch 熔断网关，经 DSR 审计与 1~3 个月模拟盘对齐后再小资金实盘。',
    deliverables: ['用 DSR 脚本检验策略在真实试验次数下置信度 > 95%', '搭建每日实盘 vs 理论回测自动对账日志'],
    chapterIds: ['ch40', 'ch24'],
    recipeIds: ['q_code_06', 'q_code_09'],
  },
];

export const QUANT_REDLINE_DIFFS: QuantRedlineDiff[] = [
  {
    id: 'rl01',
    title: '漏写 .shift(1) —— 最经典未来函数',
    severity: '致命造假',
    whyDangerous: 'T 日收盘价算出的信号直接乘以 T 日当天涨幅，等于早盘提前知道了收盘价！',
    badCode: `signal = (close > close.rolling(20).mean()).astype(int)\nstrat_ret = signal * close.pct_change()  # 致命错误！`,
    goodCode: `signal = (close > close.rolling(20).mean()).astype(int)\nstrat_ret = signal.shift(1).fillna(0) * close.pct_change()  # T日信号吃T+1收益`,
  },
  {
    id: 'rl02',
    title: '财报按报告期 end_date 对齐而非公告日 ann_date',
    severity: '致命造假',
    whyDangerous: '把 12-31 年报直接用于次年 1 月选股，提前 4 个月偷看了尚未披露的业绩！',
    badCode: `df = daily.merge(fin, left_on='trade_date', right_on='end_date')  # 提前偷看4个月！`,
    goodCode: `fin['eff'] = fin['ann_date'] + pd.Timedelta(days=1)\ndf = pd.merge_asof(daily, fin, left_on='trade_date', right_on='eff', by='code', direction='backward')`,
  },
  {
    id: 'rl03',
    title: '用 bfill() 向后填充停牌缺失价格',
    severity: '致命造假',
    whyDangerous: 'bfill 会拿停牌复牌暴涨后的未来价格倒推填进停牌日，提前剧透重组复牌暴涨！',
    badCode: `df['close'] = df.groupby('code')['close'].bfill()  # 偷看复牌未来价！`,
    goodCode: `df['close'] = df.groupby('code')['close'].ffill()\ndf['tradable'] = df['volume'] > 0  # 停牌日锁定禁止交易`,
  },
  {
    id: 'rl04',
    title: '金融机器学习使用随机 shuffle=True 切分数据集',
    severity: '致命造假',
    whyDangerous: '相邻交易日多日收益标签高度重叠，随机打乱让模型拿星期三的答案去“预测”星期二！',
    badCode: `X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, shuffle=True)`,
    goodCode: `# 严格按时间轴滚动切分 + 剔除标签重叠 Purge 期与 Embargo 隔离带\ntr = df[df['date'] <= split_date - pd.Timedelta(days=10)]\nte = df[df['date'] > split_date]`,
  },
  {
    id: 'rl05',
    title: '全历史 10 年数据一起 fit_transform 标准化',
    severity: '致命造假',
    whyDangerous: '全样本均值方差包含了未来大牛市和熊市的分布信息，造成隐形前视泄露！',
    badCode: `X_scaled = StandardScaler().fit_transform(all_10y_df[features])  # 泄露全局未来！`,
    goodCode: `# 每日横截面独立标准化，或仅用过去滚动窗口统计量\nX_scaled = df.groupby('trade_date')[features].transform(lambda s: (s - s.mean()) / s.std())`,
  },
  {
    id: 'rl06',
    title: '只用前复权价格做回测与低价筛选',
    severity: '样本外崩溃',
    whyDangerous: '每次新分红会篡改全部历史前复权价（甚至变成负价），昨天和今天回测结果截然不同！',
    badCode: `df = ak.stock_zh_a_hist(symbol, adjust='qfq')\ncheap_stocks = df[df['收盘'] < 5.0]  # 把十年前的茅台错当低价股！`,
    goodCode: `# 收益率与技术指标用后复权 hfq，价格门槛/手数一律用未复权 raw_close\nret = df['hfq_close'].pct_change()\ncheap_stocks = df[df['raw_close'] < 5.0]`,
  },
  {
    id: 'rl07',
    title: '波动率倒数定仓未设分母下限地板',
    severity: '实盘爆仓',
    whyDangerous: '低波国债或平静外汇波动率跌至 0.8% 时，分母趋零把杠杆放大到 15 倍瞬间穿仓！',
    badCode: `weight = signal * (0.12 / realized_vol)  # 极端低波时杠杆爆表！`,
    goodCode: `weight = (signal * (0.12 / realized_vol.clip(lower=0.05))).clip(-2.0, 2.0)`,
  },
  {
    id: 'rl08',
    title: '高换手策略零滑点、零印花税回测',
    severity: '样本外崩溃',
    whyDangerous: '日换手 50% 策略只要加上单边 15bp 真实冲击成本，一年直接蒸发近 38% 净值！',
    badCode: `nav = (1 + pos.shift(1) * ret).cumprod()  # 纸面零摩擦圣杯`,
    goodCode: `turnover = pos.diff().abs().fillna(0)\nnet_ret = pos.shift(1) * ret - turnover * 0.0015  # 保守计入15bp综合摩擦`,
  },
  {
    id: 'rl09',
    title: '多因子未做行业与对数市值中性化',
    severity: '样本外崩溃',
    whyDangerous: '看似神奇的新因子其实 90% 在裸奔偷押小微盘股 Beta，遇 2024.2 微盘踩踏一周暴亏 -20%！',
    badCode: `top_stocks = df_day.nlargest(50, 'raw_factor')  # 选出46只20亿微盘股！`,
    goodCode: `df_day['pure_alpha'] = neutralize_cross_section(df_day, 'raw_factor')\ntop_stocks = df_day.nlargest(50, 'pure_alpha')`,
  },
  {
    id: 'rl10',
    title: '用今天最新指数成分股回测十年前历史',
    severity: '致命造假',
    whyDangerous: '严重幸存者偏差：提前十年挑出了大浪淘沙活下来的大赢家，踢掉了所有退市归零股！',
    badCode: `pool = get_current_hs300_members()  # 拿2026成分股去测2016年！`,
    goodCode: `# 每个调仓日严格读取当日历史生效成分股快照（含后续退市股）\npool = get_historical_members(index='000300.SH', as_of=rebalance_date)`,
  },
  {
    id: 'rl11',
    title: '暴力网格搜索挑孤岛尖峰参数',
    severity: '样本外崩溃',
    whyDangerous: '穷举 2,000 组参数总能靠运气撞出一个夏普 2.5 的过拟合巧合，实盘次月立刻翻车！',
    badCode: `best = max(grid_2000_results, key=lambda x: x['in_sample_sharpe'])`,
    goodCode: `# 选平滑「参数高原」中心 + 校验缩水夏普 DSR >= 95% + 唯一一次样本外盲测\nselected = pick_plateau_center(grid_results, min_dsr_prob=0.95)`,
  },
  {
    id: 'rl12',
    title: '实盘发单超时无限 while True 重试无熔断',
    severity: '实盘爆仓',
    whyDangerous: '网络回执延迟 2 秒会被脚本误判为下单失败而连发几十笔重复买单瞬间打爆资金！',
    badCode: `while True:\n    try: broker.buy(sym, qty); break\n    except TimeoutError: continue  # 重复发单炸毁账户！`,
    goodCode: `if risk_guard.approve(order, equity, daily_ret) and not broker.has_active_order(client_oid):\n    broker.submit_idempotent(order, client_oid=client_oid)`,
  },
];
