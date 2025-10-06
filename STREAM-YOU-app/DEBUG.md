# StreamYou Debugging & Troubleshooting Guide

This comprehensive guide covers all known issues, diagnostic steps, and solutions for StreamYou deployment, particularly on Raspberry Pi kiosk mode.

---

## 📋 Table of Contents

1. [Quick Diagnostic Tools](#-quick-diagnostic-tools)
2. [Common Issues & Solutions](#-common-issues--solutions)
3. [Network & Repository Issues](#-network--repository-issues)
4. [Package Installation Problems](#-package-installation-problems)
5. [Node.js Issues](#-nodejs-issues)
6. [Service Startup Problems](#-service-startup-problems)
7. [Black Screen After Auto-Boot](#-black-screen-after-auto-boot)
8. [Chromium Package Changes](#-chromium-package-changes)
9. [Performance Issues](#-performance-issues)
10. [Manual Recovery Procedures](#-manual-recovery-procedures)

---

## 🔧 Quick Diagnostic Tools

### Master Debug Script

Run this comprehensive diagnostic script to identify issues:

```bash
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

**What it checks:**
- ✅ System information (hostname, OS, kernel, temperature, GPU memory)
- ✅ Network and DNS status
- ✅ StreamYou service status and responsiveness
- ✅ Installation verification (files, dist, node_modules, dependencies)
- ✅ Node.js and npm versions
- ✅ Chromium detection and version
- ✅ X Server and window manager packages
- ✅ Auto-boot configuration
- ✅ Port availability (3000)
- ✅ Running processes (X, Chromium, matchbox)
- ✅ Recent logs (service, kiosk, X server)
- ✅ Issue summary with actionable fixes

### Quick Command Reference

```bash
# Check service status
sudo systemctl status streamyou

# View service logs
sudo journalctl -u streamyou -f

# Check if app is responding
curl http://localhost:3000

# View kiosk launcher log
cat /tmp/streamyou-kiosk.log

# Check X server errors
cat ~/.local/share/xorg/Xorg.0.log | grep -E "EE|WW"

# Check system temperature
vcgencmd measure_temp

# Check GPU memory
vcgencmd get_mem gpu

# Check WiFi status
iwconfig wlan0

# Test DNS resolution
nslookup google.com
```

---

## 🚨 Common Issues & Solutions

### Issue: Service Exit Code 1

**Error Message:**
```
ExecStart=/usr/bin/node /opt/streamyou/server.js (code=exited, status=1/FAILURE)
```

**Cause:** Application not built properly, `dist` folder missing, or missing dependencies.

**Solution:**

```bash
cd /opt/streamyou

# Install ALL dependencies (including build tools)
npm install

# Build the application
npm run build

# Verify dist folder exists
ls -la dist/

# Check for server.js
ls -la server.js

# Restart service
sudo systemctl restart streamyou

# Check status
sudo systemctl status streamyou
```

**If still failing, check logs:**

```bash
# View detailed error messages
sudo journalctl -u streamyou -n 50 --no-pager

# Or manual test to see exact error
cd /opt/streamyou
node server.js
# Press Ctrl+C to stop, fix the error shown, then restart service
```

**Common sub-causes:**

1. **Missing Express:**
   ```bash
   cd /opt/streamyou
   npm install express
   sudo systemctl restart streamyou
   ```

2. **Wrong Node.js version:**
   ```bash
   node --version  # Should be v18+
   # If too old, see Node.js Issues section below
   ```

3. **Port 3000 in use:**
   ```bash
   sudo lsof -i :3000
   # Kill the process using that port, or change port in service file
   ```

4. **Permission errors:**
   ```bash
   sudo chown -R pi:pi /opt/streamyou
   chmod -R 755 /opt/streamyou
   sudo systemctl restart streamyou
   ```

---

### Issue: RPIVID Deprecation Warning

**Warning Message:**
```
RPIVID is deprecated
```

**Appears on:** Raspberry Pi 5 and CM5 systems during boot.

**Cause:** The `rpivid-v4l2` video decode driver overlay is deprecated in newer firmware.

**Quick Fix (Automated):**

```bash
cd ~/API_STREAM_YOU
sudo ./scripts/raspberry-pi/fix-rpivid-warning.sh
sudo reboot
```

**Manual Fix:**

1. **Edit config.txt:**
   ```bash
   sudo nano /boot/firmware/config.txt
   ```
   
   Remove this line:
   ```
   dtoverlay=rpivid-v4l2
   ```
   
   Add in the `[all]` section:
   ```
   quiet
   ```

2. **Edit cmdline.txt:**
   ```bash
   sudo nano /boot/firmware/cmdline.txt
   ```
   
   Add to the end of the single line:
   ```
   firmware.dyndbg="-p" printk.devkmsg=off
   ```

3. **Reboot:**
   ```bash
   sudo reboot
   ```

**Note:** Hardware video decode still works perfectly using the `vc4-kms-v3d-pi5` driver.

---

### Issue: Black Screen After Auto-Boot

**Symptoms:**
- Raspberry Pi boots
- Screen goes black
- No StreamYou interface
- Can access via tty2 (Ctrl+Alt+F2)

**Diagnostic Steps:**

1. **Switch to tty2:** Press `Ctrl+Alt+F2`
2. **Login:** Enter username and password
3. **Run these diagnostic commands:**

```bash
# Check if StreamYou service is running
sudo systemctl status streamyou

# Check if you can access StreamYou
curl http://localhost:3000

# Check what's running on display
ps aux | grep -E "X|chromium|matchbox"

# Check X server logs for errors
cat ~/.local/share/xorg/Xorg.0.log | grep -E "EE|WW" | tail -20

# Check kiosk launcher log
cat /tmp/streamyou-kiosk.log
```

**Common Causes & Fixes:**

#### Cause 1: StreamYou Service Not Running

```bash
# Start service
sudo systemctl start streamyou

# Check for errors
sudo journalctl -u streamyou -n 50 --no-pager

# If errors about missing files:
cd /opt/streamyou
sudo npm install
sudo npm run build
sudo systemctl restart streamyou
```

#### Cause 2: Chromium Didn't Launch

The improved kiosk launcher should fix this, but if you're still having issues:

```bash
# Update to improved launcher
cd ~/API_STREAM_YOU
git pull
sudo cp scripts/raspberry-pi/streamyou-kiosk-improved.sh /usr/local/bin/streamyou-kiosk
sudo chmod +x /usr/local/bin/streamyou-kiosk

# Test it
sudo pkill X
sleep 3
startx /usr/local/bin/streamyou-kiosk -- :0 -nocursor &
```

#### Cause 3: Missing Packages

```bash
# Check for missing packages
dpkg -l | grep -E "xserver-xorg|xinit|chromium|matchbox|unclutter"

# Install if missing
sudo apt update
sudo apt install -y xserver-xorg xinit x11-xserver-utils chromium matchbox-window-manager unclutter
```

#### Cause 4: .bash_profile Issue

```bash
# Check .bash_profile
cat ~/.bash_profile
```

Should contain:
```bash
# StreamYou Kiosk Auto-Start
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  startx /usr/local/bin/streamyou-kiosk -- -nocursor vt$XDG_VTNR
fi
```

If different or missing:
```bash
nano ~/.bash_profile
# Paste the above content, save and exit
```

#### Cause 5: Chromium Timing Issues

The improved kiosk launcher waits properly, but if using an old version:

```bash
# Check kiosk script
cat /usr/local/bin/streamyou-kiosk
```

Should include:
- Wait loop for X server (up to 30 seconds)
- Wait loop for StreamYou service (up to 60 seconds)
- Verification that X is responding
- Chromium lock file cleanup

If not, update to improved version as shown above.

#### Cause 6: Chromium Crashed on Startup

```bash
# Remove Chromium config and cache
rm -rf ~/.config/chromium
rm -rf ~/.cache/chromium

# Test kiosk launcher again
sudo pkill X
sleep 3
startx /usr/local/bin/streamyou-kiosk -- :0 -nocursor &
```

**Emergency: Return to Normal Desktop**

Temporary (until next reboot):
```bash
# Kill everything on tty1
sudo pkill -9 X
sudo pkill -9 chromium

# Switch to graphical boot
sudo systemctl set-default graphical.target

# Disable auto-boot
mv ~/.bash_profile ~/.bash_profile.disabled

# Reboot
sudo reboot
```

Permanent disable:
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

### Issue: Controller Not Working

**Symptoms:**
- Remote control or game controller not responding
- Can't navigate with D-pad or joystick

**Diagnostic Steps:**

```bash
# Check if controller is detected
ls /dev/input/js*

# Test controller input
jstest /dev/input/js0

# Check Bluetooth connection (for wireless controllers)
bluetoothctl
devices
info [MAC_ADDRESS]
```

**Solutions:**

#### Bluetooth Controller Not Paired

```bash
# Enter Bluetooth control
bluetoothctl

# Scan for devices
scan on

# Wait for your controller to appear
# Put controller in pairing mode:
#   Xbox: Hold Xbox button + Pair button
#   PS4/PS5: Hold Share + PS button
#   Switch Pro: Hold Sync button

# Pair (replace with actual MAC address)
pair [MAC_ADDRESS]
trust [MAC_ADDRESS]
connect [MAC_ADDRESS]

# Exit
quit

# Test
jstest /dev/input/js0
```

#### Controller Mappings Not Installed

```bash
# Run controller setup
sudo ./scripts/raspberry-pi/setup-controllers.sh

# Select option 8 (Install All) for maximum compatibility
```

#### HDMI CEC Not Working

```bash
# Install CEC utilities
sudo apt install cec-utils

# Test CEC
echo 'scan' | cec-client -s -d 1

# Configure CEC
sudo ./scripts/raspberry-pi/setup-controllers.sh
# Select option 6 (Setup HDMI CEC)
```

---

## 🌐 Network & Repository Issues

### Problem: "Failed to fetch http://deb.debian.org"

**Symptoms:**
- `sudo apt update` fails with connection errors
- Cannot reach debian.org or raspberrypi.org repositories
- DNS resolution failures

**Solutions:**

#### Fix DNS Resolution

```bash
# Check if DNS is working
nslookup deb.debian.org

# If it fails, temporarily use Google DNS
sudo nano /etc/resolv.conf

# Add these lines at the top:
nameserver 8.8.8.8
nameserver 8.8.4.4
nameserver 1.1.1.1

# Save and test again
nslookup deb.debian.org
```

#### Check Network Connection

```bash
# Verify WiFi is connected
iwconfig wlan0

# Check if you can reach the internet
ping -c 4 8.8.8.8

# If WiFi is not connected, run:
sudo ./scripts/raspberry-pi/configure-wifi.sh
```

#### Use Alternative Repositories

```bash
# Edit sources list
sudo nano /etc/apt/sources.list

# Comment out problematic lines and add:
deb http://archive.raspberrypi.org/debian/ bookworm main
deb http://raspbian.raspberrypi.org/raspbian/ bookworm main contrib non-free

# Update
sudo apt update
```

#### Clear APT Cache

```bash
# Clean apt cache
sudo apt clean
sudo apt autoclean

# Remove corrupted lists
sudo rm -rf /var/lib/apt/lists/*

# Rebuild package lists
sudo apt update
```

---

## 📦 Package Installation Problems

### Problem: Chromium Package Not Found

**Note:** Modern Raspberry Pi OS (Bookworm, 2023+) uses `chromium` instead of `chromium-browser`.

**Check Your System:**

```bash
# Check Raspberry Pi OS version
cat /etc/os-release

# Bookworm (2023+) = use chromium
# Bullseye (2021-2022) = use chromium-browser
# Buster (2019-2021) = use chromium-browser
```

**Solution for Modern Systems (Bookworm+):**

```bash
sudo apt update
sudo apt install chromium -y
```

**Solution for Older Systems (Bullseye/Buster):**

```bash
sudo apt update
sudo apt install chromium-browser -y
```

**Alternative (works on all systems):**

```bash
sudo apt install snapd
sudo snap install chromium
```

**Auto-Detection:**

Our scripts automatically detect which command is available:
- Checks `chromium` first (modern)
- Falls back to `chromium-browser` (older)
- Also supports `google-chrome` and `chrome`

```bash
# Use our detection script
./scripts/raspberry-pi/find-chromium.sh
```

### Problem: Unmet Dependencies

**Error:** Package installation fails with "unmet dependencies" messages.

**Solution:**

```bash
# Fix broken dependencies
sudo apt --fix-broken install

# Force configure packages
sudo dpkg --configure -a

# Try installation again
sudo apt update
sudo apt install -f
```

### Problem: Packages Fail to Install

**Step-by-step manual installation:**

```bash
# Install X server components
sudo apt update
sudo apt install -y xserver-xorg xinit x11-xserver-utils

# Install window manager
sudo apt install -y matchbox-window-manager unclutter xdotool

# Install Chromium (try modern first)
sudo apt install -y chromium
# Or if that fails:
sudo apt install -y chromium-browser

# Install Node.js
sudo apt install -y nodejs npm
```

---

## 🟢 Node.js Issues

### Problem: Node.js Version Too Old (< 18)

**Check Version:**

```bash
node --version
# Should be v18.x.x or higher
```

**Solution 1: Install from NodeSource**

```bash
# Remove old Node.js
sudo apt remove nodejs npm

# Add NodeSource repository for Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo bash -

# Install Node.js 18
sudo apt install -y nodejs

# Verify version
node --version
npm --version
```

**Solution 2: Install via nvm (Node Version Manager)**

```bash
# Install nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Reload shell
source ~/.bashrc

# Install Node.js 18
nvm install 18
nvm use 18
nvm alias default 18

# Verify
node --version
```

**Solution 3: Manual Binary Installation**

```bash
# Download Node.js 18 for ARM64
cd /tmp
wget https://nodejs.org/dist/v18.17.0/node-v18.17.0-linux-arm64.tar.xz

# Extract to /usr/local
sudo tar -xJvf node-v18.17.0-linux-arm64.tar.xz -C /usr/local --strip-components=1

# Verify
node --version
npm --version
```

### Problem: npm Permission Errors

**Solution:**

```bash
# Fix npm global permissions
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'

# Add to PATH
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc
source ~/.bashrc

# Or use sudo for global installs
sudo npm install -g npm@latest
```

---

## 🔴 Service Startup Problems

### Problem: Service Won't Start

**Diagnostic Steps:**

```bash
# Check service status
sudo systemctl status streamyou

# View detailed logs
sudo journalctl -u streamyou -n 50 --no-pager

# Check if port 3000 is available
sudo lsof -i :3000

# Verify Node.js can run server
cd /opt/streamyou
node server.js
# Press Ctrl+C to stop
```

**Common Fixes:**

#### Fix File Permissions

```bash
sudo chown -R pi:pi /opt/streamyou
chmod -R 755 /opt/streamyou
sudo systemctl restart streamyou
```

#### Reinstall Dependencies

```bash
cd /opt/streamyou
npm install
sudo systemctl restart streamyou
```

#### Rebuild Application

```bash
cd /opt/streamyou
npm install
npm run build
ls -la dist/  # Verify dist folder exists
sudo systemctl restart streamyou
```

#### Check Port Conflicts

```bash
# Find what's using port 3000
sudo lsof -i :3000

# Kill the process (replace PID with actual)
sudo kill <PID>

# Or change StreamYou port
sudo nano /etc/systemd/system/streamyou.service
# Change: Environment="PORT=3001"
sudo systemctl daemon-reload
sudo systemctl restart streamyou
```

---

## ⚫ Black Screen After Auto-Boot

See [Issue: Black Screen After Auto-Boot](#issue-black-screen-after-auto-boot) in Common Issues section above.

**Quick Recovery Commands:**

```bash
# Access tty2
# Press: Ctrl+Alt+F2

# Pull latest fixes
cd ~/API_STREAM_YOU
git pull

# Update kiosk launcher
sudo cp scripts/raspberry-pi/streamyou-kiosk-improved.sh /usr/local/bin/streamyou-kiosk
sudo chmod +x /usr/local/bin/streamyou-kiosk

# Test without rebooting
sudo pkill -9 X
sudo pkill -9 chromium
sleep 3
startx /usr/local/bin/streamyou-kiosk -- :0 -nocursor &

# Switch to tty1 to see result
# Press: Ctrl+Alt+F1
```

**If still black, check logs:**

```bash
# Press: Ctrl+Alt+F2
cat /tmp/streamyou-kiosk.log
cat ~/.local/share/xorg/Xorg.0.log | tail -50
sudo journalctl -u streamyou -n 50
```

---

## 🌐 Chromium Package Changes

### Modern Raspberry Pi OS Package Name

**Important:** Package name changed from `chromium-browser` to `chromium` in Raspberry Pi OS Bookworm (2023+).

**Detection:**

```bash
# Check which is available
which chromium
which chromium-browser

# Or use our script
./scripts/raspberry-pi/find-chromium.sh
```

**Our Solution:**

All StreamYou scripts now:
1. Install `chromium` first (for new systems)
2. Auto-detect which command works
3. Fall back to `chromium-browser` if needed
4. Also support `google-chrome` and `chrome`

**Backward Compatibility:**

Works on all Raspberry Pi OS versions automatically.

---

## ⚡ Performance Issues

### Problem: Video Stuttering or Buffering

**Diagnostic Steps:**

```bash
# Check WiFi signal strength
iwconfig wlan0 | grep Signal

# Check CPU temperature
vcgencmd measure_temp
# Should be below 80°C

# Check GPU memory
vcgencmd get_mem gpu
# Should show 512M for CM5

# Test network speed
speedtest-cli  # Install: sudo apt install speedtest-cli
```

**Solutions:**

#### Optimize WiFi

```bash
# Disable WiFi power management
sudo iwconfig wlan0 power off

# Make permanent
echo "iwconfig wlan0 power off" | sudo tee -a /etc/rc.local
```

#### Adjust Quality Settings

In StreamYou Settings:
- Change preferred quality to 1080p or Auto
- Disable 4K if WiFi signal is weak

#### Verify GPU Memory

```bash
# Check current GPU memory
vcgencmd get_mem gpu

# If not 512M, edit config
sudo nano /boot/firmware/config.txt
# Set: gpu_mem=512
sudo reboot
```

#### Check Hardware Acceleration

```bash
# Verify video decode overlay
vcgencmd get_config dtoverlay | grep vc4

# Should show: vc4-kms-v3d-pi5
```

### Problem: High CPU Temperature

**Check Temperature:**

```bash
vcgencmd measure_temp
```

**Solutions:**

- Ensure proper ventilation
- Add heatsink or fan to Raspberry Pi
- Lower CPU frequency if needed:
  ```bash
  sudo nano /boot/firmware/config.txt
  # Change: arm_freq=2000  (from 2400)
  sudo reboot
  ```

---

## 🔧 Manual Recovery Procedures

### Complete Reinstallation

If all else fails, run the master installation script again:

```bash
cd ~/API_STREAM_YOU

# Pull latest code
git pull

# Run installation
sudo ./scripts/raspberry-pi/streamyou-install.sh

# Reboot
sudo reboot
```

### Manual Service Creation

If service file is corrupted:

```bash
# Create service file
sudo nano /etc/systemd/system/streamyou.service
```

Paste:
```ini
[Unit]
Description=StreamYou Kiosk Mode
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=pi
WorkingDirectory=/opt/streamyou
Environment="NODE_ENV=production"
Environment="PORT=3000"
ExecStart=/usr/bin/node /opt/streamyou/server.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable:
```bash
sudo systemctl daemon-reload
sudo systemctl enable streamyou
sudo systemctl start streamyou
```

### Manual Kiosk Launcher Creation

```bash
sudo nano /usr/local/bin/streamyou-kiosk
```

Paste the improved launcher script from `scripts/raspberry-pi/streamyou-kiosk-improved.sh`, then:

```bash
sudo chmod +x /usr/local/bin/streamyou-kiosk
```

### Manual Auto-Login Configuration

```bash
# Create directory
sudo mkdir -p /etc/systemd/system/getty@tty1.service.d

# Create config file
sudo nano /etc/systemd/system/getty@tty1.service.d/autologin.conf
```

Paste:
```ini
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin pi --noclear %I $TERM
```

### Manual X Auto-Start Configuration

```bash
nano ~/.bash_profile
```

Paste:
```bash
# StreamYou Kiosk Auto-Start
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  startx /usr/local/bin/streamyou-kiosk -- -nocursor vt$XDG_VTNR
fi
```

---

## 📝 Log Locations

**Service Logs:**
```bash
sudo journalctl -u streamyou -f
```

**Kiosk Launcher Log:**
```
/tmp/streamyou-kiosk.log
```

**Chromium Log:**
```
/tmp/chromium.log
```

**X Server Log:**
```
~/.local/share/xorg/Xorg.0.log
```

**System Log:**
```bash
dmesg
```

---

## 🆘 Getting Additional Help

### Collect Diagnostic Information

```bash
# Run master debug script
sudo ./scripts/raspberry-pi/streamyou-debug.sh > ~/debug-report.txt

# View report
cat ~/debug-report.txt
```

### Useful Diagnostic Commands

```bash
# System info
uname -a
cat /etc/os-release
vcgencmd measure_temp
vcgencmd get_mem gpu

# Network
ping -c 4 8.8.8.8
iwconfig wlan0
ip addr show

# DNS
nslookup google.com
cat /etc/resolv.conf

# Packages
dpkg -l | grep chromium
dpkg -l | grep nodejs
apt-cache policy chromium

# Node.js
node --version
npm --version
which node

# Service
sudo systemctl status streamyou
sudo lsof -i :3000

# Display
echo $DISPLAY
ps aux | grep X

# Chromium
which chromium
which chromium-browser
```

### Report Issues

When reporting issues, include:
1. Output from `streamyou-debug.sh`
2. Raspberry Pi model and RAM
3. OS version: `cat /etc/os-release`
4. Error messages from logs
5. Steps to reproduce the issue

GitHub Issues: [https://github.com/ketchumj13/API_STREAM_YOU/issues](https://github.com/ketchumj13/API_STREAM_YOU/issues)

---

## ✅ Prevention Tips

1. **Always run from project directory:**
   ```bash
   cd /home/pi/API_STREAM_YOU
   sudo ./scripts/raspberry-pi/streamyou-install.sh
   ```

2. **Ensure stable network before installation:**
   ```bash
   ping -c 10 8.8.8.8
   ```

3. **Update system first:**
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

4. **Check disk space:**
   ```bash
   df -h
   # Need at least 2GB free
   ```

5. **Use fresh Raspbian install for best results**

6. **Keep backup of working configuration:**
   ```bash
   cp -r ~/.config/streamyou ~/streamyou-backup
   ```

---

**For installation instructions, see [README.md](README.md)**

**For component documentation, see BUTTON_SYSTEM_DOCS.md and HEADER_SYSTEM_DOCS.md**
