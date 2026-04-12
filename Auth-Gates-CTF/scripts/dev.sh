#!/bin/bash

# Auth-Gates CTF - Unified Development Launcher
# Starts all microservices with colored prefixes

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${CYAN}🚀 AUTH-GATES CTF: INITIALIZING MULTI-SERVICE STACK...${NC}"

# Helper function to run a command with a prefix
run_service() {
    local name=$1
    local color=$2
    local dir=$3
    local cmd=$4
    
    echo -e "${color}[$name] Starting...${NC}"
    (cd "$dir" && eval "$cmd" 2>&1 | while read -r line; do echo -e "${color}[$name]${NC} $line"; done) &
}

# 1. Main Engine (Rust)
run_service "ENGINE" "$GREEN" "src/engine" "cargo run --quiet -- --server"

# 2. Report Engine (Node)
run_service "REPORT" "$BLUE" "src/report-engine" "npm run dev --silent"

# 3. Replay Engine (Rust)
run_service "REPLAY" "$YELLOW" "src/replay-engine" "cargo run --quiet"

# 4. Panel (React) - Port 3000
run_service "PANEL" "$MAGENTA" "src/panel" "npm run dev -- --port 3000"

# 5. Playground (React) - Port 3003
run_service "PLAY" "$CYAN" "src/playground" "npm run dev -- --port 3003"

# Keep script alive and handle termination
cleanup() {
    echo -e "\n${RED}🛑 STOPPED: Terminating all services...${NC}"
    pkill -P $$
    exit
}

trap cleanup SIGINT SIGTERM

echo -e "${GREEN}✅ ALL SYSTEMS ENGAGED. Press Ctrl+C to shutdown the stack.${NC}"
wait
