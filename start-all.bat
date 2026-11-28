@echo off
title BistroByte Microservices Launcher
echo ========================================================
echo   Starting BistroByte Microservices System (Review 1)
echo ========================================================

if "%DB_PASSWORD%"=="" (
    set DB_PASSWORD=root
)

echo.
echo [1/5] Starting Eureka Discovery Server (Port 9000)...
start "Eureka Server [9000]" cmd /k "title Eureka Server [9000] && cd /d %~dp0BistroByte-eureka-server && ..\mvnw.cmd spring-boot:run"

echo Waiting 10 seconds for Eureka Server to initialize...
timeout /t 10 /nobreak >nul

echo [2/5] Starting User Service (Port 8081)...
start "User Service [8081]" cmd /k "title User Service [8081] && set DB_PASSWORD=%DB_PASSWORD% && cd /d %~dp0BistroByte-user-service && ..\mvnw.cmd spring-boot:run"

echo [3/5] Starting Menu Service (Port 8082)...
start "Menu Service [8082]" cmd /k "title Menu Service [8082] && set DB_PASSWORD=%DB_PASSWORD% && cd /d %~dp0BistroByte-menu-service && ..\mvnw.cmd spring-boot:run"

echo [4/5] Starting Order Service (Port 8083)...
start "Order Service [8083]" cmd /k "title Order Service [8083] && set DB_PASSWORD=%DB_PASSWORD% && cd /d %~dp0BistroByte-order-service && ..\mvnw.cmd spring-boot:run"

echo Waiting 8 seconds before launching API Gateway...
timeout /t 8 /nobreak >nul

echo [5/5] Starting Spring Cloud API Gateway (Port 8080)...
start "API Gateway [8080]" cmd /k "title API Gateway [8080] && cd /d %~dp0BistroByte-api-gateway && ..\mvnw.cmd spring-boot:run"

echo.
echo ========================================================
echo   All 5 BistroByte Microservices have been launched!
echo   Eureka Dashboard: http://localhost:9000
echo   API Gateway Base: http://localhost:8080
echo ========================================================
pause
