@echo off
chcp 65001 >nul
title 同步单一数据源 -> 强化版Excel + 网站JSON
echo ============================================================
echo   正在从单一数据源重新构建强化版 Excel 与网站数据库...
echo ============================================================
cd /d "%~dp0data_pipeline"
python build_all.py
echo.
echo 同步完成！可按任意键关闭。
pause
