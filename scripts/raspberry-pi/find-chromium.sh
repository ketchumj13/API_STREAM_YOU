#!/bin/bash

###############################################################################
# Fix Chromium Command Detection
# Finds the correct Chromium executable on your system
###############################################################################

echo "Checking for Chromium installation..."
echo ""

# Check all possible Chromium command names
CHROMIUM_COMMANDS=("chromium-browser" "chromium" "google-chrome" "chrome")

FOUND_CHROMIUM=""
for cmd in "${CHROMIUM_COMMANDS[@]}"; do
    if command -v "$cmd" &> /dev/null; then
        echo "✓ Found: $cmd at $(which $cmd)"
        FOUND_CHROMIUM="$cmd"
        break
    else
        echo "✗ Not found: $cmd"
    fi
done

echo ""

if [ -z "$FOUND_CHROMIUM" ]; then
    echo "ERROR: No Chromium/Chrome installation found!"
    echo ""
    echo "Install Chromium with:"
    echo "  sudo apt update"
    echo "  sudo apt install -y chromium"
    echo ""
    exit 1
else
    echo "SUCCESS: Using Chromium command: $FOUND_CHROMIUM"
    echo ""
    echo "Version:"
    $FOUND_CHROMIUM --version 2>/dev/null || echo "Could not determine version"
    echo ""
    echo "This is the command that should be in your kiosk launcher script."
fi
