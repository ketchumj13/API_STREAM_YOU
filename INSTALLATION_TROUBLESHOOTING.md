# StreamYou Installation Troubleshooting Guide

This guide helps resolve common issues during the Raspberry Pi installation process.

## Table of Contents

1. [Network and Repository Issues](#network-and-repository-issues)
2. [Package Installation Failures](#package-installation-failures)
3. [Node.js Installation Problems](#nodejs-installation-problems)
4. [Permission Errors](#permission-errors)
5. [Service Startup Issues](#service-startup-issues)
6. [Service Fails with Exit Code 1](#service-fails-with-exit-code-1)

---

## Network and Repository Issues

### Problem: "Failed to fetch http://deb.debian.org"

**Symptoms:**
- `sudo apt update` fails with connection errors
- Cannot reach debian.org or raspberrypi.org repositories
- DNS resolution failures

**Solutions:**

#### 1. Fix DNS Resolution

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

#### 2. Check Network Connection

```bash
# Verify WiFi is connected
iwconfig wlan0

# Check if you can reach the internet
ping -c 4 8.8.8.8

# If WiFi is not connected, run:
sudo ./scripts/raspberry-pi/configure-wifi.sh
```

#### 3. Use Alternative Repositories

If Debian repos are down, use Raspberry Pi repos:

```bash
# Edit sources list
sudo nano /etc/apt/sources.list

# Comment out problematic lines and add:
deb http://archive.raspberrypi.org/debian/ bookworm main
deb http://raspbian.raspberrypi.org/raspbian/ bookworm main contrib non-free

# Update
sudo apt update
```

#### 4. Clear APT Cache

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

## Package Installation Failures

### Problem: "Unable to locate package chromium" or "chromium-browser"

**Note:** Newer Raspberry Pi OS versions use `chromium` instead of `chromium-browser`.

**Solution:**

```bash
# Modern Raspberry Pi OS (Bookworm and later)
sudo apt install chromium -y

# Older systems may still use
sudo apt install chromium-browser -y

# Or install from snap
sudo apt install snapd
sudo snap install chromium
```

### Problem: Packages fail to install

**Step-by-step manual installation:**

```bash
# Install X server components
sudo apt update
sudo apt install -y xserver-xorg xinit x11-xserver-utils

# Install window manager
sudo apt install -y matchbox-window-manager unclutter xdotool

# Install Chromium
sudo apt install -y chromium-browser
# Or if that fails:
sudo apt install -y chromium

# Install Node.js
sudo apt install -y nodejs npm
```

### Problem: "Unmet dependencies" errors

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

---

## Node.js Installation Problems

### Problem: Node.js version too old (< 18)

**Solution 1: Install from NodeSource**

```bash
# Remove old Node.js
sudo apt remove nodejs npm

# Add NodeSource repository
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo bash -

# Install Node.js 18
sudo apt install -y nodejs

# Verify version
node --version  # Should show v18.x.x or higher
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

**Solution 3: Manual binary installation**

```bash
# Download Node.js 18 for ARM64
cd /tmp
wget https://nodejs.org/dist/v18.17.0/node-v18.17.0-linux-arm64.tar.xz

# Extract
sudo tar -xJvf node-v18.17.0-linux-arm64.tar.xz -C /usr/local --strip-components=1

# Verify
node --version
npm --version
```

---

## Permission Errors

### Problem: "Permission denied" during installation

**Solution:**

```bash
# Make sure you're running with sudo
sudo ./scripts/raspberry-pi/install-kiosk.sh

# If still having issues, check ownership
sudo chown -R pi:pi /home/pi/API_STREAM_YOU
chmod +x scripts/raspberry-pi/*.sh
```

### Problem: npm permission errors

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

## Service Startup Issues

### Problem: StreamYou service won't start

**Diagnostic steps:**

```bash
# Check service status
sudo systemctl status streamyou

# View detailed logs
sudo journalctl -u streamyou -n 50 --no-pager

# Check if port 3000 is available
sudo lsof -i :3000

# Verify Node.js can run
cd /opt/streamyou
node server.js
```

**Common fixes:**

```bash
# Fix file permissions
sudo chown -R pi:pi /opt/streamyou

# Reinstall dependencies
cd /opt/streamyou
npm install

# Rebuild application
npm run build

# Restart service
sudo systemctl restart streamyou
```

---

## Service Fails with Exit Code 1

### Problem: `ExecStart=/usr/bin/node /opt/streamyou/server.js (code=exited, status=1/FAILURE)`

This error means the Node.js server is crashing on startup. Common causes:

#### Cause 1: Missing `dist` folder (Application not built)

**Symptoms:**
```
Error: Cannot find module '/opt/streamyou/dist/index.html'
ENOENT: no such file or directory
```

**Solution:**
```bash
cd /opt/streamyou

# Install dependencies (including dev dependencies for build)
npm install

# Build the application
npm run build

# Verify dist folder was created
ls -la dist/

# Restart service
sudo systemctl restart streamyou
sudo systemctl status streamyou
```

#### Cause 2: Missing dependencies

**Symptoms:**
```
Error: Cannot find module 'express'
Module not found
```

**Solution:**
```bash
cd /opt/streamyou

# Reinstall all dependencies
rm -rf node_modules package-lock.json
npm install

# Verify Express is installed
ls node_modules/ | grep express

# Restart service
sudo systemctl restart streamyou
```

#### Cause 3: Wrong Node.js version

**Symptoms:**
```
SyntaxError: Cannot use import statement outside a module
Unexpected token 'import'
```

**Solution:**
```bash
# Check Node.js version
node --version  # Should be v18+ for ES modules

# If version is too old, upgrade:
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo bash -
sudo apt install -y nodejs

# Verify new version
node --version

# Restart service
sudo systemctl restart streamyou
```

#### Cause 4: Port already in use

**Symptoms:**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution:**
```bash
# Find what's using port 3000
sudo lsof -i :3000

# Kill the process (replace PID with actual process ID)
sudo kill <PID>

# Or change the port in the service file
sudo nano /etc/systemd/system/streamyou.service
# Change: Environment="PORT=3001"

sudo systemctl daemon-reload
sudo systemctl restart streamyou
```

#### Cause 5: Permission errors

**Symptoms:**
```
EACCES: permission denied
Cannot write to /opt/streamyou
```

**Solution:**
```bash
# Fix ownership
sudo chown -R pi:pi /opt/streamyou

# Fix permissions
chmod -R 755 /opt/streamyou

# Restart service
sudo systemctl restart streamyou
```

### Use the Debug Script

Run the automated debug tool:

```bash
sudo ./scripts/raspberry-pi/debug-service.sh
```

This will check:
- Service status and logs
- Installation directory and files
- Node.js version
- Port availability
- File permissions
- And attempt a manual server start to show detailed errors

---

## Step-by-Step Manual Installation

If the automated script fails completely, follow these manual steps:

### 1. Update System

```bash
# Update package lists
sudo apt update

# Upgrade packages (optional but recommended)
sudo apt upgrade -y
```

### 2. Install Dependencies

```bash
# Install X server
sudo apt install -y xserver-xorg xinit x11-xserver-utils

# Install window manager
sudo apt install -y matchbox-window-manager

# Install utilities
sudo apt install -y unclutter xdotool

# Install Chromium
sudo apt install -y chromium-browser

# Install Node.js
sudo apt install -y nodejs npm
```

### 3. Install Node.js 18+ (if needed)

```bash
# Check version
node --version

# If < 18, install from NodeSource
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo bash -
sudo apt install -y nodejs
```

### 4. Setup StreamYou Application

```bash
# Create installation directory
sudo mkdir -p /opt/streamyou

# Copy files
sudo cp -r /home/pi/API_STREAM_YOU/* /opt/streamyou/

# Set permissions
sudo chown -R pi:pi /opt/streamyou

# Install dependencies
cd /opt/streamyou
npm install

# Build application
npm run build
```

### 5. Create Systemd Service

```bash
# Create service file
sudo nano /etc/systemd/system/streamyou.service
```

Paste this content:

```ini
[Unit]
Description=StreamYou Kiosk Mode
After=network.target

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

Enable the service:

```bash
sudo systemctl daemon-reload
sudo systemctl enable streamyou
sudo systemctl start streamyou
```

### 6. Create Kiosk Launcher

```bash
# Create launcher script
sudo nano /usr/local/bin/streamyou-kiosk
```

Paste this content:

```bash
#!/bin/bash

# Wait for service to start
sleep 5

# Start X server with kiosk
startx -- -nocursor &

# Wait for X to start
sleep 3

# Set display
export DISPLAY=:0

# Disable screen blanking
xset s off
xset -dpms
xset s noblank

# Hide cursor
unclutter -idle 0.1 &

# Start Chromium in kiosk mode
chromium-browser \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --no-first-run \
  --fast \
  --fast-start \
  --disable-features=TranslateUI \
  --disk-cache-dir=/dev/null \
  --password-store=basic \
  http://localhost:3000/splash.html &

# Start window manager
matchbox-window-manager -use_titlebar no &
```

Make it executable:

```bash
sudo chmod +x /usr/local/bin/streamyou-kiosk
```

### 7. Configure Auto-login

```bash
# Edit auto-login service
sudo nano /etc/systemd/system/getty@tty1.service.d/autologin.conf
```

Create directory if needed:

```bash
sudo mkdir -p /etc/systemd/system/getty@tty1.service.d
```

Add this content:

```ini
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin pi --noclear %I $TERM
```

### 8. Configure Auto-start X

```bash
# Edit bash profile
nano ~/.bash_profile
```

Add at the end:

```bash
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  /usr/local/bin/streamyou-kiosk
fi
```

### 9. Reboot

```bash
sudo reboot
```

---

## Quick Diagnostic Commands

```bash
# Network
ping -c 4 8.8.8.8
iwconfig wlan0
ip addr show wlan0

# DNS
nslookup deb.debian.org
cat /etc/resolv.conf

# Packages
sudo apt update
sudo apt list --installed | grep chromium
sudo apt list --installed | grep nodejs

# Node.js
node --version
npm --version
which node

# Service
sudo systemctl status streamyou
sudo journalctl -u streamyou -f

# Chromium
which chromium-browser
chromium-browser --version

# Display
echo $DISPLAY
ps aux | grep X
```

---

## Getting Help

If you're still having issues:

1. **Check logs:**
   ```bash
   sudo journalctl -u streamyou -n 100 --no-pager > ~/streamyou-install.log
   cat ~/streamyou-install.log
   ```

2. **Run connectivity test:**
   ```bash
   ./scripts/raspberry-pi/configure-wifi.sh
   # Select option 4 (Show WiFi status)
   ```

3. **Verify hardware:**
   ```bash
   vcgencmd measure_temp
   vcgencmd get_mem gpu
   ```

4. **Create issue on GitHub:**
   - Include error messages
   - Include output from diagnostic commands
   - Specify your Raspberry Pi model
   - Note your OS version: `cat /etc/os-release`

---

## Prevention Tips

1. **Always run from the project directory:**
   ```bash
   cd /home/pi/API_STREAM_YOU
   sudo ./scripts/raspberry-pi/install-kiosk.sh
   ```

2. **Ensure stable network before installation:**
   ```bash
   # Test connectivity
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

5. **Use fresh Raspbian install if possible**
