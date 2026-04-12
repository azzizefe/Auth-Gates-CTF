# Auth-Gates CTF - PowerShell Development Launcher
# Starts all microservices in separate background processes

$host.UI.RawUI.WindowTitle = "Auth-Gates CTF - unified Launcher"

function Start-Service {
    param (
        [string]$Name,
        [string]$Dir,
        [string]$Cmd,
        [ConsoleColor]$Color
    )
    
    Write-Host "[$Name] Starting in $Dir..." -ForegroundColor $Color
    Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", "cd `"$Dir`"; `$Host.UI.RawUI.WindowTitle = 'Auth-Gates: $Name'; $Cmd"
}

Write-Host "🚀 AUTH-GATES CTF: INITIALIZING MULTI-SERVICE STACK..." -ForegroundColor Cyan

# 1. Main Engine (Rust) - Port 3001
# Note: This may fail if toolchain is not fixed
Start-Service -Name "ENGINE" -Dir "src/engine" -Cmd "cargo run -- --server" -Color Green

# 2. Report Engine (Node) - Port 3004
Start-Service -Name "REPORT" -Dir "src/report-engine" -Cmd "npm run dev" -Color Blue

# 3. Replay Engine (Rust) - Port 3005
Start-Service -Name "REPLAY" -Dir "src/replay-engine" -Cmd "cargo run" -Color Yellow

# 4. Panel (React) - Port 3000
Start-Service -Name "PANEL" -Dir "src/panel" -Cmd "npm run dev -- --port 3000" -Color Magenta

# 5. Playground (React) - Port 3003
Start-Service -Name "PLAY" -Dir "src/playground" -Cmd "npm run dev -- --port 3003" -Color Cyan

Write-Host "✅ ALL SYSTEMS ENGAGED (Check secondary windows for status)." -ForegroundColor Green
Write-Host "Panel: http://localhost:3000" -ForegroundColor White
Write-Host "Playground: http://localhost:3003" -ForegroundColor White
