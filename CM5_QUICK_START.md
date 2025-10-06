# StreamYou CM5 Quick Start Guide

**Hardware**: Raspberry Pi CM5 (16GB RAM)  
**Network**: WiFi  
**Input**: Remote Control / Game Controller

## Pre-Installation Checklist

- [ ] Raspberry Pi CM5 with Raspbian Lite installed
- [ ] WiFi credentials ready
- [ ] Remote control or game controller available
- [ ] TV/Monitor connected via HDMI
- [ ] SSH access configured
- [ ] API keys ready (TMDB, AllDebrid)

## Quick Installation (5 Steps)

### Step 1: Configure WiFi

```bash
# SSH into your Pi
ssh pi@raspberrypi.local  # Or use direct connection

# Run WiFi configuration
cd /home/pi/API_STREAM_YOU
sudo ./scripts/raspberry-pi/configure-wifi.sh
# Select option 2 or 3 to configure WiFi
```

### Step 2: Install StreamYou Kiosk

```bash
# Run the main installation script
sudo ./scripts/raspberry-pi/install-kiosk.sh
```

This takes about 10-15 minutes and will:
- ✓ Install all dependencies
- ✓ Configure kiosk mode
- ✓ Setup auto-start
- ✓ Create systemd service

### Step 3: Apply CM5 Optimized Config

```bash
# Use the optimized configuration for CM5 (16GB RAM)
sudo cp scripts/raspberry-pi/config-cm5-optimized.txt /boot/firmware/config.txt
```

This enables:
- ✓ 512MB GPU memory (optimized for 16GB)
- ✓ 2.4GHz CPU frequency
- ✓ 4K/HDR support
- ✓ Hardware video decode (H.264/H.265)
- ✓ WiFi optimization

### Step 4: Setup Controller/Remote

```bash
# Configure your input device
sudo ./scripts/raspberry-pi/setup-controllers.sh
# Select option 8 (Install All) for maximum compatibility
```

Supported devices:
- ✓ Bluetooth game controllers (Xbox, PS4, PS5, etc.)
- ✓ USB game controllers
- ✓ IR remotes
- ✓ HDMI CEC (TV remote)

### Step 5: Reboot and Enjoy!

```bash
sudo reboot
```

After reboot:
1. Matrix rain splash screen (3 seconds)
2. StreamYou app loads automatically
3. Select your profile
4. Configure API keys in Settings

## Controller Setup Guide

### Bluetooth Game Controller (Xbox/PlayStation)

1. Put controller in pairing mode:
   - **Xbox**: Hold Xbox button + Pair button
   - **PS4/PS5**: Hold Share + PS button
   - **Switch Pro**: Hold Sync button

2. Pair via Bluetooth:
```bash
bluetoothctl
scan on
# Wait for your controller to appear
pair [MAC_ADDRESS]
trust [MAC_ADDRESS]
connect [MAC_ADDRESS]
quit
```

3. Test controller:
```bash
jstest /dev/input/js0
```

### TV Remote via HDMI CEC

If your TV supports CEC, your TV remote will work automatically after setup:

```bash
sudo ./scripts/raspberry-pi/setup-controllers.sh
# Select option 6 (Setup HDMI CEC)
```

TV remote buttons map to:
- **Arrow keys** → Navigation
- **OK/Select** → Confirm
- **Back** → Go back
- **Play/Pause** → Video control

## API Keys Configuration

### Get TMDB API Key

1. Go to: https://www.themoviedb.org/settings/api
2. Create account and request API key
3. Copy the API key

### Get AllDebrid API Key

1. Go to: https://alldebrid.com/apikeys
2. Login or create account
3. Generate API key
4. Copy the API key

### Add Keys to StreamYou

1. Open StreamYou on your Pi
2. Click profile icon → Settings
3. Scroll to "API Configuration"
4. Paste TMDB API key
5. Paste AllDebrid API key
6. Click "Save Changes"

## Recommended Settings for CM5

### Display Settings (4K TV)

```bash
# Edit config.txt for 4K output
sudo nano /boot/firmware/config.txt

# Add these lines:
hdmi_enable_4kp60=1
hdmi_group=2
hdmi_mode=87
hdmi_cvt=3840 2160 60 6 0 0 0
```

### Streaming Quality

In StreamYou Settings:
- **Preferred Quality**: 4K (2160p) or Auto
- **Auto-play next episode**: ON

### WiFi Optimization

```bash
# Disable WiFi power saving
sudo iwconfig wlan0 power off

# Make permanent
echo "iwconfig wlan0 power off" | sudo tee -a /etc/rc.local
```

## Switching Between Modes

### From StreamYou to RetroPie

1. Open Settings (profile menu)
2. Scroll to "System Control"
3. Click "Launch RetroPie"
4. Confirm

### From RetroPie to StreamYou

1. Navigate to RetroPie menu
2. Select "Return to StreamYou"

### From StreamYou to Desktop

1. Open Settings
2. Scroll to "System Control"
3. Click "Launch Desktop"

### From Desktop to StreamYou

- Double-click "StreamYou" icon on desktop
- Or click Applications → StreamYou

## Troubleshooting

### StreamYou won't start

```bash
# Check service status
sudo systemctl status streamyou

# View logs
sudo journalctl -u streamyou -n 50

# Restart service
sudo systemctl restart streamyou
```

### Controller not working

```bash
# Test controller input
jstest /dev/input/js0

# Check Bluetooth connection
bluetoothctl
devices
info [MAC_ADDRESS]
```

### WiFi connection issues

```bash
# Check WiFi status
iwconfig wlan0

# Reconnect WiFi
sudo ./scripts/raspberry-pi/configure-wifi.sh
```

### Black screen after boot

```bash
# Check if X server is running
echo $DISPLAY  # Should show :0

# Restart X session
sudo systemctl restart streamyou
```

### Video stuttering or buffering

1. **Check WiFi signal**:
   ```bash
   iwconfig wlan0 | grep Signal
   ```

2. **Lower quality in Settings**:
   - Change to 1080p or Auto

3. **Verify GPU memory**:
   ```bash
   vcgencmd get_mem gpu  # Should show 512M
   ```

## Performance Monitoring

### CPU Temperature

```bash
vcgencmd measure_temp
```

Keep below 80°C for optimal performance.

### GPU Memory

```bash
vcgencmd get_mem gpu
vcgencmd get_mem arm
```

### Network Speed

```bash
# Test WiFi speed
speedtest-cli  # Install with: sudo apt install speedtest-cli
```

## Daily Usage Tips

1. **Use controller/remote for navigation** - Much more comfortable than keyboard
2. **Enable auto-play** - Binge-watch without interruption
3. **Add to My List** - Quick access to favorites
4. **Adjust quality based on WiFi** - Auto works well, but manual is more reliable
5. **System controls** - Easy access to RetroPie and desktop when needed

## System Control Quick Reference

| Action | Steps |
|--------|-------|
| Restart StreamYou | Settings → System Control → Restart |
| Shutdown Pi | Settings → System Control → Shutdown |
| Switch to RetroPie | Settings → System Control → Launch RetroPie |
| Switch to Desktop | Settings → System Control → Launch Desktop |
| Return to StreamYou | RetroPie menu or Desktop icon |

## Maintenance

### Update StreamYou

```bash
cd /home/pi/API_STREAM_YOU
git pull
npm install
npm run build
sudo cp -r dist/* /opt/streamyou/
sudo systemctl restart streamyou
```

### Update Raspberry Pi OS

```bash
sudo apt update
sudo apt upgrade -y
sudo reboot
```

### Backup Configuration

```bash
# Backup StreamYou settings
cp -r ~/.config/streamyou ~/streamyou-backup

# Backup controller profiles
cp -r ~/.config/antimicrox ~/antimicrox-backup
```

## Support

For issues or questions:
- Check RASPBERRY_PI_SETUP.md for detailed troubleshooting
- Review logs: `sudo journalctl -u streamyou -f`
- Test components individually (WiFi, controller, display)

## Next Steps

- [ ] Configure profiles for family members
- [ ] Set genre preferences for better recommendations
- [ ] Install RetroPie integration (if gaming)
- [ ] Customize splash screen (optional)
- [ ] Setup static IP for easier SSH access (optional)

---

**Enjoy your StreamYou experience on Raspberry Pi CM5!** 🎬🍿
