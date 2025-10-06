# Raspberry Pi Kiosk Scripts

This directory contains installation and configuration scripts for deploying StreamYou in kiosk mode on Raspberry Pi (tested on CM5 with 16GB RAM).

## 📋 Consolidated Scripts (Use These!)

### Master Installation Script

- **`streamyou-install.sh`** - **⭐ Comprehensive all-in-one installation script**
  - Checks and fixes DNS resolution and network connectivity
  - Updates system packages with retry logic
  - Installs X server, Chromium, Node.js, and all dependencies
  - Verifies Node.js 18+ and upgrades if needed
  - Builds and installs StreamYou application
  - Configures systemd service for auto-start
  - Creates kiosk launcher with Chromium auto-detection
  - Sets up auto-boot (auto-login + X auto-start)
  - Optionally installs controller support and WiFi tools
  - **Usage:** `sudo ./streamyou-install.sh`
  - **Installation time:** ~10-15 minutes

### Master Debug Script

- **`streamyou-debug.sh`** - **⭐ Comprehensive diagnostic and troubleshooting tool**
  - System information (hostname, OS, kernel, temperature, GPU memory)
  - Network and DNS status validation
  - StreamYou service status and responsiveness check
  - Installation verification (all files, dist, node_modules, dependencies)
  - Node.js and npm version checks
  - Chromium detection and version
  - X Server and window manager package validation
  - Auto-boot configuration check
  - Port availability and process monitoring
  - Log aggregation (service, kiosk, X server)
  - Issue summary with actionable fix commands
  - **Usage:** `sudo ./streamyou-debug.sh`
  - **No installation required** - Just run for diagnostics

### Improved Kiosk Launcher

- **`streamyou-kiosk-improved.sh`** - **Enhanced kiosk launcher with better reliability**
  - Auto-detects Chromium command (chromium, chromium-browser, google-chrome, chrome)
  - Waits up to 30 seconds for X server with active checking
  - Waits up to 60 seconds for StreamYou service with curl retry
  - Comprehensive logging to /tmp/streamyou-kiosk.log
  - Auto-recovery: monitors and restarts Chromium if it crashes
  - **Usage:** Automatically installed by streamyou-install.sh
  - **Manual installation:** `sudo cp streamyou-kiosk-improved.sh /usr/local/bin/streamyou-kiosk && sudo chmod +x /usr/local/bin/streamyou-kiosk`

## 📋 Individual Helper Scripts (Optional)

These scripts are still available for specific tasks but are also included in the master installation script:

- **`configure-wifi.sh`** - Interactive WiFi configuration helper
  - Scans available networks
  - Supports WPA/WPA2 networks
  - Allows static IP configuration
  - **Usage:** `sudo ./configure-wifi.sh`

- **`setup-controllers.sh`** - Input device configuration
  - Installs Bluetooth controller support
  - Configures USB controllers
  - Sets up IR remote and HDMI CEC
  - Installs AntiMicroX for key mapping
  - **Usage:** `sudo ./setup-controllers.sh`

- **`retropie-integration.sh`** - RetroPie menu integration
  - Adds "Return to StreamYou" menu entry
  - Creates launcher script
  - **Usage:** `sudo ./retropie-integration.sh`

- **`desktop-integration.sh`** - Desktop environment launcher
  - Creates StreamYou desktop shortcut
  - Adds application menu entry
  - **Usage:** `sudo ./desktop-integration.sh`

- **`find-chromium.sh`** - Chromium package detection
  - Detects available Chromium command (chromium, chromium-browser, chrome)
  - Shows version information
  - **Usage:** `./find-chromium.sh`

## 📋 Legacy Scripts (Consolidated into streamyou-install.sh)

These scripts are still available for specific use cases, but **streamyou-install.sh** now includes all their functionality:

- **`install-kiosk.sh`** - Original installation script (use streamyou-install.sh instead)
- **`setup-autoboot.sh`** - Auto-boot configuration (included in streamyou-install.sh)
- **`check-autoboot.sh`** - Auto-boot diagnostics (use streamyou-debug.sh instead)
- **`debug-service.sh`** - Service debugging (use streamyou-debug.sh instead)
- **`validate-scripts.sh`** - Script validator (still useful for development)
- **`fix-rpivid-warning.sh`** - RPIVID warning fix (manual, not typically needed)
- **`create-boot-config.sh`** - Boot config generator (manual, not typically needed)

### Configuration Files

- **`config-cm5-optimized.txt`** - Hardware-specific config.txt for CM5
  - 512MB GPU memory allocation
  - 2.4GHz CPU frequency
  - 750MHz GPU frequency
  - 4K/HDR support
  - Hardware video decode (H.264/H.265)
  - Fixed: RPIVID deprecation warning removed

## 🐧 Linux Compatibility

All scripts are designed for **Linux (Raspberry Pi OS/Debian)** and include:

- ✅ Proper `#!/bin/bash` shebang
- ✅ Unix (LF) line endings
- ✅ Executable permissions (`chmod +x`)
- ✅ Linux-specific commands (apt, systemctl, nmcli, etc.)
- ✅ Raspberry Pi hardware detection
- ✅ Error handling and retry logic

### Prerequisites

- Raspberry Pi (tested on CM5, compatible with Pi 4, Pi 5)
- Raspberry Pi OS (Bookworm or later recommended)
- Internet connection (WiFi or Ethernet)
- Minimum 2GB free disk space
- Root/sudo access

## 🚀 Quick Start (Recommended)

### 1. Clone Repository on Raspberry Pi

```bash
cd ~
git clone https://github.com/ketchumj13/API_STREAM_YOU.git
cd API_STREAM_YOU
```

### 2. Run One-Command Installation

```bash
sudo ./scripts/raspberry-pi/streamyou-install.sh
```

**That's it!** The master installation script will:
1. ✅ Check and configure DNS/network settings
2. ✅ Update system packages with retry logic
3. ✅ Install X server, Chromium, matchbox window manager
4. ✅ Install/upgrade Node.js to version 18+
5. ✅ Build and install StreamYou application
6. ✅ Create systemd service for auto-start
7. ✅ Configure kiosk launcher with Chromium auto-detection
8. ✅ Setup auto-boot (auto-login + X auto-start)
9. ✅ Optionally install controller support and WiFi tools

### 3. Reboot

```bash
sudo reboot
```

Your Raspberry Pi will now boot directly into StreamYou kiosk mode!

## 🔍 Troubleshooting

If you encounter any issues:

```bash
# Run the master debug script
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

This will diagnose all issues and provide actionable fix commands.

For comprehensive troubleshooting, see **[DEBUG.md](../../DEBUG.md)** in the project root.

## 🔧 Advanced Installation (Step-by-Step)

For manual control over the installation process, you can run individual scripts:

### Step 1: Configure WiFi (if needed)

```bash
sudo ./scripts/raspberry-pi/configure-wifi.sh
```

### Step 2: Run Master Installation

```bash
sudo ./scripts/raspberry-pi/streamyou-install.sh
```

The installer will prompt you for:
- Whether to continue
- Whether to switch boot target
- Whether to install optional components (controllers, WiFi tools)
- Whether to reboot

### Step 3: Optional Integrations

```bash
# For RetroPie integration
sudo ./scripts/raspberry-pi/retropie-integration.sh

# For Desktop shortcuts
sudo ./scripts/raspberry-pi/desktop-integration.sh
```

### Step 4: Reboot

```bash
sudo reboot
```

## 📝 What Gets Installed

### streamyou-install.sh

**Packages installed:**
- xserver-xorg, xinit, x11-xserver-utils
- matchbox-window-manager
- chromium (or chromium-browser on older systems)
- unclutter, xdotool
- nodejs, npm (v18+)

**Files created:**
- `/opt/streamyou/` - Application directory
- `/etc/systemd/system/streamyou.service` - Auto-start service
- `/usr/local/bin/streamyou-kiosk` - Kiosk launcher (improved version)
- `~/.bash_profile` - Auto-start on login configuration
- `/etc/systemd/system/getty@tty1.service.d/autologin.conf` - Auto-login config

### streamyou-debug.sh

**Diagnostic checks:**
- System info (hostname, OS version, kernel, temp, GPU memory)
- Network connectivity and DNS resolution
- StreamYou service status and port 3000 responsiveness
- Installation verification (dist/, server.js, node_modules/, express)
- Node.js/npm versions (18+ required)
- Chromium detection (chromium, chromium-browser, chrome)
- X Server packages (xserver-xorg, xinit, matchbox, unclutter)
- Auto-boot configuration (auto-login, .bash_profile, kiosk launcher)
- Port availability check (lsof -i :3000)
- Running processes (X, Chromium, matchbox)
- Recent logs (service, kiosk, X server errors)
- Issue summary with fix commands

### configure-wifi.sh

**Features:**
- Network scanning with SSID display
- WPA/WPA2 password input
- Static IP configuration
- Support for both nmcli and wpa_supplicant
- Connection testing
- Network status display

**Configuration files:**
- `/etc/NetworkManager/system-connections/` (nmcli)
- `/etc/wpa_supplicant/wpa_supplicant.conf` (wpa_supplicant)
- `/etc/dhcpcd.conf` (static IP)

### setup-controllers.sh

**Supported devices:**
- Bluetooth controllers (Xbox, PlayStation, generic)
- USB controllers
- IR remotes (via LIRC)
- HDMI CEC devices

**What it installs:**
- Bluetooth packages (bluez, bluez-tools)
- Input utilities (joystick, jstest-gtk)
- AntiMicroX (controller-to-keyboard mapping)
- LIRC (IR remote support)
- CEC utilities (HDMI CEC control)

**Features:**
- Auto-discovery and pairing
- Controller testing
- Key mapping configuration
- Auto-start with X session

## 🛠️ Common Issues

For comprehensive troubleshooting, see **[DEBUG.md](../../DEBUG.md)**.

### Quick Fixes

**Service won't start:**
```bash
sudo systemctl status streamyou
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

**Black screen after boot:**
```bash
# Press Ctrl+Alt+F2 to access tty2
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

**Network issues:**
```bash
ping -c 4 8.8.8.8
sudo ./scripts/raspberry-pi/configure-wifi.sh
```

**Controller not working:**
```bash
jstest /dev/input/js0
sudo ./scripts/raspberry-pi/setup-controllers.sh
```

**Chromium not found:**
```bash
./scripts/raspberry-pi/find-chromium.sh
# Modern systems use 'chromium', older use 'chromium-browser'
```

## 📂 Generated Files

After installation, these files will be created:

```
/opt/streamyou/                          # Application installation
/etc/systemd/system/streamyou.service   # Systemd service
/usr/local/bin/streamyou-kiosk          # Kiosk launcher
/boot/firmware/config.txt               # Boot configuration (if boot script run)
/boot/firmware/cmdline.txt              # Boot parameters (if boot script run)
~/.bash_profile                         # Auto-start configuration
/usr/share/applications/streamyou.desktop  # Desktop shortcut (if desktop script run)
~/RetroPie/retropiemenu/streamyou.sh    # RetroPie launcher (if RetroPie script run)
```

## 🔍 Validation

### Check if services are running

```bash
# Check StreamYou service
sudo systemctl status streamyou

# Check if Chromium is running
ps aux | grep chromium

# Check X server
ps aux | grep X
```

### View logs

```bash
# Service logs
sudo journalctl -u streamyou -f

# System logs
sudo journalctl -f
```

### Test connectivity

```bash
# Test local server
curl http://localhost:3000

# Test from another device on network
curl http://<pi-ip-address>:3000
```

## 🔄 Updating

To update the application:

```bash
cd /opt/streamyou
sudo git pull
sudo npm install
sudo npm run build
sudo systemctl restart streamyou
```

## 🗑️ Uninstalling

To remove the kiosk setup:

```bash
# Stop and disable service
sudo systemctl stop streamyou
sudo systemctl disable streamyou

# Remove service file
sudo rm /etc/systemd/system/streamyou.service

# Remove application
sudo rm -rf /opt/streamyou

# Remove launcher
sudo rm /usr/local/bin/streamyou-kiosk

# Remove auto-login (edit file manually)
sudo nano /etc/systemd/system/getty@tty1.service.d/autologin.conf

# Reload systemd
sudo systemctl daemon-reload
```

## 📖 Documentation

- **[README.md](../../README.md)** - Main project documentation and installation guide
- **[DEBUG.md](../../DEBUG.md)** - Comprehensive troubleshooting guide
- **[BUTTON_SYSTEM_DOCS.md](../../BUTTON_SYSTEM_DOCS.md)** - Button component documentation
- **[HEADER_SYSTEM_DOCS.md](../../HEADER_SYSTEM_DOCS.md)** - Header component documentation

## 🤝 Support

If you encounter issues:

1. **Run the debug script:** `sudo ./scripts/raspberry-pi/streamyou-debug.sh`
2. **Check the troubleshooting guide:** [DEBUG.md](../../DEBUG.md)
3. **Review logs:** `sudo journalctl -u streamyou -n 100`
4. **Verify network:** `ping 8.8.8.8`
5. **Check DNS:** `nslookup deb.debian.org`
6. **Create GitHub issue** with error details from debug script

## ⚡ Performance Tips

- Use CM5-optimized config for best performance
- Allocate 512MB GPU memory for 4K displays
- Enable hardware video decode
- Use WiFi 5GHz for better streaming
- Close unnecessary background services

## 🔐 Security Notes

- Scripts require sudo/root access
- Review scripts before running
- Keep Raspberry Pi OS updated
- Use strong WiFi passwords
- Consider firewall rules for production

## 📋 License

See project LICENSE file for details.
