@echo off
cd /d "%~dp0game"
start "" "http://127.0.0.1:3187/"
node server.js
