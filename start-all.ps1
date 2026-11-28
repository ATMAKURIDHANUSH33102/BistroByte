# BistroByte Microservices Launcher Script for PowerShell
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "   Starting BistroByte Microservices System (Review 1)  " -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan

if (-not $env:DB_PASSWORD) {
    $env:DB_PASSWORD = "root"
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition

Write-Host "`n[1/5] Starting Eureka Discovery Server (Port 9000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$scriptDir\BistroByte-eureka-server'; ..\mvnw.cmd spring-boot:run"

Write-Host "Waiting 10 seconds for Eureka Server to boot..." -ForegroundColor Gray
Start-Sleep -Seconds 10

Write-Host "[2/5] Starting User Service (Port 8081)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:DB_PASSWORD='$($env:DB_PASSWORD)'; cd '$scriptDir\BistroByte-user-service'; ..\mvnw.cmd spring-boot:run"

Write-Host "[3/5] Starting Menu Service (Port 8082)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:DB_PASSWORD='$($env:DB_PASSWORD)'; cd '$scriptDir\BistroByte-menu-service'; ..\mvnw.cmd spring-boot:run"

Write-Host "[4/5] Starting Order Service (Port 8083)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:DB_PASSWORD='$($env:DB_PASSWORD)'; cd '$scriptDir\BistroByte-order-service'; ..\mvnw.cmd spring-boot:run"

Write-Host "Waiting 8 seconds before launching API Gateway..." -ForegroundColor Gray
Start-Sleep -Seconds 8

Write-Host "[5/5] Starting Spring Cloud API Gateway (Port 8080)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$scriptDir\BistroByte-api-gateway'; ..\mvnw.cmd spring-boot:run"

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host "   All 5 BistroByte Microservices are launching!        " -ForegroundColor Yellow
Write-Host "   - Eureka Dashboard: http://localhost:9000            " -ForegroundColor White
Write-Host "   - API Gateway Base: http://localhost:8080            " -ForegroundColor White
Write-Host "========================================================" -ForegroundColor Cyan
