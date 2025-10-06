#!/bin/bash
#
# Boot Configuration Generator for Raspberry Pi
# Creates optimized boot files for silent boot with splash screen
#
# Usage: bash create-boot-config.sh
#

echo "╔═══════════════════════════════════════════════════════╗"
echo "║       StreamYou Boot Configuration Generator          ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""

OUTPUT_DIR="./boot-configs"
mkdir -p "$OUTPUT_DIR"

# Create cmdline.txt for silent boot
echo "📝 Creating cmdline.txt..."
cat > "$OUTPUT_DIR/cmdline.txt" << 'EOF'
console=serial0,115200 console=tty3 root=PARTUUID=XXXXXXXX-02 rootfstype=ext4 fsck.repair=yes rootwait quiet splash plymouth.ignore-serial-consoles logo.nologo vt.global_cursor_default=0 loglevel=3 rd.systemd.show_status=auto rd.udev.log_level=3 firmware.dyndbg="-p" printk.devkmsg=off
EOF

# Create config.txt optimized for StreamYou
echo "📝 Creating config.txt..."
cat > "$OUTPUT_DIR/config.txt" << 'EOF'
# StreamYou Raspberry Pi Configuration
# Optimized for media streaming and kiosk mode

[all]
# Basic Configuration
disable_overscan=1
dtparam=audio=on

# GPU Memory (increase for better video performance)
gpu_mem=256

# Display Configuration
# hdmi_force_hotplug=1
# hdmi_group=1
# hdmi_mode=16

# Performance
over_voltage=2
arm_freq=1500

# Disable rainbow splash
disable_splash=1

# Boot faster
boot_delay=0
disable_splash=1

# Audio
dtparam=audio=on
audio_pwm_mode=2

# Enable hardware video acceleration
start_x=1

# Camera (if using for features later)
# start_x=1
# gpu_mem=128

[pi4]
# Pi 4 specific settings
dtoverlay=vc4-kms-v3d
max_framebuffers=2

[pi5]
# Pi 5 specific settings  
dtoverlay=vc4-kms-v3d
max_framebuffers=2

[all]
EOF

# Create installation instructions
cat > "$OUTPUT_DIR/INSTALL_INSTRUCTIONS.txt" << 'EOF'
╔═══════════════════════════════════════════════════════╗
║      StreamYou Boot Configuration Installation        ║
╚═══════════════════════════════════════════════════════╝

These files optimize your Raspberry Pi boot for StreamYou:

FILES IN THIS DIRECTORY:
  • cmdline.txt - Silent boot configuration
  • config.txt  - Optimized system configuration
  
INSTALLATION STEPS:

1. BACKUP YOUR CURRENT FILES
   Mount your Pi's boot partition and backup:
   
   sudo cp /boot/cmdline.txt /boot/cmdline.txt.backup
   sudo cp /boot/config.txt /boot/config.txt.backup

2. INSTALL NEW BOOT FILES
   
   Option A - Direct Copy (if boot partition mounted):
   sudo cp cmdline.txt /boot/cmdline.txt
   sudo cp config.txt /boot/config.txt
   
   Option B - Manual Edit:
   • Edit /boot/cmdline.txt on your Pi
   • Replace contents with cmdline.txt from this folder
   • Do the same for config.txt

3. UPDATE PARTUUID
   The cmdline.txt contains XXXXXXXX-02 as placeholder.
   Find your actual PARTUUID:
   
   blkid | grep mmcblk0p2
   
   Replace XXXXXXXX-02 in cmdline.txt with your actual PARTUUID

4. REBOOT
   sudo reboot

WHAT THESE CHANGES DO:

cmdline.txt:
  • Enables quiet boot (no boot messages)
  • Hides cursor
  • Disables logo
  • Redirects console to tty3 (invisible)
  • Shows Plymouth splash screen

config.txt:
  • Increases GPU memory for video performance
  • Enables hardware video acceleration
  • Optimizes audio output
  • Disables unnecessary features
  • Boosts performance

TROUBLESHOOTING:

If the Pi won't boot after changes:
1. Remove SD card and mount on another computer
2. Restore backup files:
   cp cmdline.txt.backup cmdline.txt
   cp config.txt.backup config.txt
3. Re-insert SD card and boot Pi
4. Check the configuration files for errors

For silent boot to work properly, you also need to:
• Install Plymouth boot splash
• Configure quiet boot in kernel parameters
• Set up auto-login (done by install-kiosk.sh)

═══════════════════════════════════════════════════════

For more help, visit:
https://github.com/ketchumj13/API_STREAM_YOU
EOF

echo ""
echo "✅ Boot configuration files created in: $OUTPUT_DIR"
echo ""
echo "📁 Generated files:"
ls -lh "$OUTPUT_DIR"
echo ""
echo "📖 Read INSTALL_INSTRUCTIONS.txt for installation steps"
echo ""
