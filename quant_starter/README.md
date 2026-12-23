# FinData Quant Starter · 个人本地 Python 量化实战工程包

> 随 **FinData Terminal v16.0** 永久托管于你的 GitHub / Gitee 仓库，回到自己电脑后克隆下来即可 **10 分钟跑通真实 ETF 跨资产动量回测、多因子 RankIC 五分层检验与协整 OU 配对套利**！

---

## 一、回到自己电脑后的 3 步快速启动

```bash
# 第 1 步：克隆你的仓库（国内优先 Gitee 满速，海外可用 GitHub）
git clone https://gitee.com/Lucky-BQR/fin-data-academy.git
cd fin-data-academy/quant_starter

# 第 2 步：创建干净的 Python 虚拟环境并安装依赖（推荐 Python 3.10+）
python -m venv .venv
# Windows PowerShell 激活环境：
.\.venv\Scripts\Activate.ps1
# macOS / Linux 激活环境：
# source .venv/bin/activate

pip install -r requirements.txt

# 第 3 步：按顺序一键跑通 4 套工业级实战脚本！
python 01_fetch_akshare_etf.py          # 拉取 5 大核心低相关 ETF 真实日线（支持离线演示降级）
python 02_etf_rotation_cta_backtest.py  # 跨资产双动量轮动 + 波动率目标控仓回测 + 生成净值图
python 03_multifactor_ic_pipeline.py    # 多因子 MAD 去极值 + OLS 中性化 + RankIC + 五分层
python 04_cointegration_pairs_lab.py    # 协整对冲比率 + OU 半衰期 + Z-Score 止损配对回测
```

> **零报错贴心设计**：即使你的电脑暂未安装 `akshare` 或临时断网，`01_fetch_akshare_etf.py` 也会自动提示并可加上 `--demo` 参数生成高拟真 5 年多资产本地数据，确保其余全部脚本 100% 跑通出图！

---

## 二、4 套实战脚本与对应深度学院篇章对照

| 脚本文件 | 核心学习目标 | 对应学院与网页源码 | 输出结果 |
| :--- | :--- | :--- | :--- |
| `01_fetch_akshare_etf.py` | 免费拉取沪深300/中证500/纳指100/黄金/10年国债 5 只 ETF 历史收盘价并落盘本地冷存储 | 第 43 篇 + 源码 `#01/#02` | `data/etf_close_panel.csv`（装 `pyarrow` 同步存 `.parquet`） |
| `02_etf_rotation_cta_backtest.py` | 10~50 万个人资金最务实首选：周频/日频跨资产动量过滤 + 波动率倒数配权 + 严格 `shift(1)` 扣滑点 + IS/OOS 隔离 + 未来函数反面对照 | 第 39/43 篇 + 源码 `#05/#09` | 终端完整绩效表 + `output/02_etf_rotation_report.png` |
| `03_multifactor_ic_pipeline.py` | 截面多因子工业标准：MAD 3倍去极值 → Z-Score → OLS 市值/行业中性化 → Spearman RankIC/ICIR → 五分层多空净值 | 第 38 篇 + 源码 `#03` | RankIC / ICIR / t 值报告 + `output/03_multifactor_quantiles.png` |
| `04_cointegration_pairs_lab.py` | 统计套利核心数学：OLS 对冲比率 $\beta$ → 价差残差 Dickey-Fuller 平稳检验 → OU 半衰期 → Z-Score 开平仓与结构破裂硬止损 | 第 37/38 篇 + 源码 `#04` | 半衰期与套利绩效 + `output/04_cointegration_pairs.png` |

---

## 三、从本地研究走向个人低频实盘的 3 条铁律

1. **严禁拿模拟数据直接实盘**：跑通熟悉代码后，务必执行 `pip install akshare pyarrow` 并去掉 `--demo` 参数，拉取真实市场数据进行完整样本外验证。
2. **先走完 60 个交易日收盘仿真盘**：按第 43 篇 SOP，每天 15:45 运行脚本看最新目标权重，用模拟账本跟踪 3 个月并核对真实滑点与 QDII 溢价。
3. **半自动执行更安全**：周频/月频 ETF 轮动无需折腾破解版全自动下单，程序算完信号后人工花 30 秒核查是否有极端溢价或除权异常，再用券商 App 手动调仓最稳健。

> **免责声明**：本工程包所有脚本与策略模板仅供量化原理深度学习、统计验证与代码工程练习，不构成任何具体投资建议或收益承诺。
