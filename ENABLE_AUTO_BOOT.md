# How to Enable Auto-Boot into StreamYou Kiosk Mode

## Your Current Situation

✅ **Working:**
- StreamYou server is running on `http://localhost:3000`
- You can access it manually in a browser
- Chromium is installed

❌ **Not Working:**
- System boots into normal Raspbian desktop
- StreamYou doesn't auto-start in kiosk mode

---

## Quick Fix (Automated)

### Step 1: Check What's Missing

```bash
cd ~/API_STREAM_YOU
chmod +x scripts/raspberry-pi/check-autoboot.sh
./scripts/raspberry-pi/check-autoboot.sh
```

This will show you what's configured and what's missing.

### Step 2: Run Auto-Boot Setup

```bash
chmod +x scripts/raspberry-pi/setup-autoboot.sh
sudo ./scripts/raspberry-pi/setup-autoboot.sh
```

This script will:
1. Enable StreamYou service to start on boot
2. Configure auto-login (so you don't see login prompt)
3. Create the kiosk launcher script
4. Configure X session to auto-start
5. Offer to switch from desktop to console boot

### Step 3: Reboot

```bash
sudo reboot
```

Your Pi should now boot directly into StreamYou kiosk mode!

---

## Manual Fix (Step-by-Step)

If you prefer to do it manually or want to understand what's happening:

### 1. Enable StreamYou Service

```bash
sudo systemctl enable streamyou
sudo systemctl start streamyou
```

Verify it's running:
```bash
sudo systemctl status streamyou
```

### 2. Configure Auto-Login

```bash
sudo mkdir -p /etc/systemd/system/getty@tty1.service.d
sudo nano /etc/systemd/system/getty@tty1.service.d/autologin.conf
```

Add this content (replace `pi` with your username if different):
```ini
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin pi --noclear %I $TERM
```

Save and exit (Ctrl+X, Y, Enter).

### 3. Create Kiosk Launcher Script

```bash
sudo nano /usr/local/bin/streamyou-kiosk
```

Paste this content:
```bash
#!/bin/bash
# StreamYou Kiosk Mode Launcher

# Wait for StreamYou service to be ready
sleep 3

# Check if service is running
if ! systemctl is-active --quiet streamyou; then
    echo "Warning: StreamYou service not running, starting it..."
    sudo systemctl start streamyou
    sleep 5
fi

# Set display
export DISPLAY=:0

# Disable screen blanking
xset s off
xset -dpms
xset s noblank

# Hide cursor
unclutter -idle 0.1 -root &

# Kill any existing Chromium instances
killall chromium-browser 2>/dev/null

# Wait a moment
sleep 2

# Start Chromium in kiosk mode
chromium-browser \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --no-first-run \
  --fast \
  --fast-start \
  --disable-features=TranslateUI \
  --disable-session-crashed-bubble \
  --disable-component-update \
  --check-for-update-interval=31536000 \
  --disable-translate \
  --password-store=basic \
  --start-maximized \
  --incognito \
  http://localhost:3000 &

# Start window manager
matchbox-window-manager -use_titlebar no &

# Keep script running
wait
```

Save and make it executable:
```bash
sudo chmod +x /usr/local/bin/streamyou-kiosk
```

### 4. Configure X Session Auto-Start

```bash
nano ~/.bash_profile
```

Add this content:
```bash
# StreamYou Kiosk Auto-Start
# Only start X if we're on tty1 (console login) and X is not already running
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  # Start X server
  startx /usr/local/bin/streamyou-kiosk -- -nocursor vt$XDG_VTNR
fi
```

Save and exit.

### 5. Disable Desktop Auto-Start (Optional but Recommended)

If your Pi is set to boot to desktop by default:

```bash
sudo raspi-config
```

Navigate to:
- **Boot Options** → **Desktop / CLI** → **Console Autologin**

Or use command line:
```bash
sudo systemctl set-default multi-user.target
```

### 6. Reboot

```bash
sudo reboot
```

---

## Testing Without Rebooting

Want to test if it works before rebooting?

### Test the kiosk launcher:

```bash
# Make sure you're in console (not desktop)
# Press Ctrl+Alt+F2 to switch to tty2 if needed
# Then run:
/usr/local/bin/streamyou-kiosk
```

This should launch Chromium in kiosk mode.

---

## Troubleshooting

### If it still boots to desktop:

**Check if desktop boot is enabled:**
```bash
systemctl get-default
```

If it shows `graphical.target`, change it:
```bash
sudo systemctl set-default multi-user.target
sudo reboot
```

### If you see a login prompt:

Check auto-login configuration:
```bash
cat /etc/systemd/system/getty@tty1.service.d/autologin.conf
```

Should contain `--autologin pi` (or your username).

### If X doesn't start:

Check .bash_profile:
```bash
cat ~/.bash_profile
```

Should contain the X auto-start code.

Test manually:
```bash
startx /usr/local/bin/streamyou-kiosk
```

### If Chromium doesn't launch:

Check if StreamYou service is running:
```bash
systemctl status streamyou
curl http://localhost:3000
```

Check for errors in kiosk script:
```bash
bash -x /usr/local/bin/streamyou-kiosk
```

### If you need to access the desktop temporarily:

**Method 1: Switch to another TTY**
- Press `Ctrl+Alt+F2` to switch to tty2
- Login
- Start desktop: `DISPLAY=:0 startlxde-pi &`

**Method 2: Edit .bash_profile**
- Press `Ctrl+Alt+F2`
- Login
- Run: `mv ~/.bash_profile ~/.bash_profile.disabled`
- Reboot
- Desktop will load normally
- To re-enable: `mv ~/.bash_profile.disabled ~/.bash_profile`

---

## What Each Component Does

### StreamYou Service (systemd)
- Runs Node.js server on localhost:3000
- Starts automatically on boot
- Restarts if it crashes

### Auto-Login (getty)
- Logs you in automatically as `pi` user
- No login prompt shown
- Happens on tty1 (main console)

### .bash_profile
- Runs when you login via console
- Checks if you're on tty1 and not already in X
- Starts X server with kiosk launcher

### Kiosk Launcher Script
- Waits for StreamYou service
- Configures display settings
- Hides cursor
- Launches Chromium in kiosk mode
- Starts matchbox window manager

### Boot Flow
```
1. Pi boots
   ↓
2. Auto-login as pi on tty1
   ↓
3. .bash_profile runs
   ↓
4. Checks: on tty1 + X not running?
   ↓
5. YES: startx with kiosk launcher
   ↓
6. X server starts
   ↓
7. streamyou-kiosk script runs
   ↓
8. Chromium opens in kiosk mode
   ↓
9. StreamYou loads from localhost:3000
```

---

## Advanced: Keyboard Shortcuts

Once in kiosk mode:

- **Ctrl+Alt+F2** - Switch to tty2 (console)
- **Ctrl+Alt+F1** - Return to tty1 (kiosk)
- **Alt+F4** - Close Chromium (won't work in kiosk mode)
- **Ctrl+Alt+Backspace** - Kill X server (if enabled)

To exit kiosk mode, switch to tty2 and kill the process:
```bash
killall chromium-browser
killall X
```

---

## Quick Command Reference

```bash
# Check auto-boot status
./scripts/raspberry-pi/check-autoboot.sh

# Setup auto-boot
sudo ./scripts/raspberry-pi/setup-autoboot.sh

# Check StreamYou service
sudo systemctl status streamyou

# Start/stop/restart service
sudo systemctl start streamyou
sudo systemctl stop streamyou
sudo systemctl restart streamyou

# Enable/disable service
sudo systemctl enable streamyou
sudo systemctl disable streamyou

# View service logs
sudo journalctl -u streamyou -f

# Test kiosk launcher
/usr/local/bin/streamyou-kiosk

# Check boot target
systemctl get-default

# Change boot target
sudo systemctl set-default multi-user.target  # Console
sudo systemctl set-default graphical.target   # Desktop
```

---

## Need Help?

If you're still having issues after following this guide:

1. Run diagnostics:
   ```bash
   ./scripts/raspberry-pi/check-autoboot.sh > autoboot-debug.log
   cat autoboot-debug.log
   ```

2. Check service logs:
   ```bash
   sudo journalctl -u streamyou -n 100 > service-debug.log
   cat service-debug.log
   ```

3. Check X server logs:
   ```bash
   cat ~/.local/share/xorg/Xorg.0.log
   ```

Share these logs for troubleshooting!
