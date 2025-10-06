# Raspberry Pi Kiosk Scripts

This directory contains installation and configuration scripts for deploying StreamYou in kiosk mode on Raspberry Pi (tested on CM5 with 16GB RAM).

## 📋 Script Overview

### Main Installation Script

- **`install-kiosk.sh`** - Primary installation script that sets up the entire kiosk environment
  - Checks DNS resolution and network connectivity
  - Installs X server, Chromium, Node.js, and dependencies
  - Configures systemd service for auto-start
  - Sets up kiosk mode with Matchbox window manager
  - **Usage:** `sudo ./install-kiosk.sh`

### Configuration Scripts

- **`configure-wifi.sh`** - Interactive WiFi configuration helper
  - Scans available networks
  - Supports WPA/WPA2 networks
  - Allows static IP configuration
  - **Usage:** `sudo ./configure-wifi.sh`

- **`create-boot-config.sh`** - Generates boot configuration files
  - Creates silent boot configuration
  - Optimizes GPU memory and performance
  - Configures splash screen
  - **Usage:** `sudo ./create-boot-config.sh`

- **`setup-controllers.sh`** - Input device configuration
  - Installs Bluetooth controller support
  - Configures USB controllers
  - Sets up IR remote and HDMI CEC
  - Installs AntiMicroX for key mapping
  - **Usage:** `sudo ./setup-controllers.sh`

### Integration Scripts

- **`retropie-integration.sh`** - RetroPie menu integration
  - Adds "Return to StreamYou" menu entry
  - Creates launcher script
  - **Usage:** `sudo ./retropie-integration.sh`

- **`desktop-integration.sh`** - Desktop environment launcher
  - Creates StreamYou desktop shortcut
  - Adds application menu entry
  - **Usage:** `sudo ./desktop-integration.sh`

### Debugging Tools

- **`debug-service.sh`** - Service debugging and diagnostics
  - Checks service status and logs
  - Verifies installation directory and files
  - Tests Node.js configuration
  - Checks port availability
  - Validates file permissions
  - Attempts manual server start
  - Provides troubleshooting recommendations
  - **Usage:** `sudo ./debug-service.sh`

- **`validate-scripts.sh`** - Script compatibility validator
  - Verifies shebang lines
  - Checks executable permissions
  - Validates line endings
  - Detects macOS-specific commands
  - Tests bash syntax
  - **Usage:** `./validate-scripts.sh`

- **`fix-rpivid-warning.sh`** - Fix RPIVID deprecation warning
  - Removes deprecated rpivid-v4l2 overlay
  - Adds kernel parameters to suppress firmware warnings
  - Creates automatic backups
  - Fixes "RPIVID is deprecated" message on boot
  - **Usage:** `sudo ./fix-rpivid-warning.sh`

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

## 🚀 Quick Start

### 1. Clone Repository on Raspberry Pi

```bash
cd ~
git clone https://github.com/ketchumj13/API_STREAM_YOU.git
cd API_STREAM_YOU
```

### 2. Make Scripts Executable (if needed)

```bash
chmod +x scripts/raspberry-pi/*.sh
```

### 3. Configure WiFi (if using WiFi)

```bash
sudo ./scripts/raspberry-pi/configure-wifi.sh
```

### 4. Run Installation

```bash
sudo ./scripts/raspberry-pi/install-kiosk.sh
```

The installer will:
1. Check DNS and network connectivity
2. Update system packages
3. Install required dependencies
4. Build the application
5. Configure kiosk mode
6. Set up auto-start
7. Create systemd service

### 5. Optional: Configure Controllers

```bash
sudo ./scripts/raspberry-pi/setup-controllers.sh
```

### 6. Optional: Integrate with RetroPie/Desktop

```bash
# For RetroPie integration
sudo ./scripts/raspberry-pi/retropie-integration.sh

# For Desktop shortcuts
sudo ./scripts/raspberry-pi/desktop-integration.sh
```

### 7. Reboot

```bash
sudo reboot
```

## 🔧 Script Execution Order

Recommended installation sequence:

1. `configure-wifi.sh` (if needed)
2. `install-kiosk.sh` (main installation)
3. `create-boot-config.sh` (optional: silent boot)
4. `setup-controllers.sh` (optional: controller support)
5. `retropie-integration.sh` (optional: RetroPie menu)
6. `desktop-integration.sh` (optional: desktop shortcuts)

## 📝 Script Details

### install-kiosk.sh

**Features:**
- DNS resolution check with automatic fixing
- Network connectivity validation
- Retry logic for apt updates (3 attempts)
- Package installation in groups for better error handling
- Node.js version checking and upgrade
- Systemd service creation and enablement
- Kiosk launcher script generation
- Auto-login configuration

**What it installs:**
- xserver-xorg, xinit, x11-xserver-utils
- matchbox-window-manager
- chromium-browser
- unclutter, xdotool
- nodejs, npm (v18+)

**What it configures:**
- `/opt/streamyou` - Application directory
- `/etc/systemd/system/streamyou.service` - Auto-start service
- `/usr/local/bin/streamyou-kiosk` - Kiosk launcher
- `~/.bash_profile` - Auto-start on login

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

## 🛠️ Troubleshooting

### Scripts won't run

```bash
# Make executable
chmod +x scripts/raspberry-pi/*.sh

# Check line endings (should be Unix/LF)
file scripts/raspberry-pi/*.sh

# Convert if needed (DOS to Unix)
dos2unix scripts/raspberry-pi/*.sh
```

### Permission errors

```bash
# All installation scripts require sudo
sudo ./scripts/raspberry-pi/install-kiosk.sh
```

### Network issues during installation

```bash
# Run WiFi configuration first
sudo ./scripts/raspberry-pi/configure-wifi.sh

# Or check network manually
ping -c 4 8.8.8.8
```

### Installation fails

See **INSTALLATION_TROUBLESHOOTING.md** in the project root for detailed troubleshooting steps.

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

- **CM5_QUICK_START.md** - Quick start guide for CM5 deployment
- **DEPLOYMENT_CHECKLIST.md** - Deployment verification checklist
- **INSTALLATION_TROUBLESHOOTING.md** - Detailed troubleshooting guide
- **RASPBERRY_PI_SETUP.md** - Complete setup documentation

## 🤝 Support

If you encounter issues:

1. Check the troubleshooting guide: `INSTALLATION_TROUBLESHOOTING.md`
2. Review logs: `sudo journalctl -u streamyou -n 100`
3. Verify network: `ping 8.8.8.8`
4. Check DNS: `nslookup deb.debian.org`
5. Create GitHub issue with error details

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
