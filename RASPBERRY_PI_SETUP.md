# StreamYou Raspberry Pi Kiosk Mode Setup

This guide will help you install StreamYou on your Raspberry Pi CM5 (16GB RAM) in kiosk mode, allowing it to boot directly into the application with options to switch between StreamYou, RetroPie, and Raspbian Desktop.

## Hardware Specifications

- **Device**: Raspberry Pi CM5
- **RAM**: 16GB
- **Network**: WiFi
- **Input**: Remote control / Game controller (primary), Keyboard (occasional)
- **Boot Media**: bootfs mounted at `/Volumes/bootfs`

## Prerequisites

- Raspberry Pi CM5 (16GB RAM)
- Raspbian Lite OS installed
- WiFi configured and connected
- SSH access to your Raspberry Pi
- Remote control or game controller paired

## Installation Steps

### 1. Configure WiFi (Before Installation)

Before transferring files, ensure WiFi is configured on your Raspberry Pi:

```bash
# Option 1: Use the WiFi configuration script (after file transfer)
sudo ./scripts/raspberry-pi/configure-wifi.sh

# Option 2: Manual configuration with raspi-config
sudo raspi-config
# Navigate to: System Options > Wireless LAN
# Enter SSID and password

# Option 3: Edit wpa_supplicant directly
sudo nano /etc/wpa_supplicant/wpa_supplicant.conf
# Add your WiFi credentials (see script for format)
```

### 2. Transfer Files to Raspberry Pi

Copy the entire `API_STREAM_YOU` folder to your Raspberry Pi:

```bash
# From your development machine (via WiFi)
scp -r /path/to/API_STREAM_YOU pi@[PI_IP_ADDRESS]:/home/pi/

# Or use rsync for faster transfer
rsync -avz --progress /path/to/API_STREAM_YOU pi@[PI_IP_ADDRESS]:/home/pi/
```

Or use a USB drive to transfer files manually.

### 3. Install Kiosk Mode

SSH into your Raspberry Pi and run the installation script:

```bash
ssh pi@[PI_IP_ADDRESS]
cd /home/pi/API_STREAM_YOU
chmod +x scripts/raspberry-pi/*.sh
sudo ./scripts/raspberry-pi/install-kiosk.sh
```

The installation script will:
- Update system packages
- Install Chromium browser and X server
- Install Node.js 18+
- Copy StreamYou app to `/opt/streamyou`
- Create systemd service for auto-start
- Configure auto-login and auto-start X
- Set up kiosk launcher script

### 4. Configure Boot Settings for CM5 (Recommended)

Use the optimized configuration for Raspberry Pi CM5 with 16GB RAM:

```bash
# Copy the optimized config
sudo cp scripts/raspberry-pi/config-cm5-optimized.txt /boot/firmware/config.txt

# Or manually merge settings
sudo nano /boot/firmware/config.txt
```

Key optimizations for CM5 (16GB RAM):
- **GPU Memory**: 512MB (plenty of RAM available)
- **ARM Frequency**: 2400MHz (CM5 max)
- **GPU Frequency**: 750MHz
- **4K/HDR Support**: Enabled
- **Hardware Video Decode**: Enabled (H.264/H.265)
- **WiFi Region**: Set to your country code

### 5. Setup Remote/Controller Navigation (Essential)

Configure your remote control or game controller:

```bash
sudo ./scripts/raspberry-pi/setup-controllers.sh
```

Options available:
1. **IR Remote Control** - For infrared TV remotes
2. **Bluetooth Controller** - For wireless game controllers (Xbox, PS4, etc.)
3. **USB Controller** - For wired game controllers
4. **HDMI CEC** - Use your TV remote (if TV supports CEC)
5. **Install All** - Recommended for maximum compatibility

Recommended setup:
```bash
# Quick setup for game controller + TV remote
sudo ./scripts/raspberry-pi/setup-controllers.sh
# Select option 8 (Install All)
```

Controller mappings:
- **D-Pad / Left Stick**: Arrow keys (navigation)
- **A Button / Select**: Enter (confirm)
- **B Button / Back**: Escape (go back)
- **Start Button**: Space (play/pause)

### 6. Install RetroPie Integration (Optional)

If you have RetroPie installed, add a "Return to StreamYou" menu entry:

```bash
cd /home/pi/API_STREAM_YOU/scripts/raspberry-pi
chmod +x retropie-integration.sh
sudo ./retropie-integration.sh
```

This creates:
- RetroPie menu entry "Return to StreamYou"
- Script at `/usr/local/bin/return-to-streamyou`
- Updated gamelist.xml for RetroPie menu

### 5. Install Desktop Integration (Optional)

Add StreamYou launchers to Raspbian Desktop:

```bash
cd /home/pi/API_STREAM_YOU/scripts/raspberry-pi
chmod +x desktop-integration.sh
sudo ./desktop-integration.sh
```

This creates:
- Desktop shortcut at `~/Desktop/StreamYou.desktop`
- Application menu entry
- Return script at `/usr/local/bin/return-to-streamyou`

## System Control

### Managing StreamYou Service

```bash
# Start StreamYou
sudo systemctl start streamyou

# Stop StreamYou
sudo systemctl stop streamyou

# Restart StreamYou
sudo systemctl restart streamyou

# Check status
sudo systemctl status streamyou

# View logs
sudo journalctl -u streamyou -f
```

### Manual Launch

If auto-start is disabled, launch StreamYou manually:

```bash
/usr/local/bin/streamyou-kiosk
```

## Configuration

### API Keys

Configure your API keys through the Settings modal in StreamYou:

1. **TMDB API Key**: Get from [https://www.themoviedb.org/settings/api](https://www.themoviedb.org/settings/api)
2. **AllDebrid API Key**: Get from [https://alldebrid.com/apikeys](https://alldebrid.com/apikeys)

### Network Configuration

If using WiFi, configure before installation:

```bash
sudo raspi-config
# Navigate to: System Options > Wireless LAN
# Enter SSID and password
```

## System Switching

### From StreamYou

Open Settings (profile menu > Settings) and use System Control buttons:
- **Launch RetroPie**: Switch to RetroPie gaming mode
- **Launch Desktop**: Switch to Raspbian desktop environment
- **Restart System**: Reboot the Raspberry Pi
- **Shutdown System**: Power off the Raspberry Pi

### From RetroPie

Navigate to the RetroPie menu and select "Return to StreamYou"

### From Desktop

Use the StreamYou icon on desktop or application menu

## Boot Flow

```
Raspberry Pi Boot
    ↓
Silent Boot (custom splash)
    ↓
Auto-login (pi user)
    ↓
Auto-start X server
    ↓
Launch streamyou-kiosk script
    ↓
Start Node.js server (port 3000)
    ↓
Open Chromium in kiosk mode
    ↓
Load localhost:3000/splash
    ↓
Matrix rain animation (3 seconds)
    ↓
Auto-redirect to main app
    ↓
StreamYou home screen
```

## Troubleshooting

### Service won't start

Check logs for errors:
```bash
sudo journalctl -u streamyou -n 50
```

### Chromium won't launch

Ensure X server is running:
```bash
echo $DISPLAY  # Should output :0
```

### Black screen after boot

Check if service is running:
```bash
sudo systemctl status streamyou
```

If not running, check for errors and restart:
```bash
sudo systemctl restart streamyou
```

### Can't switch to RetroPie/Desktop

Ensure integration scripts were run with sudo:
```bash
sudo ./scripts/raspberry-pi/retropie-integration.sh
sudo ./scripts/raspberry-pi/desktop-integration.sh
```

### Network issues

Verify network connection:
```bash
ping -c 4 google.com
```

Configure WiFi if needed:
```bash
sudo raspi-config
```

## Performance Optimization for CM5 (16GB RAM)

### GPU Memory Allocation

The CM5 with 16GB RAM can allocate significantly more memory to the GPU:

```bash
# Edit config.txt (or use the optimized config provided)
sudo nano /boot/firmware/config.txt

# Set GPU memory for 4K/HDR streaming
gpu_mem=512  # CM5 can handle 512MB with 16GB total RAM
```

### CPU and GPU Frequencies

CM5 supports higher clock speeds for better performance:

```bash
# Already configured in config-cm5-optimized.txt
arm_freq=2400  # CM5 maximum: 2.4GHz
gpu_freq=750   # Increased for video processing
```

### Video Acceleration (H.264/H.265)

Hardware video decoding is essential for smooth 4K streaming:

```bash
# Edit config.txt (already in optimized config)
dtoverlay=vc4-kms-v3d-pi5
dtoverlay=rpivid-v4l2
```

Verify hardware acceleration is working:
```bash
vcgencmd get_config dtoverlay | grep rpivid
```

### 4K Display Settings

For 4K TVs, configure HDMI output:

```bash
# Edit /boot/firmware/config.txt
hdmi_enable_4kp60=1
hdmi_group=2
hdmi_mode=87
hdmi_cvt=3840 2160 60 6 0 0 0
```

### WiFi Performance

Optimize WiFi for streaming:

```bash
# Disable WiFi power management for better stability
sudo iwconfig wlan0 power off

# Make permanent by adding to /etc/rc.local
echo "iwconfig wlan0 power off" | sudo tee -a /etc/rc.local
```

### Memory and Swap

With 16GB RAM, swap can be disabled for better SD card longevity:

```bash
sudo dphys-swapfile swapoff
sudo dphys-swapfile uninstall
sudo systemctl disable dphys-swapfile
```

### Chromium Performance Flags

The kiosk launcher includes optimized Chromium flags for CM5:

```bash
# Included in streamyou-kiosk script:
--enable-features=VaapiVideoDecoder
--enable-gpu-rasterization
--enable-zero-copy
--disable-gpu-driver-bug-workarounds
```

## Updating StreamYou

To update the application:

```bash
cd /home/pi/API_STREAM_YOU
git pull  # If using git
npm install
npm run build
sudo cp -r dist/* /opt/streamyou/
sudo systemctl restart streamyou
```

## Uninstallation

Remove StreamYou and restore default boot:

```bash
# Stop and disable service
sudo systemctl stop streamyou
sudo systemctl disable streamyou
sudo rm /etc/systemd/system/streamyou.service

# Remove application
sudo rm -rf /opt/streamyou
sudo rm /usr/local/bin/streamyou-kiosk

# Restore auto-login (optional)
sudo raspi-config
# Navigate to: System Options > Boot / Auto Login > Console
```

## Support

For issues, questions, or contributions:
- GitHub: [Your repository URL]
- Documentation: See README.md in project root

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Raspberry Pi OS                      │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐        │
│  │ StreamYou  │  │  RetroPie  │  │  Desktop   │        │
│  │   (Kiosk)  │  │  (Emulator)│  │  (LXDE)    │        │
│  └──────┬─────┘  └──────┬─────┘  └──────┬─────┘        │
│         │                │                │              │
│         └────────────────┴────────────────┘              │
│                    Bidirectional                         │
│                     Navigation                           │
│                                                          │
├─────────────────────────────────────────────────────────┤
│               Express Server (port 3000)                 │
│         System API + Static File Serving                 │
├─────────────────────────────────────────────────────────┤
│         Chromium Browser (Kiosk Mode)                    │
├─────────────────────────────────────────────────────────┤
│              X Server + Matchbox WM                      │
└─────────────────────────────────────────────────────────┘
```

## License

MIT - See LICENSE file in project root
