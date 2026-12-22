@echo off
chcp 65001 >nul
title FinData Terminal · 全球与中国金融市场数据端学习终端
echo ============================================================
echo   正在启动 FinData Terminal 金融数据端学习终端...
echo   本地访问地址：http://localhost:5173
echo   提示：按 Ctrl+C 可停止本地服务
echo ============================================================
cd /d "%~dp0web"
start "" http://localhost:5173
npm run dev
pause
