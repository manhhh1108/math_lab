@echo off
rem Bam dup de chay MathLab VN cho buoi trinh dien (xem docs\trinh-dien-offline.md).
rem Them -Dung de tat, -Cong 8000 de doi cong.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0chay.ps1" %*
pause
