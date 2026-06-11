@echo off
chcp 65001 >nul
title 360 互動全景導覽編輯器
cd /d "%~dp0"

echo ========================================
echo   360 互動全景導覽編輯器 - 啟動中...
echo ========================================
echo.

REM 檢查 Node.js 是否安裝
where node >nul 2>nul
if errorlevel 1 (
    echo [錯誤] 找不到 Node.js，請先安裝：https://nodejs.org/
    pause
    exit /b 1
)

REM 首次執行時自動安裝依賴
if not exist "node_modules" (
    echo [提示] 偵測到尚未安裝依賴套件，執行 npm install...
    call npm install
    if errorlevel 1 (
        echo [錯誤] npm install 失敗，請檢查網路連線後重試。
        pause
        exit /b 1
    )
    echo.
)

echo [提示] 啟動開發伺服器（http://localhost:3000/）...
echo [提示] 關閉此視窗即可停止伺服器。
echo.

REM 延遲 3 秒後自動開啟瀏覽器
start "" /b cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000/"

call npm run dev

pause
