# Quick Fix Commands for Black Screen Issue

## Copy and paste these commands on your Raspberry Pi (in tty2):

### Step 1: Pull the latest code with improved kiosk launcher
```bash
cd ~/API_STREAM_YOU
git pull
```

### Step 2: Replace the kiosk launcher with the improved version
```bash
sudo cp scripts/raspberry-pi/streamyou-kiosk-improved.sh /usr/local/bin/streamyou-kiosk
sudo chmod +x /usr/local/bin/streamyou-kiosk
```

### Step 3: Test it RIGHT NOW (without rebooting)
```bash
# Kill everything on display :0
sudo pkill -9 X
sudo pkill -9 chromium
sudo pkill -9 matchbox

# Wait a moment
sleep 3

# Start the kiosk launcher
startx /usr/local/bin/streamyou-kiosk -- :0 -nocursor &
```

### Step 4: Switch to tty1 to see it
Press: **Ctrl+Alt+F1**

You should now see StreamYou loading!

---

## If it works, great! If not, check the logs:

Press **Ctrl+Alt+F2** to get back to the command prompt, then:

```bash
# Check the kiosk launcher log
cat /tmp/streamyou-kiosk.log

# Check Chromium log
cat /tmp/chromium.log

# Check if StreamYou service is running
sudo systemctl status streamyou

# Check if you can access StreamYou
curl http://localhost:3000
```

---

## What the improved script does differently:

1. **Waits up to 30 seconds for X server** to be fully ready (not just 5 seconds)
2. **Waits up to 60 seconds for StreamYou** service to respond (with retry loop)
3. **Verifies X server is actually responding** before proceeding
4. **Cleans up Chromium lock files** that might prevent startup
5. **Logs everything** to /tmp/streamyou-kiosk.log for debugging
6. **Monitors Chromium** and automatically restarts it if it crashes
7. **More Chromium flags** to prevent crash dialogs and session restore issues

---

## If you still see a black screen after this:

Run this to see what went wrong:

```bash
cat /tmp/streamyou-kiosk.log
```

The log will tell you exactly where it's failing:
- "X server not ready" = X server problem
- "StreamYou not ready" = Service not running
- "Chromium failed to start" = Chromium issue

Share that log output and I'll give you the exact fix!
