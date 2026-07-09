@echo off
chcp 65001 >nul
title 停止 TRPG 跑团机器人

echo 正在查找并停止跑团服务...
taskkill /F /IM node.exe /FI "WINDOWTITLE eq TRPG*" 2>nul
taskkill /F /IM node.exe 2>nul

echo.
echo 已停止。
pause
