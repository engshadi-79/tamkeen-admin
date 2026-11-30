@echo off
chcp 65001 >nul
title جسر Claude - مساعد تمكين
echo جسر Claude لمساعد تمكين. اترك هذه النافذة مفتوحة.
node "%~dp0claude-bridge.js"
pause
