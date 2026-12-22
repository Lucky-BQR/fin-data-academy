# -*- coding: utf-8 -*-
"""
全球核心宏观与市场数据快照拉取脚本（纯 Python 标准库，零外部依赖）
数据源：东方财富公开行情接口 (push2.eastmoney.com) + 离线参考兜底
一键更新 web/src/data/market_pulse.json，供学习终端顶部“全球核心宏观脉搏条”渲染。
"""

import json
import os
import datetime
import urllib.request
import urllib.error
from typing import Dict, List, Any

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BASE_DIR)
OUTPUT_PATH = os.path.join(PROJECT_ROOT, "web", "src", "data", "market_pulse.json")

# 东方财富 secid 映射清单：(secid, 展示简称, 标准代码, 关联知识库检索码, 所属分类, 小数位, 离线参考值)
TICKERS = [
    ("1.000001", "上证指数", "000001.SH", "000001.SH", "中国权益", 2, 3350.00),
    ("1.000300", "沪深300", "000300.SH", "000300.SH", "中国权益", 2, 3920.00),
    ("1.000510", "中证A500", "000510.SH", "000510.SH", "中国权益", 2, 4650.00),
    ("1.000688", "科创50", "000688.SH", "000688.SH", "中国权益", 2, 1020.00),
    ("0.399006", "创业板指", "399006.SZ", "399006.SZ", "中国权益", 2, 2180.00),
    ("100.HSI", "恒生指数", "HSI.HK", "HSI.HK", "离岸港股", 2, 20500.00),
    ("124.HSTECH", "恒生科技", "HSTECH.HK", "HSTECH.HK", "离岸港股", 2, 4680.00),
    ("100.SPX", "标普500", "SPX.GI", "SPX.GI", "海外股指", 2, 5980.00),
    ("100.NDX", "纳指100", "NDX.GI", "NDX.GI", "海外股指", 2, 21200.00),
    ("100.UDI", "美元指数", "DXY", "DXY", "全球水龙头", 2, 104.50),
    ("133.USDCNH", "离岸人民币", "USDCNH", "USDCNH", "全球水龙头", 4, 7.2200),
    ("1.511090", "30年国债ETF", "511090.SH", "511090.SH", "利率债券", 3, 118.500),
    ("1.518880", "黄金ETF", "518880.SH", "518880.SH", "贵金属", 3, 6.250),
    ("101.GC00Y", "COMEX黄金", "GC", "GC", "大宗商品", 1, 2720.0),
    ("102.CL00Y", "WTI原油", "CL", "CL", "大宗商品", 2, 71.50),
    ("113.cum", "沪铜主连", "cu", "cu", "大宗商品", 0, 76500),
]


def fetch_eastmoney_batch() -> Dict[str, Dict[str, Any]]:
    """通过东方财富批量报价接口一次请求拉取全部标的最新行情。"""
    secids = ",".join(t[0] for t in TICKERS)
    url = (
        "https://push2.eastmoney.com/api/qt/ulist.np/get?"
        f"fltt=2&invt=2&fields=f2,f3,f4,f12,f14,f13&secids={secids}"
    )
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Referer": "https://quote.eastmoney.com/",
        },
    )
    with urllib.request.urlopen(req, timeout=8) as resp:
        raw = json.loads(resp.read().decode("utf-8"))
    diff = raw.get("data", {}).get("diff", [])
    result: Dict[str, Dict[str, Any]] = {}
    for item in diff:
        key = f"{item.get('f13')}.{item.get('f12')}"
        price = item.get("f2")
        chg_pct = item.get("f3")
        if isinstance(price, (int, float)) and price > 0:
            result[key] = {
                "price": float(price),
                "changePct": float(chg_pct) if isinstance(chg_pct, (int, float)) else 0.0,
            }
    return result


def main():
    now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    live_map: Dict[str, Dict[str, Any]] = {}
    mode = "offline_baseline"
    source_note = "离线教学参考快照（联网双击「刷新全球宏观行情快照.bat」即可一键拉取最新实时收盘）"

    try:
        live_map = fetch_eastmoney_batch()
        if len(live_map) >= 6:
            mode = "live_snapshot"
            source_note = f"东方财富公开行情快照（成功同步 {len(live_map)}/{len(TICKERS)} 个核心锚点）"
    except Exception as e:
        print(f"[网络拉取降级为离线参考快照] 原因: {e}")

    items: List[Dict[str, Any]] = []
    for secid, name, code, lookup_code, group, decimals, fallback_price in TICKERS:
        hit = live_map.get(secid)
        if hit:
            items.append({
                "name": name,
                "code": code,
                "lookupCode": lookup_code,
                "group": group,
                "price": round(hit["price"], decimals),
                "changePct": round(hit["changePct"], 2),
                "decimals": decimals,
                "isLive": True,
            })
        else:
            items.append({
                "name": name,
                "code": code,
                "lookupCode": lookup_code,
                "group": group,
                "price": fallback_price,
                "changePct": 0.0,
                "decimals": decimals,
                "isLive": False,
            })

    payload = {
        "mode": mode,
        "updatedAt": now_str,
        "sourceNote": source_note,
        "liveCount": sum(1 for x in items if x["isLive"]),
        "totalCount": len(items),
        "items": items,
    }

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    print(f"[行情快照完成] 模式: {mode} | 实时命中: {payload['liveCount']}/{payload['totalCount']} | 时间: {now_str}")
    for x in items:
        flag = "LIVE" if x["isLive"] else "BASE"
        print(f"  [{flag}] {x['name']:<10} ({x['code']:<10}): {x['price']} ({x['changePct']:+.2f}%)")


if __name__ == "__main__":
    main()
