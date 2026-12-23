# -*- coding: utf-8 -*-
"""
单一数据源总构建管线 v7.0 顶级研究台硬核深潜版 (Single Source of Truth Compiler)
一键同时产出：
  1. 终极机构版 Excel v6.0：全球与中国金融市场全景数据手册_终极机构版v6.xlsx (21表 701条) + 同步副本至 handbook/
  2. 网站完整结构化数据底座：web/src/data/database.json (20大模块 + 8卷32篇深度学院 + 160道真题 + 12宏观情景 + 9产业链 + 13组对比 + 全球5大图层作战地图)
"""

import json
import os
import shutil
import datetime
from typing import Dict, List, Any

from schema import MODULES, OFFICIAL_DATA_SOURCES
from data_part1_macro_fx import MACRO_DATA, FX_RATES_DATA
from data_part2_equities import GLOBAL_EQUITY_DATA, CN_EQUITY_DATA, HK_OVERSEAS_CN_DATA
from data_part3_commodities_futures import COMMODITIES_DATA, FUTURES_DATA
from data_part4_options_etfs import OPTIONS_DATA, ETF_VEHICLES_DATA
from data_part5_metrics_rules import VALUATION_FLOWS_DATA, DATA_DICTIONARY_DATA, CALENDAR_RULES_DATA
from data_part6_v3_expansion import INDUSTRY_KPIS_DATA, CRISIS_HISTORY_DATA, FINANCE_STRATEGIES_DATA
from data_part7_global_atlas import GLOBAL_ECONOMIES_DATA, GLOBAL_ATLAS
from data_part8_academy_v1v2 import ACADEMY_CHAPTERS_V1_V2
from data_part8_academy_v3v4 import ACADEMY_CHAPTERS_V3_V4
from data_part8_academy_v5 import ACADEMY_CHAPTERS_V5
from data_part8_academy_v6 import ACADEMY_CHAPTERS_V6
from data_part8_academy_v7 import ACADEMY_CHAPTERS_V7
from data_part8_academy_v8 import ACADEMY_CHAPTERS_V8
from data_part8_academy_v9 import ACADEMY_CHAPTERS_V9
from data_part8_academy_v10 import ACADEMY_CHAPTERS_V10
from data_part8_academy_v11 import ACADEMY_CHAPTERS_V11
from data_part8_academy_v12 import ACADEMY_CHAPTERS_V12
from data_part8_academy_v13 import ACADEMY_CHAPTERS_V13
from data_part9_v6_expansion import INSTITUTIONAL_PLAYERS_DATA, CORP_ECON_MODELS_DATA
from data_part10_v7_deep import QUANT_PRICING_FI_DATA, MACRO_PLUMBING_CYCLES_DATA
from data_part11_v14_deep import YIELD_ALT_CRYPTO_DATA, SECTOR_VAL_FORENSICS_DATA
from data_part12_v15_quant import QUANT_TRADING_ENG_DATA
from data_part13_v16_cases import CASE_STUDIES_FORENSICS_DATA
from data_part14_v17_fundamentals import FUNDAMENTAL_RESEARCH_GUIDE_DATA
from data_part15_v18_survival import PRACTICAL_SURVIVAL_GUIDE_DATA
from data_part16_v19_funds import CN_FUNDS_ALLOCATION_DATA
from data_interactive import MACRO_SCENARIOS, INDUSTRY_CHAINS, COMPARE_PRESETS, QUIZ_BANK
from data_quiz_v3 import QUIZ_BANK_V3_EXTRA
from data_quiz_v6 import QUIZ_BANK_V6_EXTRA
from data_quiz_v7 import QUIZ_BANK_V7_EXTRA
from data_quiz_v14 import QUIZ_BANK_V14_EXTRA
from data_quiz_v15 import QUIZ_BANK_V15_EXTRA
from data_quiz_v16 import QUIZ_BANK_V16_EXTRA
from data_quiz_v17 import QUIZ_BANK_V17_EXTRA
from data_quiz_v18 import QUIZ_BANK_V18_EXTRA
from build_excel import generate_excel


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BASE_DIR)
WORKSPACE_ROOT = os.path.dirname(PROJECT_ROOT)

EXCEL_OUTPUT_PATH = os.path.join(WORKSPACE_ROOT, "全球与中国金融市场全景数据手册_终极机构版v12.xlsx")
HANDBOOK_COPY_PATH = os.path.join(PROJECT_ROOT, "handbook", "全球与中国金融市场全景数据手册_终极机构版v12.xlsx")
JSON_OUTPUT_PATH = os.path.join(PROJECT_ROOT, "web", "src", "data", "database.json")


def assemble_dataset() -> Dict[str, List[Dict[str, Any]]]:
    return {
        "macro": MACRO_DATA,
        "fx_rates": FX_RATES_DATA,
        "global_equity": GLOBAL_EQUITY_DATA,
        "cn_equity": CN_EQUITY_DATA,
        "hk_overseas_cn": HK_OVERSEAS_CN_DATA,
        "commodities": COMMODITIES_DATA,
        "futures": FUTURES_DATA,
        "options": OPTIONS_DATA,
        "etf_vehicles": ETF_VEHICLES_DATA,
        "valuation_flows": VALUATION_FLOWS_DATA,
        "data_dictionary": DATA_DICTIONARY_DATA,
        "calendar_rules": CALENDAR_RULES_DATA,
        "industry_kpis": INDUSTRY_KPIS_DATA,
        "crisis_history": CRISIS_HISTORY_DATA,
        "finance_strategies": FINANCE_STRATEGIES_DATA,
        "global_economies": GLOBAL_ECONOMIES_DATA,
        "institutional_players": INSTITUTIONAL_PLAYERS_DATA,
        "corp_econ_models": CORP_ECON_MODELS_DATA,
        "quant_pricing_fi": QUANT_PRICING_FI_DATA,
        "macro_plumbing_cycles": MACRO_PLUMBING_CYCLES_DATA,
        "yield_alt_crypto": YIELD_ALT_CRYPTO_DATA,
        "sector_val_forensics": SECTOR_VAL_FORENSICS_DATA,
        "quant_trading_eng": QUANT_TRADING_ENG_DATA,
        "case_studies_forensics": CASE_STUDIES_FORENSICS_DATA,
        "fundamental_research_guide": FUNDAMENTAL_RESEARCH_GUIDE_DATA,
        "practical_survival_guide": PRACTICAL_SURVIVAL_GUIDE_DATA,
        "cn_funds_allocation": CN_FUNDS_ALLOCATION_DATA,
    }


def extract_primary_code(item: Dict[str, Any]) -> str:
    for k in ("code", "global_code", "en_name", "scope"):
        v = item.get(k)
        if v:
            return str(v)
    return ""


def extract_summary(item: Dict[str, Any]) -> str:
    for k in (
        "core_logic",
        "action_guide",
        "plain_meaning",
        "strategic_chokepoint",
        "desk_usage",
        "trading_pattern",
        "trading_meaning",
        "transmission",
        "mechanism",
        "weighting",
        "signal_rule",
        "peak_metrics",
        "formula",
        "supply_demand",
        "contract_size",
        "tracking_index",
        "exact_rule",
        "signal_meaning",
        "economic_pillar",
    ):
        v = item.get(k)
        if v:
            return str(v)
    return str(item.get("pitfall", ""))


def build_unified_items(dataset: Dict[str, List[Dict[str, Any]]]) -> List[Dict[str, Any]]:
    unified: List[Dict[str, Any]] = []
    for mod in MODULES:
        mod_id = mod["id"]
        rows = dataset[mod_id]
        col_meta = [
            {"key": k, "label": label}
            for (k, label, _) in mod["columns"]
            if k != "id_num"
        ]
        for idx, raw in enumerate(rows, start=1):
            uid = f"{mod_id}_{idx:03d}"
            fields: Dict[str, str] = {}
            for cm in col_meta:
                k = cm["key"]
                val = raw.get(k, "")
                fields[k] = str(val) if val is not None else ""

            entry: Dict[str, Any] = {
                "uid": uid,
                "seq": idx,
                "moduleId": mod_id,
                "moduleName": mod["short_name"],
                "sheetName": mod["sheet_name"],
                "group": mod["group"],
                "color": mod["color"],
                "category": str(raw.get("category", "")),
                "name": str(raw.get("name", "")),
                "code": extract_primary_code(raw),
                "level": str(raw.get("level", "L1入门")),
                "tags": list(raw.get("tags", [])),
                "relatedCodes": list(raw.get("related_codes", [])),
                "summary": extract_summary(raw),
                "pitfall": str(raw.get("pitfall", "")),
                "fields": fields,
            }
            if "calc" in raw:
                entry["calc"] = raw["calc"]
            unified.append(entry)
    return unified


def build_knowledge_graph(unified: List[Dict[str, Any]]) -> Dict[str, Any]:
    """自动从全库 relatedCodes 提炼出核心枢纽节点与跨资产连边，构成 ECharts 知识星系图。"""
    # 按 token 建索引以精准匹配 relatedCodes -> 目标 uid
    token_to_uid: Dict[str, str] = {}
    for it in unified:
        code_low = it["code"].lower()
        token_to_uid[code_low] = it["uid"]
        for tok in code_low.replace("(", " ").replace(")", " ").replace("/", " ").replace(",", " ").split():
            if len(tok) >= 2 and tok not in token_to_uid:
                token_to_uid[tok] = it["uid"]
                if "." in tok:
                    base = tok.split(".")[0]
                    if len(base) >= 2 and base not in token_to_uid:
                        token_to_uid[base] = it["uid"]

    # 计算全库每个节点的连接度，选出核心跨资产枢纽网络（避免 558 个节点全堆成毛线球）
    raw_edges = set()
    degree: Dict[str, int] = {}
    for it in unified:
        src = it["uid"]
        for rc in it["relatedCodes"]:
            q = rc.strip().lower()
            base = q.split(".")[0]
            tgt = token_to_uid.get(q) or token_to_uid.get(base)
            if tgt and tgt != src:
                pair = (src, tgt) if src < tgt else (tgt, src)
                if pair not in raw_edges:
                    raw_edges.add(pair)
                    degree[src] = degree.get(src, 0) + 1
                    degree[tgt] = degree.get(tgt, 0) + 1

    # 精选 Top 88 个高连接度核心枢纽节点，既覆盖全部 15 大模块又保持网络结构清爽有层次
    top_uids = {uid for uid, _ in sorted(degree.items(), key=lambda kv: kv[1], reverse=True)[:88]}

    group_names = ["宏观与固收底座", "全球权益图谱", "商品与衍生品", "工具与微观数据", "实战进阶底座"]
    group_map = {g: idx for idx, g in enumerate(group_names)}
    group_colors = ["#3B82F6", "#EC4899", "#F59E0B", "#10B981", "#0EA5E9"]

    nodes = []
    uid_map = {it["uid"]: it for it in unified}
    for uid in sorted(top_uids):
        it = uid_map[uid]
        cat_idx = group_map.get(it["group"], 3)
        deg = degree.get(uid, 1)
        short_label = it["name"].split("(")[0].split("（")[0][:10]
        nodes.append({
            "id": uid,
            "name": short_label,
            "fullName": it["name"],
            "code": it["code"],
            "moduleName": it["moduleName"],
            "category": cat_idx,
            "degree": deg,
            "symbolSize": min(14 + deg * 2.2, 42),
        })

    links = [
        {"source": u, "target": v}
        for (u, v) in sorted(raw_edges)
        if u in top_uids and v in top_uids
    ]

    return {
        "categories": [{"name": g, "itemStyle": {"color": group_colors[i]}} for i, g in enumerate(group_names)],
        "nodes": nodes,
        "links": links,
    }


def validate_all(dataset: Dict[str, List[Dict[str, Any]]], unified: List[Dict[str, Any]], all_quizzes: List[Dict[str, Any]]):
    assert len(MODULES) == 27, f"期望27大模块，当前为{len(MODULES)}"
    total = 0
    level_counts = {"L1入门": 0, "L2进阶": 0, "L3机构": 0}

    for mod in MODULES:
        rows = dataset[mod["id"]]
        assert len(rows) >= 20, f"模块 {mod['id']} 数据量偏少: {len(rows)}"
        total += len(rows)
        expected_keys = [k for (k, _, _) in mod["columns"] if k != "id_num"]
        for i, row in enumerate(rows, start=1):
            for ek in expected_keys:
                assert row.get(ek), f"{mod['id']} 第{i}行({row.get('name','')})缺少字段 '{ek}'"
            lv = row.get("level")
            assert lv in level_counts, f"{mod['id']} 第{i}行无效 level: {lv}"
            level_counts[lv] += 1

    code_lookup = {item["code"]: item["uid"] for item in unified}
    for preset in COMPARE_PRESETS:
        for code in preset["codes"]:
            assert code in code_lookup, f"对比预设 [{preset['id']}] 中的代码 '{code}' 未精确匹配到条目！"

    qids = set()
    for q in all_quizzes:
        assert q["id"] not in qids, f"重复题目 ID: {q['id']}"
        qids.add(q["id"])
        assert len(q["options"]) == 4, f"题目 {q['id']} 选项数不为4"
        assert 0 <= q["answer"] < 4, f"题目 {q['id']} 答案索引越界"

    # 校验全球地图五大图层数据完整性
    assert len(GLOBAL_ATLAS["hubs"]) == 20, "金融枢纽数量应为20"
    assert len(GLOBAL_ATLAS["capitalFlows"]) >= 8, "跨境资金流数量不足"
    assert len(GLOBAL_ATLAS["commodityNodes"]) >= 14, "大宗产区与咽喉数量不足"
    assert len(GLOBAL_ATLAS["techNodes"]) >= 6, "科技链节点数量不足"
    assert len(GLOBAL_ATLAS["crisisEpicenters"]) >= 10, "危机震中数量不足"

    academy_chapters = (
        ACADEMY_CHAPTERS_V1_V2
        + ACADEMY_CHAPTERS_V3_V4
        + ACADEMY_CHAPTERS_V5
        + ACADEMY_CHAPTERS_V6
        + ACADEMY_CHAPTERS_V7
        + ACADEMY_CHAPTERS_V8
        + ACADEMY_CHAPTERS_V9
        + ACADEMY_CHAPTERS_V10
        + ACADEMY_CHAPTERS_V11
        + ACADEMY_CHAPTERS_V12
        + ACADEMY_CHAPTERS_V13
    )
    assert len(academy_chapters) == 52, f"深度学院期望52篇，当前为{len(academy_chapters)}"
    ch_ids = set()
    valid_tabs = {"dashboard", "academy", "atlas", "explorer", "comparator", "sandbox", "lab", "drill", "review", "quant", "portfolio"}
    for ch in academy_chapters:
        assert ch["id"] not in ch_ids, f"重复篇章 ID: {ch['id']}"
        ch_ids.add(ch["id"])
        assert ch.get("title") and ch.get("sections"), f"篇章 {ch['id']} 缺少标题或正文段落"
        for tool in ch.get("linkedTools", []):
            assert tool.get("tab") in valid_tabs, f"篇章 {ch['id']} 外链无效 tab: {tool.get('tab')}"

    print(f"[校验通过 v19.0] {len(MODULES)} 大模块合计 {total} 条机构级金融数据！")
    print(f"[难度分布] L1入门: {level_counts['L1入门']} | L2进阶: {level_counts['L2进阶']} | L3机构: {level_counts['L3机构']}")
    print(f"[题库规模] 合计 {len(all_quizzes)} 道高含金量真题（含 {sum(1 for q in all_quizzes if q['module'] == 'snapshot')} 道盘面/财报/行研/防骗/代码抓虫诊断题）")
    print(f"[宏观推演 & 产业链] {len(MACRO_SCENARIOS)} 个跨资产情景 | {len(INDUSTRY_CHAINS)} 条实体产业链 | {len(COMPARE_PRESETS)} 组同屏对比")
    print(f"[全球作战地图] 20金融枢纽 | {len(GLOBAL_ATLAS['capitalFlows'])}条资金流 | {len(GLOBAL_ATLAS['commodityNodes'])}个大宗产区与咽喉 | {len(GLOBAL_ATLAS['techNodes'])}个AI芯片节点 | {len(GLOBAL_ATLAS['crisisEpicenters'])}个危机震中")
    print(f"[深度学院] 13 大书卷 · {len(academy_chapters)} 篇（一年52周终极完全体 + 独立基金估值与组合配置实验室）")


def main():
    dataset = assemble_dataset()
    unified = build_unified_items(dataset)
    all_quizzes = (
        QUIZ_BANK
        + QUIZ_BANK_V3_EXTRA
        + QUIZ_BANK_V6_EXTRA
        + QUIZ_BANK_V7_EXTRA
        + QUIZ_BANK_V14_EXTRA
        + QUIZ_BANK_V15_EXTRA
        + QUIZ_BANK_V16_EXTRA
        + QUIZ_BANK_V17_EXTRA
        + QUIZ_BANK_V18_EXTRA
    )
    validate_all(dataset, unified, all_quizzes)

    # 1. 生成终极机构版 Excel v12.0 并同步至仓库 handbook 目录
    generate_excel(dataset, EXCEL_OUTPUT_PATH)
    os.makedirs(os.path.dirname(HANDBOOK_COPY_PATH), exist_ok=True)
    shutil.copy2(EXCEL_OUTPUT_PATH, HANDBOOK_COPY_PATH)
    print(f"[Excel v12.0 已生成并同步] {EXCEL_OUTPUT_PATH} -> {HANDBOOK_COPY_PATH}")

    # 2. 构建跨资产知识星系图
    knowledge_graph = build_knowledge_graph(unified)
    print(f"[知识星系图] 核心枢纽节点: {len(knowledge_graph['nodes'])} | 跨资产关系边: {len(knowledge_graph['links'])}")

    # 3. 生成前端 database.json
    os.makedirs(os.path.dirname(JSON_OUTPUT_PATH), exist_ok=True)
    modules_payload = []
    for mod in MODULES:
        rows = dataset[mod["id"]]
        modules_payload.append({
            "id": mod["id"],
            "sheetName": mod["sheet_name"],
            "shortName": mod["short_name"],
            "title": mod["title"],
            "subtitle": mod["subtitle"],
            "group": mod["group"],
            "color": mod["color"],
            "count": len(rows),
            "columns": [
                {"key": k, "label": label}
                for (k, label, _) in mod["columns"]
                if k != "id_num"
            ],
        })

    futures_calc_list = [
        {
            "uid": item["uid"],
            "code": item["code"],
            "name": item["name"],
            "exchange": item["fields"].get("exchange", ""),
            "category": item["category"],
            **item["calc"],
        }
        for item in unified
        if "calc" in item
    ]

    academy_chapters = (
        ACADEMY_CHAPTERS_V1_V2
        + ACADEMY_CHAPTERS_V3_V4
        + ACADEMY_CHAPTERS_V5
        + ACADEMY_CHAPTERS_V6
        + ACADEMY_CHAPTERS_V7
        + ACADEMY_CHAPTERS_V8
        + ACADEMY_CHAPTERS_V9
        + ACADEMY_CHAPTERS_V10
        + ACADEMY_CHAPTERS_V11
        + ACADEMY_CHAPTERS_V12
        + ACADEMY_CHAPTERS_V13
    )

    db_payload = {
        "meta": {
            "version": "19.0",
            "generatedAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
            "totalItems": len(unified),
            "totalModules": len(MODULES),
            "totalQuizzes": len(all_quizzes),
            "totalChapters": len(academy_chapters),
            "excelFileName": os.path.basename(EXCEL_OUTPUT_PATH),
        },
        "modules": modules_payload,
        "items": unified,
        "futuresContracts": futures_calc_list,
        "macroScenarios": MACRO_SCENARIOS,
        "industryChains": INDUSTRY_CHAINS,
        "comparePresets": COMPARE_PRESETS,
        "quizBank": all_quizzes,
        "knowledgeGraph": knowledge_graph,
        "globalAtlas": GLOBAL_ATLAS,
        "academyChapters": academy_chapters,
        "officialSources": OFFICIAL_DATA_SOURCES,
    }

    with open(JSON_OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(db_payload, f, ensure_ascii=False, indent=2)
    print(f"[JSON v19.0 已生成] {JSON_OUTPUT_PATH} ({os.path.getsize(JSON_OUTPUT_PATH) / 1024:.1f} KB)")

    # 4. 同步生成全本 13 卷 52 篇离线精装 Markdown 电子书至项目根目录
    ebook_path = os.path.join(PROJECT_ROOT, "FinData深度学院全典_13卷52篇完整电子书.md")
    md_lines = [
        "# 经济学、现代金融学、二级市场数据端、量化工程、买方基本面与基金配置全典（13 卷 52 篇 · 一年 52 周终极完全体电子书）",
        f"> FinData Terminal v19.0 单一数据源自动编译 | 生成时间：{datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}",
        "",
        "## 全书总目录",
        "",
    ]
    cur_v = ""
    for ch in academy_chapters:
        if ch["volume"] != cur_v:
            cur_v = ch["volume"]
            md_lines.append(f"### {cur_v}")
        md_lines.append(f"- 第 {ch['chapterNum']:02d} 篇：{ch['title']}（{ch['level']} · 约{ch['readMinutes']}分钟）")
    md_lines.extend(["", "---", ""])
    for ch in academy_chapters:
        md_lines.append(f"## 第 {ch['chapterNum']:02d} 篇 · {ch['title']}")
        md_lines.append(f"> **所属书卷**：{ch['volume']} | **难度**：{ch['level']} | **预计研读**：{ch['readMinutes']} 分钟")
        md_lines.append(f"> **本篇终极问题**：{ch['coreQuestion']}")
        md_lines.append("")
        if ch.get("keyEquations"):
            md_lines.append("### 核心底层方程与量化恒等式")
            for eq in ch["keyEquations"]:
                md_lines.append(f"- **{eq['label']}**：`{eq['formula']}`")
                if eq.get("note"):
                    md_lines.append(f"  - 说明：{eq['note']}")
            md_lines.append("")
        for sec in ch["sections"]:
            md_lines.append(f"### {sec['heading']}")
            if sec.get("lead"):
                md_lines.extend([sec["lead"], ""])
            if sec.get("table"):
                hs = [h.replace("\n", " ") for h in sec["table"]["headers"]]
                md_lines.append("| " + " | ".join(hs) + " |")
                md_lines.append("| " + " | ".join(["---"] * len(hs)) + " |")
                for row in sec["table"]["rows"]:
                    md_lines.append("| " + " | ".join(c.replace("\n", "<br/>").replace("|", "\\|") for c in row) + " |")
                md_lines.append("")
            if sec.get("bullets"):
                for b in sec["bullets"]:
                    md_lines.append(f"- {b}")
                md_lines.append("")
            if sec.get("callout"):
                md_lines.extend([f"> **[{sec['callout']['title']}]** {sec['callout']['text']}", ""])
        if ch.get("selfCheck"):
            md_lines.append("### 合上屏幕自检追问")
            for i_q, q_txt in enumerate(ch["selfCheck"], start=1):
                md_lines.append(f"{i_q}. {q_txt}")
            md_lines.append("")
        md_lines.extend(["---", ""])
    with open(ebook_path, "w", encoding="utf-8") as ef:
        ef.write("\n".join(md_lines))
    print(f"[全本电子书已生成] {ebook_path} ({os.path.getsize(ebook_path) / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
