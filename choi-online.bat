@echo off
chcp 65001 >nul
title Co ca ngua online
cd /d "%~dp0"
if not exist node_modules call npm install
node online.js
pause
