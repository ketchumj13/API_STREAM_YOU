# StreamYou CM5 Deployment Checklist

**Target Hardware**: Raspberry Pi CM5 (16GB RAM)  
**Date**: _____________  
**Deployed By**: _____________

## Pre-Deployment

- [ ] Raspberry Pi CM5 powered on and accessible
- [ ] Raspbian Lite OS installed on CM5
- [ ] bootfs mounted at `/Volumes/bootfs` (if needed)
- [ ] SSH enabled and accessible
- [ ] WiFi credentials available: SSID: _____________ Password: _____________
- [ ] TV/Monitor connected via HDMI
- [ ] TMDB API Key obtained: https://www.themoviedb.org/settings/api
- [ ] AllDebrid API Key obtained: https://alldebrid.com/apikeys
- [ ] Remote control or game controller ready for pairing

## File Transfer

- [ ] Download/clone API_STREAM_YOU repository
- [ ] Transfer files to CM5 via:
  - [ ] SCP/rsync over WiFi
  - [ ] USB drive manual transfer
  - [ ] Git clone directly on Pi

```bash
# Via SCP
scp -r API_STREAM_YOU pi@[PI_IP]:/home/pi/

# Via rsync
rsync -avz --progress API_STREAM_YOU pi@[PI_IP]:/home/pi/

# Via git (on Pi)
cd /home/pi && git clone https://github.com/ketchumj13/API_STREAM_YOU.git
```

## WiFi Configuration

- [ ] SSH into CM5: `ssh pi@[PI_IP]`
- [ ] Navigate to project: `cd /home/pi/API_STREAM_YOU`
- [ ] Make scripts executable: `chmod +x scripts/raspberry-pi/*.sh`
- [ ] Run WiFi config: `sudo ./scripts/raspberry-pi/configure-wifi.sh`
- [ ] Verify connection: `ping -c 4 google.com`
- [ ] Note IP address: _______________

## Core Installation

- [ ] Run kiosk installer: `sudo ./scripts/raspberry-pi/install-kiosk.sh`
  - Installation time: ~10-15 minutes
  - Watch for errors in output
- [ ] Verify installation completed successfully
- [ ] Check service status: `sudo systemctl status streamyou`

## CM5 Optimization

- [ ] Copy optimized config: `sudo cp scripts/raspberry-pi/config-cm5-optimized.txt /boot/firmware/config.txt`
- [ ] Verify GPU memory setting: 512MB
- [ ] Verify CPU frequency: 2400MHz
- [ ] Verify 4K/HDR enabled
- [ ] Verify hardware decode overlays

**Or manually edit** `/boot/firmware/config.txt`:
```bash
sudo nano /boot/firmware/config.txt
```

Key settings to verify:
```
gpu_mem=512
arm_freq=2400
gpu_freq=750
hdmi_enable_4kp60=1
dtoverlay=vc4-kms-v3d-pi5
dtoverlay=rpivid-v4l2
```

## Input Device Setup

- [ ] Run controller setup: `sudo ./scripts/raspberry-pi/setup-controllers.sh`
- [ ] Select Option 8 (Install All) for maximum compatibility

**Bluetooth Controller (if applicable):**
- [ ] Put controller in pairing mode
- [ ] Pair via bluetoothctl
- [ ] Test with: `jstest /dev/input/js0`
- [ ] Controller MAC: _______________

**TV Remote via CEC:**
- [ ] HDMI CEC enabled on TV
- [ ] CEC script installed
- [ ] Test remote buttons

**USB Controller:**
- [ ] Plug in USB controller
- [ ] Verify detected: `ls /dev/input/js*`
- [ ] Test with jstest

## RetroPie Integration (Optional)

**Only if RetroPie is installed:**

- [ ] Verify RetroPie is installed
- [ ] Run integration script: `sudo ./scripts/raspberry-pi/retropie-integration.sh`
- [ ] Verify "Return to StreamYou" appears in RetroPie menu
- [ ] Test switching: StreamYou → RetroPie → StreamYou

## Desktop Integration (Optional)

**If using Raspbian Desktop:**

- [ ] Run desktop integration: `sudo ./scripts/raspberry-pi/desktop-integration.sh`
- [ ] Verify desktop shortcut created
- [ ] Verify application menu entry
- [ ] Test switching: StreamYou → Desktop → StreamYou

## First Boot

- [ ] Reboot the system: `sudo reboot`
- [ ] Wait for boot sequence (~30-60 seconds)
- [ ] Verify Matrix rain splash appears (3 seconds)
- [ ] Verify StreamYou loads automatically
- [ ] Verify fullscreen kiosk mode active

## Initial Configuration

**Profile Setup:**
- [ ] Select or create profile
- [ ] Choose avatar (16 options available)
- [ ] Set birth date
- [ ] Select 5 genre interests
- [ ] Save profile

**API Keys:**
- [ ] Open Settings (profile menu → Settings)
- [ ] Navigate to "API Configuration" section
- [ ] Enter TMDB API Key: _______________
- [ ] Enter AllDebrid API Key: _______________
- [ ] Click "Save Changes"
- [ ] Verify green status indicators

**Playback Settings:**
- [ ] Set Preferred Quality: 4K (2160p) or Auto
- [ ] Enable Auto-play next episode: ☑
- [ ] Test video playback with sample content

## Functional Testing

**Navigation:**
- [ ] Remote/controller navigation works
- [ ] D-Pad/stick moves between items
- [ ] A button selects/confirms
- [ ] B button goes back
- [ ] Menu navigation smooth

**Content Browsing:**
- [ ] Home page loads with rails
- [ ] Trending content displays
- [ ] Popular movies/TV shows load
- [ ] Posters/backdrops display correctly
- [ ] Details pages open

**Video Playback:**
- [ ] Select a movie/show
- [ ] Choose streaming source
- [ ] Video plays in fullscreen
- [ ] Audio works correctly
- [ ] Controls accessible (play/pause/seek)
- [ ] Exit returns to app

**System Controls:**
- [ ] Open Settings → System Control
- [ ] Verify all buttons present:
  - [ ] Launch RetroPie
  - [ ] Launch Desktop
  - [ ] Restart System
  - [ ] Shutdown System
- [ ] Test system switching (if RetroPie/Desktop installed)

## Performance Verification

**Temperature:**
- [ ] Check CPU temp: `vcgencmd measure_temp`
- [ ] Temperature under 80°C: _____°C

**GPU Memory:**
- [ ] Check GPU mem: `vcgencmd get_mem gpu`
- [ ] Shows 512M: _____

**Network Speed:**
- [ ] WiFi signal strength: `iwconfig wlan0 | grep Signal`
- [ ] Signal level: _____ dBm
- [ ] Speed test (optional): `speedtest-cli`

**Video Performance:**
- [ ] Hardware decode active: `vcgencmd get_config dtoverlay | grep rpivid`
- [ ] No stuttering during playback
- [ ] Smooth navigation transitions
- [ ] Quick load times

## Post-Deployment

**Documentation:**
- [ ] Note final IP address: _______________
- [ ] Save SSH credentials securely
- [ ] Document any custom configurations
- [ ] Save API keys in password manager

**User Training:**
- [ ] Show how to navigate with remote/controller
- [ ] Demonstrate switching profiles
- [ ] Show how to search for content
- [ ] Explain system control options
- [ ] Show how to switch to RetroPie/Desktop

**Backup:**
- [ ] Backup configuration: `cp -r ~/.config/streamyou ~/streamyou-backup`
- [ ] Note controller pairings
- [ ] Document network settings

## Final Checks

- [ ] System boots automatically to StreamYou
- [ ] No manual intervention needed
- [ ] All input devices working
- [ ] Video quality satisfactory (4K if available)
- [ ] Audio output correct
- [ ] No error messages or warnings
- [ ] System Control buttons functional
- [ ] Can successfully switch between modes (if integrated)

## Troubleshooting Log

**Issues encountered:**

1. Issue: _____________________________________________
   Solution: __________________________________________

2. Issue: _____________________________________________
   Solution: __________________________________________

3. Issue: _____________________________________________
   Solution: __________________________________________

## Service Management Commands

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

# Manual launch (if service disabled)
/usr/local/bin/streamyou-kiosk
```

## Quick Reference

**SSH Access:**
```bash
ssh pi@[IP_ADDRESS]
```

**Check Service:**
```bash
sudo systemctl status streamyou
```

**View Logs:**
```bash
sudo journalctl -u streamyou -n 50
```

**Restart System:**
```bash
sudo reboot
```

**Update StreamYou:**
```bash
cd /home/pi/API_STREAM_YOU
git pull
npm install
npm run build
sudo cp -r dist/* /opt/streamyou/
sudo systemctl restart streamyou
```

## Sign-Off

- [ ] All tests passed
- [ ] System ready for production use
- [ ] User trained on basic operations
- [ ] Documentation provided

**Deployed By:** _______________  
**Date:** _______________  
**Time:** _______________  
**Notes:** _______________________________________________

---

## Support Resources

- **Quick Start**: CM5_QUICK_START.md
- **Detailed Setup**: RASPBERRY_PI_SETUP.md
- **Main README**: README.md
- **GitHub Issues**: https://github.com/ketchumj13/API_STREAM_YOU/issues

**Deployment Status:** ☐ In Progress  ☐ Complete  ☐ Issues Found

---

*Keep this checklist for future reference and maintenance tasks.*
