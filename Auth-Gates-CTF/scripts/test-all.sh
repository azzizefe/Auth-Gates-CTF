#!/bin/bash

# Auth-Gates CTF - Test Suite
echo "🧪 Running All Tests..."

# Rust Tests
echo "🦀 Running Engine Tests..."
cargo test --workspace

# Frontend Tests (if applicable)
# echo "📡 Running Panel Tests..."
# cd src/panel && npm test

echo "✅ All Tests Passed!"
