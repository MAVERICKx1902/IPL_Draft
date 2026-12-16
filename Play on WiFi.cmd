@echo off
cd /d "%~dp0game"
set HOST=0.0.0.0
set PORT=3188
echo Use only on a trusted private network. Send a friend your Wi-Fi address below and the room code.
node -e "for(let a of Object.values(require('os').networkInterfaces()).flat())if(a.family==='IPv4'&&!a.internal)console.log('http://'+a.address+':3188/')"
start "" "http://127.0.0.1:3188/"
node server.js
pause
