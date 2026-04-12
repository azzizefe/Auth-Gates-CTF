#!/bin/bash

# Auth-Gates CTF - Build Script
echo "🏗️ Building Auth-Gates CTF..."

# Build Rust Engine
echo "🦀 Building Engine..."
cd src/engine && cargo build --release

# Build ML Engine
echo "🧠 Building ML Engine..."
cd src/ml-engine && cargo build --release

# Build Replay Engine
echo "🔁 Building Replay Engine..."
cd src/replay-engine && cargo build --release

# Build Panel
echo "📡 Building Panel..."
cd src/panel && npm install && npm run build

# Build Playground
echo "🧪 Building Playground..."
cd src/playground && npm install && npm run build

# Build Report Engine
echo "📄 Building Report Engine..."
cd src/report-engine && npm install

echo "✅ Build Complete!"
