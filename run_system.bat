@echo off
title AI-Based Fake Identity & Document Screening System
echo =====================================================================
echo  AI-Based Fake Identity and Document Screening System
echo =====================================================================
echo Starting FastAPI AI Forensics Server on http://127.0.0.1:8000 ...
cd backend
call .\venv\Scripts\activate.bat
python -m uvicorn main:app --host 127.0.0.1 --port 8000
pause
