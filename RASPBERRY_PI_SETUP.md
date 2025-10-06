# StreamYou Raspberry Pi Kiosk Mode Setup

This guide will help you install StreamYou on your Raspberry Pi in kiosk mode, allowing it to boot directly into the application with options to switch between StreamYou, RetroPie, and Raspbian Desktop.

## Prerequisites

- Raspberry Pi CM5 (or compatible model)
- Raspbian Lite OS installed
- Network connection (WiFi or Ethernet)
- SSH access to your Raspberry Pi

## Installation Steps

### 1. Transfer Files to Raspberry Pi

Copy the entire `API_STREAM_YOU` folder to your Raspberry Pi:

```bash
# From your development machine
scp -r /path/to/API_STREAM_YOU pi@raspberrypi.local:/home/pi/
```

Or use a USB drive to transfer files manually.

### 2. Install Kiosk Mode

SSH into your Raspberry Pi and run the installation script:

```bash
ssh pi@raspberrypi.local
cd /home/pi/API_STREAM_YOU
chmod +x scripts/raspberry-pi/install-kiosk.sh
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

### 3. Configure Boot Settings (Optional)

For a silent boot with custom splash screen:

```bash
cd /home/pi/API_STREAM_YOU/scripts/raspberry-pi
chmod +x create-boot-config.sh
./create-boot-config.sh
```

This generates:
- `cmdline.txt` - Silent boot configuration
- `config.txt` - Performance tuning for media streaming
- `INSTALL_INSTRUCTIONS.txt` - Detailed boot config setup

Follow the instructions in `INSTALL_INSTRUCTIONS.txt` to:
1. Copy files to boot partition
2. Enable GPU memory allocation (256MB)
3. Enable hardware video acceleration

### 4. Install RetroPie Integration (Optional)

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

## Performance Optimization

### GPU Memory

Increase GPU memory for better video performance:

Edit `/boot/config.txt`:
```
gpu_mem=256
```

### Video Acceleration

Enable hardware video acceleration:

Edit `/boot/config.txt`:
```
dtoverlay=vc4-kms-v3d
```

### Disable Swap (Optional)

For better SD card longevity:
```bash
sudo dphys-swapfile swapoff
sudo dphys-swapfile uninstall
sudo systemctl disable dphys-swapfile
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
