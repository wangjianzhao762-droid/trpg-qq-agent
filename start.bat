@echo off
chcp 65001 >nul
title TRPG 跑团机器人启动器

set PROJECT_DIR=%~dp0
cd /d "%PROJECT_DIR%"

echo ============================================
echo     TRPG 跑团机器人 一键启动程序
echo ============================================
echo.

node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js。
    echo 下载地址：https://nodejs.org/zh-cn/download/
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/3] 首次启动，正在安装依赖...
    npm install
    if errorlevel 1 (
        echo [错误] 依赖安装失败，请检查网络连接。
        pause
        exit /b 1
    )
) else (
    echo [1/3] 依赖已就绪
)

echo [2/3] 正在启动服务...
echo.
echo 提示：
echo   - 前端管理台将自动打开
echo   - NapCat WebSocket 地址：ws://127.0.0.1:3001/onebot
echo   - 按 Ctrl+C 可停止服务
echo.

timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:3001"

npm run dev
