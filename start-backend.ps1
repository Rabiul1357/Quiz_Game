# Starts the Spring Boot backend on http://localhost:8080
# Default SQL mode: embedded file-based SQL database (./backend/data/mcq_solver_db, MySQL mode)
# To run with your local MySQL 8.0 server instead:
#   $env:DB_PASSWORD="your_mysql_password"
#   .\start-backend.ps1 -Profile mysql

param(
    [ValidateSet("local", "mysql")]
    [string]$Profile = "local"
)

$MavenCmd = "$env:USERPROFILE\.m2\wrapper\dists\apache-maven-3.9.9\apache-maven-3.9.9\bin\mvn.cmd"
if (-not (Test-Path $MavenCmd)) {
    $MavenCmd = "mvn"
}

Set-Location "$PSScriptRoot\backend"
Write-Host "Starting MCQ Solver Backend (SQL profile: $Profile)..." -ForegroundColor Cyan
& $MavenCmd spring-boot:run "-Dspring-boot.run.profiles=$Profile"
