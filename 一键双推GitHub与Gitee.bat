@echo off
chcp 65001 >nul
title 一键同步推送至 GitHub 与 Gitee
echo ============================================================
echo   正在推送最新代码至 GitHub (origin) 并同步至 Gitee (gitee)...
echo ============================================================
cd /d "%~dp0"
git push origin main
if errorlevel 1 (
  echo [错误] 推送 GitHub 失败，请检查网络或认证！
  pause
  exit /b 1
)
echo [成功] GitHub 推送完成，GitHub Pages 将自动构建上线！
echo.
git push gitee main
if errorlevel 1 (
  echo [提示] Gitee 推送失败，请确认 Gitee 仓库 Lucky-BQR/fin-data-academy 已存在且 SSH 正常。
  pause
  exit /b 1
)
echo [成功] 已完成 GitHub + Gitee 双仓库同步！
pause
