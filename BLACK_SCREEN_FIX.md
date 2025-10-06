# Black Screen After Auto-Boot Setup - Emergency Fix

## Your Current Situation

You're seeing a black screen instead of StreamYou after enabling auto-boot. You've accessed tty2 (Ctrl+Alt+F2) and logged in successfully.

---

## Quick Diagnostic Steps

Run these commands one by one to find the problem:

### 1. Check if StreamYou service is running

```bash
sudo systemctl status streamyou
```

**If it shows "active (running)"** - ✅ Service is OK  
**If it shows "failed" or "inactive"** - ❌ Service issue (see Fix 1 below)

### 2. Check if you can access StreamYou

```bash
curl http://localhost:3000
```

**If you see HTML output** - ✅ Server is OK  
**If you see "Connection refused"** - ❌ Server issue (see Fix 1 below)

### 3. Check what's running on tty1 (where the black screen is)

```bash
ps aux | grep -E "X|chromium|matchbox"
```

**If you see X, chromium, and matchbox processes** - ✅ Apps are running  
**If you see nothing or just X** - ❌ Kiosk launcher failed (see Fix 2 below)

### 4. Check X server logs for errors

```bash
cat ~/.local/share/xorg/Xorg.0.log | grep -E "EE|WW" | tail -20
```

This shows X server errors/warnings.

### 5. Check if Chromium crashed

```bash
ls -la ~/.config/chromium/
```

Check for crash files or lock files that might prevent startup.

---

## Common Fixes

### Fix 1: StreamYou Service Not Running

If the service isn't running:

```bash
# Try to start it
sudo systemctl start streamyou

# Check for errors
sudo journalctl -u streamyou -n 50 --no-pager

# If you see errors about missing files or dependencies:
cd /opt/streamyou
sudo npm install
sudo npm run build
sudo systemctl restart streamyou
```

### Fix 2: X Server Started But Chromium Didn't Launch

This is the most common issue. Let's check and fix:

```bash
# Check if kiosk script exists and is executable
ls -la /usr/local/bin/streamyou-kiosk
cat /usr/local/bin/streamyou-kiosk
```

**If the script looks wrong or is missing, recreate it:**

```bash
sudo nano /usr/local/bin/streamyou-kiosk
```

Paste this exact content:

```bash
#!/bin/bash
# StreamYou Kiosk Mode Launcher

# Set display
export DISPLAY=:0

# Wait for X to be fully ready
sleep 5

# Wait for StreamYou service
while ! curl -s http://localhost:3000 > /dev/null; do
  echo "Waiting for StreamYou service..."
  sleep 2
done

# Disable screen blanking
xset s off 2>/dev/null || true
xset -dpms 2>/dev/null || true
xset s noblank 2>/dev/null || true

# Hide cursor
unclutter -idle 0.1 -root &

# Kill any existing Chromium instances
killall chromium-browser 2>/dev/null || true
sleep 2

# Start Chromium in kiosk mode
chromium-browser \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --no-first-run \
  --disable-session-crashed-bubble \
  --disable-features=TranslateUI \
  --password-store=basic \
  --incognito \
  http://localhost:3000 &

# Start window manager
matchbox-window-manager -use_titlebar no &

# Keep script running
wait
```

Save (Ctrl+X, Y, Enter) and make executable:

```bash
sudo chmod +x /usr/local/bin/streamyou-kiosk
```

### Fix 3: Missing Required Packages

Check if all required packages are installed:

```bash
# Check for missing packages
dpkg -l | grep -E "xserver-xorg|xinit|chromium-browser|matchbox-window-manager|unclutter"

# If any are missing, install them:
sudo apt update
sudo apt install -y xserver-xorg xinit x11-xserver-utils chromium-browser matchbox-window-manager unclutter
```

### Fix 4: .bash_profile Issue

Check your .bash_profile:

```bash
cat ~/.bash_profile
```

It should contain this:

```bash
# StreamYou Kiosk Auto-Start
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  startx /usr/local/bin/streamyou-kiosk -- -nocursor vt$XDG_VTNR
fi
```

If it's different or missing, fix it:

```bash
nano ~/.bash_profile
```

Replace content with the above, save and exit.

---

## Emergency: Return to Normal Desktop

If you just want to get back to the normal Raspbian desktop:

### Temporary Fix (Until Next Reboot)

```bash
# Kill everything on tty1
sudo pkill -9 X
sudo pkill -9 chromium

# Switch back to graphical boot
sudo systemctl set-default graphical.target

# Disable auto-boot
mv ~/.bash_profile ~/.bash_profile.disabled

# Reboot
sudo reboot
```

This will boot you back to normal Raspbian desktop.

### Permanent Disable

```bash
# Remove auto-login
sudo rm /etc/systemd/system/getty@tty1.service.d/autologin.conf

# Remove auto-start
rm ~/.bash_profile

# Switch to desktop boot
sudo systemctl set-default graphical.target

# Reboot
sudo reboot
```

---

## Try to Fix and Restart Kiosk Mode

After running the fixes above, try restarting kiosk mode:

### Option 1: Reboot

```bash
sudo reboot
```

### Option 2: Test Without Rebooting

```bash
# Switch to tty1
# Press Ctrl+Alt+F1

# You should see the auto-login happen
# If you still see black screen, switch back to tty2 (Ctrl+Alt+F2)
```

### Option 3: Manually Test the Kiosk Launcher

```bash
# Make sure nothing is running on :0
sudo pkill X
sudo pkill chromium

# Wait a moment
sleep 3

# Try to start X with kiosk launcher manually
startx /usr/local/bin/streamyou-kiosk -- :0 -nocursor &

# Watch for errors
# If Chromium opens, it's working!
```

---

## Debug Mode - See What's Happening

If you want to see detailed output to find the problem:

```bash
# Create a debug version of the kiosk launcher
sudo nano /usr/local/bin/streamyou-kiosk-debug
```

Paste this:

```bash
#!/bin/bash
# StreamYou Kiosk Mode Launcher - DEBUG VERSION

# Log file
LOG="/tmp/kiosk-debug.log"
exec > >(tee -a "$LOG") 2>&1

echo "=== StreamYou Kiosk Launcher Debug - $(date) ==="

# Set display
export DISPLAY=:0
echo "DISPLAY set to: $DISPLAY"

# Wait for X to be fully ready
echo "Waiting 5 seconds for X to be ready..."
sleep 5

# Check if X is running
if ! xset q &>/dev/null; then
    echo "ERROR: X server not responding!"
    exit 1
fi
echo "X server is responding"

# Wait for StreamYou service
echo "Checking StreamYou service..."
while ! curl -s http://localhost:3000 > /dev/null; do
  echo "Waiting for StreamYou service... ($(date +%H:%M:%S))"
  sleep 2
done
echo "StreamYou service is responding"

# Disable screen blanking
echo "Disabling screen blanking..."
xset s off 2>&1
xset -dpms 2>&1
xset s noblank 2>&1

# Hide cursor
echo "Starting unclutter..."
unclutter -idle 0.1 -root &

# Kill any existing Chromium instances
echo "Killing existing Chromium instances..."
killall chromium-browser 2>&1
sleep 2

# Start Chromium in kiosk mode
echo "Starting Chromium in kiosk mode..."
chromium-browser \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --no-first-run \
  --disable-session-crashed-bubble \
  --disable-features=TranslateUI \
  --password-store=basic \
  --incognito \
  http://localhost:3000 &

CHROME_PID=$!
echo "Chromium started with PID: $CHROME_PID"

# Start window manager
echo "Starting matchbox window manager..."
matchbox-window-manager -use_titlebar no &
WM_PID=$!
echo "Window manager started with PID: $WM_PID"

echo "=== Kiosk launcher setup complete ==="
echo "Check this log file if issues occur: $LOG"

# Keep script running
wait
```

Make it executable and run it:

```bash
sudo chmod +x /usr/local/bin/streamyou-kiosk-debug

# Kill everything first
sudo pkill X
sleep 3

# Run debug version
startx /usr/local/bin/streamyou-kiosk-debug -- :0 -nocursor &

# Check the log
tail -f /tmp/kiosk-debug.log
```

This will show you exactly where it's failing.

---

## Most Likely Causes of Black Screen

Based on common issues:

### 1. **Chromium took too long to start**
   - Fix: Increase sleep time in kiosk script from 3 to 5 or 10 seconds

### 2. **StreamYou service wasn't ready yet**
   - Fix: Add a loop to wait for localhost:3000 (already in fixed script above)

### 3. **X server started but kiosk script didn't run**
   - Fix: Check .bash_profile syntax

### 4. **Chromium crashed on startup**
   - Fix: Remove Chromium config and try again:
     ```bash
     rm -rf ~/.config/chromium
     rm -rf ~/.cache/chromium
     ```

### 5. **Missing fonts or libraries**
   - Fix: Install additional packages:
     ```bash
     sudo apt install -y fonts-liberation fonts-noto-core
     ```

---

## Quick Recovery Command Sequence

If you just want to try everything at once:

```bash
# 1. Ensure service is running
sudo systemctl restart streamyou
sleep 3

# 2. Clean Chromium cache
rm -rf ~/.config/chromium ~/.cache/chromium

# 3. Recreate kiosk launcher with the fixed version above
sudo nano /usr/local/bin/streamyou-kiosk
# (paste the script from Fix 2, save)
sudo chmod +x /usr/local/bin/streamyou-kiosk

# 4. Test manually
sudo pkill X
sleep 3
startx /usr/local/bin/streamyou-kiosk -- :0 -nocursor &
```

---

## After You Fix It

Once you get it working, if you want to keep it auto-starting:

1. Keep .bash_profile as is
2. Reboot: `sudo reboot`

If you want to disable auto-boot but keep the setup for manual use:

```bash
mv ~/.bash_profile ~/.bash_profile.disabled
```

Then you can manually start kiosk mode anytime with:

```bash
/usr/local/bin/streamyou-kiosk
```

---

## Need More Help?

Post the output of these commands:

```bash
sudo systemctl status streamyou
cat ~/.bash_profile
ls -la /usr/local/bin/streamyou-kiosk
cat /tmp/kiosk-debug.log  # if you ran debug version
tail -50 ~/.local/share/xorg/Xorg.0.log
```

These will help diagnose the exact issue!
