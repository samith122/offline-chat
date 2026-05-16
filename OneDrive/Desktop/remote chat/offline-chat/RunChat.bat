@echo off
title AirChat Server
echo Starting AirChat Server...
echo Please leave this black window open while you chat!
start http://localhost:3000
node server.js
pause