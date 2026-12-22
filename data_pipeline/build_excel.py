# -*- coding: utf-8 -*-
"""
机构级超级 Excel 工作簿生成器
从单一数据源自动生成带封面全景仪表盘、跨表动态公式、原生 Excel 统计图表、
自动筛选、冻结窗格、难度条件徽章与精准自适应行高列宽的强化版数据手册。
"""

import math
from typing import Dict, List, Any
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.chart import BarChart, Reference

from schema import MODULES, OFFICIAL_DATA_SOURCES

# 机构级专业金融研报色板（深海海军蓝 + 钢蓝 + 冰蓝 + 柔和难度徽章色）
NAVY_DARK = "0F2942"
NAVY_MID = "1E4976"
SLATE_SUB = "EBF2F7"
ZEBRA_ODD = "FFFFFF"
ZEBRA_EVEN = "F7FAFC"
CAT_FILL = "E8F0F8"
KPI_BG = "F1F5F9"
TOTAL_BG = "DCE8F2"
BORDER_COLOR = "CBD5E1"
ACCENT_BLUE = "1D4ED8"

LEVEL_STYLES = {
    "L1入门": ("DCFCE7", "166534"),  # 翡翠浅绿底 + 深绿字
    "L2进阶": ("FEF3C7", "92400E"),  # 琥珀浅黄底 + 深棕字
    "L3机构": ("FCE7F3", "9D174D"),  # 玫瑰浅粉底 + 深紫红字
}

FONT_FAMILY = "微软雅黑"

THIN_SIDE = Side(style="thin", color=BORDER_COLOR)
MED_NAVY = Side(style="medium", color=NAVY_MID)
CELL_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)
HEADER_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=MED_NAVY, bottom=MED_NAVY)


def estimate_row_height(values: List[str], col_widths: List[int]) -> float:
    """精准估算中英文混排换行后的最佳行高，防止任何文字被裁切。"""
    max_lines = 1
    for val, width in zip(values, col_widths):
        if val is None:
            continue
        text = str(val)
        if not text:
            continue
        # 中文字符按约 1.85 英文字符宽度计算
        usable_chars = max(width - 2.5, 6)
        lines = 0
        for para in text.split("\n"):
            eff_len = sum(1.85 if ord(ch) > 127 else 1.0 for ch in para)
            lines += max(1, math.ceil(eff_len / usable_chars))
        if lines > max_lines:
            max_lines = lines
    return max(24.0, min(max_lines * 15.8 + 10.0, 165.0))


def style_title_banner(ws, max_col: int, title: str, subtitle: str):
    """统一渲染每张工作表顶部两行机构级标题横幅。"""
    last_col_letter = get_column_letter(max_col)
    ws.merge_cells(f"A1:{last_col_letter}1")
    ws.merge_cells(f"A2:{last_col_letter}2")

    c1 = ws["A1"]
    c1.value = title
    c1.font = Font(name=FONT_FAMILY, size=14, bold=True, color="FFFFFF")
    c1.fill = PatternFill("solid", fgColor=NAVY_DARK)
    c1.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[1].height = 34

    c2 = ws["A2"]
    c2.value = subtitle
    c2.font = Font(name=FONT_FAMILY, size=9.5, italic=False, color="1E3A5F")
    c2.fill = PatternFill("solid", fgColor=SLATE_SUB)
    c2.alignment = Alignment(horizontal="left", vertical="center", indent=1, wrap_text=True)
    ws.row_dimensions[2].height = 24
    ws.row_dimensions[3].height = 8


def build_module_sheet(wb: openpyxl.Workbook, mod: Dict[str, Any], rows: List[Dict[str, Any]]):
    """构建单张专题数据工作表，包含自动筛选、冻结窗格与条件色彩徽章。"""
    ws = wb.create_sheet(title=mod["sheet_name"])
    ws.views.sheetView[0].showGridLines = True

    columns = mod["columns"]
    max_col = len(columns)
    col_widths = [c[2] for c in columns]

    style_title_banner(ws, max_col, mod["title"], mod["subtitle"])

    # 第4行：表头
    ws.row_dimensions[4].height = 28
    for col_idx, (_, header_text, width) in enumerate(columns, start=1):
        cell = ws.cell(row=4, column=col_idx, value=header_text)
        cell.font = Font(name=FONT_FAMILY, size=10, bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor=NAVY_MID)
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = HEADER_BORDER
        ws.column_dimensions[get_column_letter(col_idx)].width = width

    # 第5行起：数据行
    for r_idx, item in enumerate(rows, start=5):
        seq = r_idx - 4
        is_even = (seq % 2 == 0)
        row_bg = ZEBRA_EVEN if is_even else ZEBRA_ODD

        row_values = []
        for col_idx, (field_key, _, _) in enumerate(columns, start=1):
            val = seq if field_key == "id_num" else item.get(field_key, "")
            row_values.append(val)
            cell = ws.cell(row=r_idx, column=col_idx, value=val)
            cell.border = CELL_BORDER

            if field_key == "id_num":
                cell.font = Font(name=FONT_FAMILY, size=9.5, bold=True, color="475569")
                cell.fill = PatternFill("solid", fgColor=row_bg)
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.number_format = "#,##0"
            elif field_key == "category":
                cell.font = Font(name=FONT_FAMILY, size=9.5, bold=True, color="1E3A5F")
                cell.fill = PatternFill("solid", fgColor=CAT_FILL if not is_even else "EFF5FB")
                cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
            elif field_key in ("name", "code"):
                cell.font = Font(
                    name="Consolas" if field_key == "code" else FONT_FAMILY,
                    size=9.5,
                    bold=True,
                    color="0F172A" if field_key == "name" else ACCENT_BLUE,
                )
                cell.fill = PatternFill("solid", fgColor=row_bg)
                cell.alignment = Alignment(
                    horizontal="center" if field_key == "code" else "left",
                    vertical="center",
                    wrap_text=True,
                )
            elif field_key == "level":
                bg, fg = LEVEL_STYLES.get(str(val), ("E2E8F0", "334155"))
                cell.font = Font(name=FONT_FAMILY, size=9, bold=True, color=fg)
                cell.fill = PatternFill("solid", fgColor=bg)
                cell.alignment = Alignment(horizontal="center", vertical="center")
            else:
                cell.font = Font(name=FONT_FAMILY, size=9.5, color="1E293B")
                cell.fill = PatternFill("solid", fgColor=row_bg)
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

        ws.row_dimensions[r_idx].height = estimate_row_height(row_values, col_widths)

    # 冻结前4行 + 自动筛选 + 打印页面设置
    ws.freeze_panes = "D5"
    last_row = 4 + len(rows)
    ws.auto_filter.ref = f"A4:{get_column_letter(max_col)}{last_row}"
    ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True


def build_dashboard_sheet(wb: openpyxl.Workbook, dataset: Dict[str, List[Dict[str, Any]]]):
    """构建第 0 张《0_全景导览与数据仪表盘》：全动态公式 + 难度统计 + 原生柱状图 + 官方数据源表。"""
    ws = wb.active
    ws.title = "0_全景导览与数据仪表盘"
    ws.views.sheetView[0].showGridLines = True

    col_widths = [24, 24, 12, 11, 10, 10, 10, 18, 22, 22]
    for i, w in enumerate(col_widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w

    style_title_banner(
        ws,
        10,
        "全球与中国金融市场全景数据手册 · 终极机构版 v4.0（单一数据源同步生成）",
        "16 大硬核专题数据底座：覆盖宏观央行 · 外汇利率债 · 全球/A股/港台指数 · 大宗商品比价 · 52期货硬参数 · 期权策略 · ETF工具 · 估值情绪 · 口径规则 · 行业高频KPI · 20次危机极值 · 财报策略 · 全球20大经济体解剖",
    )

    total_row = 9 + len(MODULES)  # 18模块 -> 行9..26，总计在行27

    # KPI 卡片区 (Row 4-6)
    kpi_specs = [
        ("A", "B", "全库收录机构级数据条目", f"=C{total_row}", f"覆盖 {len(MODULES)} 大专题表（全动态跨表公式）"),
        ("C", "D", "宏观 · 外汇 · 指数与ETF工具", "=SUM(C9:C13)+C17", "全球水龙头 + 全谱系指数 + 55实盘ETF"),
        ("E", "G", "商品 · 期货参数 · 期权 · 口径规则", "=SUM(C14:C16)+SUM(C18:C20)", "52期货参数 + 16期权策略 + 口径日历"),
        ("H", "J", "KPI · 危机 · 机构图谱 · 经济模型", f"=SUM(C21:C{total_row - 1})", "行业KPI + 20危机 + 20经济体 + 机构与经济模型"),
    ]
    ws.row_dimensions[4].height = 24
    ws.row_dimensions[5].height = 36
    ws.row_dimensions[6].height = 22

    for c_start, c_end, label, formula, desc in kpi_specs:
        ws.merge_cells(f"{c_start}4:{c_end}4")
        ws.merge_cells(f"{c_start}5:{c_end}5")
        ws.merge_cells(f"{c_start}6:{c_end}6")

        top_c = ws[f"{c_start}4"]
        top_c.value = label
        top_c.font = Font(name=FONT_FAMILY, size=10, bold=True, color="FFFFFF")
        top_c.fill = PatternFill("solid", fgColor=NAVY_MID)
        top_c.alignment = Alignment(horizontal="center", vertical="center")

        val_c = ws[f"{c_start}5"]
        val_c.value = formula
        val_c.font = Font(name="Consolas", size=20, bold=True, color=NAVY_DARK)
        val_c.fill = PatternFill("solid", fgColor=KPI_BG)
        val_c.alignment = Alignment(horizontal="center", vertical="center")
        val_c.number_format = "#,##0"

        sub_c = ws[f"{c_start}6"]
        sub_c.value = desc
        sub_c.font = Font(name=FONT_FAMILY, size=8.5, color="475569")
        sub_c.fill = PatternFill("solid", fgColor="FFFFFF")
        sub_c.alignment = Alignment(horizontal="center", vertical="center")

        # 边框补全
        s_idx = openpyxl.utils.column_index_from_string(c_start)
        e_idx = openpyxl.utils.column_index_from_string(c_end)
        for rr in (4, 5, 6):
            for cc in range(s_idx, e_idx + 1):
                ws.cell(row=rr, column=cc).border = CELL_BORDER

    ws.row_dimensions[7].height = 10

    # 模块明细动态统计表 (Row 8-21, 列 A-G)
    headers = ["专题模块名称", "对应工作表标签", "条目总数", "全库占比", "L1入门", "L2进阶", "L3机构"]
    ws.row_dimensions[8].height = 26
    for idx, h in enumerate(headers, start=1):
        cell = ws.cell(row=8, column=idx, value=h)
        cell.font = Font(name=FONT_FAMILY, size=10, bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor=NAVY_DARK)
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = HEADER_BORDER

    for i, mod in enumerate(MODULES):
        r = 9 + i
        sheet_name = mod["sheet_name"]
        rows_count = len(dataset[mod["id"]])
        last_data_row = 4 + rows_count
        level_col_letter = get_column_letter(len(mod["columns"]))
        bg = ZEBRA_EVEN if i % 2 == 1 else ZEBRA_ODD

        ws.row_dimensions[r].height = 23
        c_name = ws.cell(row=r, column=1, value=mod["short_name"] + " · " + mod["group"])
        c_tab = ws.cell(row=r, column=2, value=sheet_name)
        # 为工作表名称添加内部跳转超链接
        c_tab.hyperlink = f"#'{sheet_name}'!A1"
        c_cnt = ws.cell(row=r, column=3, value=f"=COUNT('{sheet_name}'!A5:A{last_data_row})")
        c_pct = ws.cell(row=r, column=4, value=f"=C{r}/$C${total_row}")
        c_l1 = ws.cell(row=r, column=5, value=f'=COUNTIF(\'{sheet_name}\'!{level_col_letter}5:{level_col_letter}{last_data_row},"L1入门")')
        c_l2 = ws.cell(row=r, column=6, value=f'=COUNTIF(\'{sheet_name}\'!{level_col_letter}5:{level_col_letter}{last_data_row},"L2进阶")')
        c_l3 = ws.cell(row=r, column=7, value=f'=COUNTIF(\'{sheet_name}\'!{level_col_letter}5:{level_col_letter}{last_data_row},"L3机构")')

        for col_idx, cell in enumerate([c_name, c_tab, c_cnt, c_pct, c_l1, c_l2, c_l3], start=1):
            cell.border = CELL_BORDER
            cell.fill = PatternFill("solid", fgColor=bg)
            if col_idx == 1:
                cell.font = Font(name=FONT_FAMILY, size=9.5, bold=True, color="0F172A")
                cell.alignment = Alignment(horizontal="left", vertical="center")
            elif col_idx == 2:
                cell.font = Font(name=FONT_FAMILY, size=9.5, underline="single", color=ACCENT_BLUE)
                cell.alignment = Alignment(horizontal="left", vertical="center")
            elif col_idx == 4:
                cell.font = Font(name="Consolas", size=9.5, color="334155")
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.number_format = "0.0%"
            else:
                cell.font = Font(name="Consolas", size=9.5, bold=(col_idx == 3), color="0F2942")
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.number_format = "#,##0"

    # 总计行 (动态定位)
    last_mod_row = total_row - 1
    ws.row_dimensions[total_row].height = 26
    total_vals = [
        "总计（全市场数据底座）",
        f"共 {len(MODULES)} 张核心知识工作表",
        f"=SUM(C9:C{last_mod_row})",
        f"=SUM(D9:D{last_mod_row})",
        f"=SUM(E9:E{last_mod_row})",
        f"=SUM(F9:F{last_mod_row})",
        f"=SUM(G9:G{last_mod_row})",
    ]
    for col_idx, val in enumerate(total_vals, start=1):
        cell = ws.cell(row=total_row, column=col_idx, value=val)
        cell.font = Font(name=FONT_FAMILY if col_idx <= 2 else "Consolas", size=10, bold=True, color=NAVY_DARK)
        cell.fill = PatternFill("solid", fgColor=TOTAL_BG)
        cell.border = HEADER_BORDER
        cell.alignment = Alignment(horizontal="left" if col_idx <= 2 else "right", vertical="center")
        if col_idx == 4:
            cell.number_format = "0.0%"
        elif col_idx >= 3:
            cell.number_format = "#,##0"

    # 右侧原生 Excel 图表：各核心模块条目数量分布横向柱状图
    chart = BarChart()
    chart.type = "bar"
    chart.style = 10
    chart.title = f"{len(MODULES)}大核心数据模块收录规模分布"
    chart.y_axis.title = None
    chart.x_axis.title = "条目数"
    data_ref = Reference(ws, min_col=3, min_row=8, max_row=last_mod_row)
    cats_ref = Reference(ws, min_col=2, min_row=9, max_row=last_mod_row)
    chart.add_data(data_ref, titles_from_data=True)
    chart.set_categories(cats_ref)
    chart.legend = None
    chart.width = 14.5
    chart.height = 15.2
    ws.add_chart(chart, "H8")

    # 下方：权威免费一手数据源导航表
    src_title_row = total_row + 2
    src_header_row = total_row + 3
    ws.row_dimensions[total_row + 1].height = 12
    ws.merge_cells(f"A{src_title_row}:J{src_title_row}")
    sec_h = ws[f"A{src_title_row}"]
    sec_h.value = "全球与中国金融数据权威免费一手数据源导航（官方可验证检索入口）"
    sec_h.font = Font(name=FONT_FAMILY, size=10.5, bold=True, color="FFFFFF")
    sec_h.fill = PatternFill("solid", fgColor=NAVY_DARK)
    sec_h.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[src_title_row].height = 26

    src_headers = [
        ("A", "B", "官方数据机构 / 平台名称"),
        ("C", "D", "数据覆盖领域"),
        ("E", "G", "权威网址 (可点击直达)"),
        ("H", "J", "核心可查免费数据与实操用途"),
    ]
    ws.row_dimensions[src_header_row].height = 24
    for cs, ce, text in src_headers:
        ws.merge_cells(f"{cs}{src_header_row}:{ce}{src_header_row}")
        c = ws[f"{cs}{src_header_row}"]
        c.value = text
        c.font = Font(name=FONT_FAMILY, size=9.5, bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor=NAVY_MID)
        c.alignment = Alignment(horizontal="center", vertical="center")
        s_i = openpyxl.utils.column_index_from_string(cs)
        e_i = openpyxl.utils.column_index_from_string(ce)
        for cc in range(s_i, e_i + 1):
            ws.cell(row=src_header_row, column=cc).border = CELL_BORDER

    for idx, src in enumerate(OFFICIAL_DATA_SOURCES):
        rr = src_header_row + 1 + idx
        bg = ZEBRA_EVEN if idx % 2 == 1 else ZEBRA_ODD
        ws.row_dimensions[rr].height = 25

        pairs = [
            ("A", "B", src["name"], True, False),
            ("C", "D", src["category"], False, False),
            ("E", "G", src["url"], False, True),
            ("H", "J", src["desc"], False, False),
        ]
        for cs, ce, val, is_bold, is_link in pairs:
            ws.merge_cells(f"{cs}{rr}:{ce}{rr}")
            cell = ws[f"{cs}{rr}"]
            cell.value = val
            if is_link:
                cell.hyperlink = val
                cell.font = Font(name="Consolas", size=9, underline="single", color=ACCENT_BLUE)
            else:
                cell.font = Font(name=FONT_FAMILY, size=9.5, bold=is_bold, color="0F172A")
            cell.fill = PatternFill("solid", fgColor=bg)
            cell.alignment = Alignment(
                horizontal="center" if cs == "C" else "left",
                vertical="center",
                wrap_text=True,
            )
            s_i = openpyxl.utils.column_index_from_string(cs)
            e_i = openpyxl.utils.column_index_from_string(ce)
            for cc in range(s_i, e_i + 1):
                ws.cell(row=rr, column=cc).border = CELL_BORDER

    ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True


def generate_excel(dataset: Dict[str, List[Dict[str, Any]]], output_path: str):
    """生成完整机构强化版 Excel 文件。"""
    wb = openpyxl.Workbook()
    build_dashboard_sheet(wb, dataset)
    for mod in MODULES:
        build_module_sheet(wb, mod, dataset[mod["id"]])
    wb.save(output_path)
