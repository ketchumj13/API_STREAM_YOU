#!/bin/bash

###############################################################################
# StreamYou Kiosk Launcher - IMPROVED WITH BETTER TIMING
# This version waits properly for all services to be ready
###############################################################################

# Log everything for debugging
exec 2>&1 | tee -a /tmp/streamyou-kiosk.log
echo "=== StreamYou Kiosk Starting - $(date) ==="

# Set display
export DISPLAY=:0
echo "Display set to :0"

# Give X server more time to fully initialize
echo "Waiting for X server to be ready..."
sleep 8

# Verify X is actually responding
RETRIES=0
MAX_RETRIES=30
while ! xset q &>/dev/null; do
    echo "X server not ready yet, waiting... (attempt $RETRIES/$MAX_RETRIES)"
    sleep 1
    RETRIES=$((RETRIES + 1))
    if [ $RETRIES -ge $MAX_RETRIES ]; then
        echo "ERROR: X server failed to start after $MAX_RETRIES attempts"
        exit 1
    fi
done
echo "X server is ready!"

# Wait for StreamYou service to be responding
echo "Waiting for StreamYou service..."
RETRIES=0
MAX_RETRIES=60
while ! curl -s -f http://localhost:3000 > /dev/null 2>&1; do
    echo "StreamYou not ready yet, waiting... (attempt $RETRIES/$MAX_RETRIES)"
    sleep 1
    RETRIES=$((RETRIES + 1))
    if [ $RETRIES -ge $MAX_RETRIES ]; then
        echo "ERROR: StreamYou service not responding after $MAX_RETRIES seconds"
        echo "Checking service status..."
        systemctl status streamyou --no-pager
        exit 1
    fi
done
echo "StreamYou is ready!"

# Configure display settings (ignore errors if extensions not available)
echo "Configuring display settings..."
xset s off 2>/dev/null
xset s noblank 2>/dev/null
# Note: -dpms may not be available, that's okay

# Hide cursor
echo "Hiding cursor..."
unclutter -idle 0.1 -root &

# Clean up any existing Chromium instances
echo "Cleaning up existing Chromium instances..."
killall chromium-browser 2>/dev/null
killall chromium 2>/dev/null
killall chrome 2>/dev/null
sleep 3

# Detect Chromium command (different systems use different names)
CHROMIUM_CMD=""
for cmd in chromium-browser chromium google-chrome chrome; do
    if command -v "$cmd" &> /dev/null; then
        CHROMIUM_CMD="$cmd"
        echo "Found Chromium: $CHROMIUM_CMD"
        break
    fi
done

if [ -z "$CHROMIUM_CMD" ]; then
    echo "ERROR: Chromium not found! Please install it:"
    echo "  sudo apt install -y chromium"
    exit 1
fi

# Remove Chromium crash flags if they exist
rm -f ~/.config/chromium/SingletonLock 2>/dev/null
rm -f ~/.config/chromium/SingletonSocket 2>/dev/null
rm -f ~/.config/chromium/Default/Preferences.tmp 2>/dev/null

# Start Chromium in kiosk mode
echo "Starting Chromium in kiosk mode..."
$CHROMIUM_CMD \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --no-first-run \
  --disable-session-crashed-bubble \
  --disable-component-update \
  --disable-features=TranslateUI,MediaRouter \
  --check-for-update-interval=31536000 \
  --password-store=basic \
  --disable-restore-session-state \
  --disable-background-networking \
  --disable-sync \
  --metrics-recording-only \
  --safebrowsing-disable-auto-update \
  --incognito \
  --no-default-browser-check \
  --no-first-run \
  --disable-default-apps \
  http://localhost:3000 > /tmp/chromium.log 2>&1 &

CHROMIUM_PID=$!
echo "Chromium started with PID: $CHROMIUM_PID"

# Give Chromium a moment to start
sleep 2

# Verify Chromium is running
if ps -p $CHROMIUM_PID > /dev/null; then
    echo "Chromium is running successfully"
else
    echo "ERROR: Chromium failed to start!"
    echo "Chromium log:"
    cat /tmp/chromium.log
    exit 1
fi

# Start window manager
echo "Starting window manager..."
matchbox-window-manager -use_titlebar no > /tmp/matchbox.log 2>&1 &
WM_PID=$!
echo "Window manager started with PID: $WM_PID"

echo "=== Kiosk startup complete - $(date) ==="
echo "Logs available at:"
echo "  - /tmp/streamyou-kiosk.log (this output)"
echo "  - /tmp/chromium.log (Chromium output)"
echo "  - /tmp/matchbox.log (Window manager output)"

# Keep script running and monitor Chromium
while true; do
    if ! ps -p $CHROMIUM_PID > /dev/null; then
        echo "WARNING: Chromium crashed at $(date)"
        echo "Restarting Chromium..."
        
        $CHROMIUM_CMD \
          --kiosk \
          --noerrdialogs \
          --disable-infobars \
          --no-first-run \
          --disable-session-crashed-bubble \
          --disable-features=TranslateUI \
          --password-store=basic \
          --incognito \
          http://localhost:3000 > /tmp/chromium.log 2>&1 &
        
        CHROMIUM_PID=$!
        echo "Chromium restarted with PID: $CHROMIUM_PID"
    fi
    sleep 10
done
