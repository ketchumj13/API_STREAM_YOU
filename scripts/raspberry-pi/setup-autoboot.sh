#!/bin/bash

###############################################################################
# StreamYou Auto-Boot Setup Script
# Configures Raspberry Pi to automatically boot into StreamYou kiosk mode
###############################################################################

echo "======================================================================"
echo "StreamYou Auto-Boot Setup"
echo "======================================================================"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
   echo "⚠️  Please run as root: sudo $0"
   exit 1
fi

# Get the actual user (not root)
ACTUAL_USER="${SUDO_USER:-$USER}"
if [ "$ACTUAL_USER" = "root" ]; then
    ACTUAL_USER="pi"
fi

USER_HOME=$(eval echo ~$ACTUAL_USER)

echo "Configuration:"
echo "  User: $ACTUAL_USER"
echo "  Home: $USER_HOME"
echo ""
read -p "Press Enter to continue or Ctrl+C to cancel..."
echo ""

# Step 1: Enable StreamYou service
echo "📝 Step 1/5: Enabling StreamYou service..."
if systemctl is-enabled --quiet streamyou 2>/dev/null; then
    echo "   ✓ StreamYou service already enabled"
else
    systemctl enable streamyou
    echo "   ✓ StreamYou service enabled"
fi

if systemctl is-active --quiet streamyou; then
    echo "   ✓ StreamYou service is running"
else
    systemctl start streamyou
    echo "   ✓ StreamYou service started"
fi
echo ""

# Step 2: Configure auto-login
echo "📝 Step 2/5: Configuring auto-login..."
AUTOLOGIN_DIR="/etc/systemd/system/getty@tty1.service.d"
mkdir -p "$AUTOLOGIN_DIR"

cat > "$AUTOLOGIN_DIR/autologin.conf" << EOF
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin $ACTUAL_USER --noclear %I \$TERM
EOF

echo "   ✓ Auto-login configured for user: $ACTUAL_USER"
echo ""

# Step 3: Create kiosk launcher script
echo "📝 Step 3/5: Creating kiosk launcher script..."
cat > /usr/local/bin/streamyou-kiosk << 'KIOSK_EOF'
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
KIOSK_EOF

chmod +x /usr/local/bin/streamyou-kiosk
echo "   ✓ Kiosk launcher created: /usr/local/bin/streamyou-kiosk"
echo ""

# Step 4: Configure X auto-start in .bash_profile
echo "📝 Step 4/5: Configuring X session auto-start..."

# Remove old configurations from other files
for file in "$USER_HOME/.profile" "$USER_HOME/.bashrc"; do
    if [ -f "$file" ]; then
        sed -i.bak '/streamyou-kiosk/d' "$file" 2>/dev/null
        sed -i.bak '/startx.*streamyou/d' "$file" 2>/dev/null
    fi
done

# Add to .bash_profile
cat > "$USER_HOME/.bash_profile" << 'PROFILE_EOF'
# StreamYou Kiosk Auto-Start
# Only start X if we're on tty1 (console login) and X is not already running
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  # Start X server
  startx /usr/local/bin/streamyou-kiosk -- -nocursor vt$XDG_VTNR
fi
PROFILE_EOF

chown $ACTUAL_USER:$ACTUAL_USER "$USER_HOME/.bash_profile"
echo "   ✓ X session auto-start configured in .bash_profile"
echo ""

# Step 5: Disable default desktop if running
echo "📝 Step 5/5: Configuring desktop environment..."

# Check if using desktop boot
if systemctl get-default | grep -q graphical; then
    echo "   Current boot target: graphical (desktop)"
    echo ""
    read -p "   Switch to console boot target? (recommended) [y/N]: " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        systemctl set-default multi-user.target
        echo "   ✓ Switched to console boot target (multi-user.target)"
        echo "   Note: StreamYou will still launch in graphical mode automatically"
    else
        echo "   Keeping graphical boot target"
        echo "   Note: You may need to disable auto-login to desktop separately"
        echo ""
        echo "   To disable desktop auto-login, run:"
        echo "   sudo raspi-config"
        echo "   → Boot Options → Desktop / CLI → Console Autologin"
    fi
else
    echo "   ✓ Already using console boot target"
fi
echo ""

# Summary
echo "======================================================================"
echo "✅ Auto-Boot Setup Complete!"
echo "======================================================================"
echo ""
echo "Configuration Summary:"
echo "  ✓ StreamYou service enabled and started"
echo "  ✓ Auto-login configured for user: $ACTUAL_USER"
echo "  ✓ Kiosk launcher script created"
echo "  ✓ X session auto-start configured"
echo ""
echo "What happens on next boot:"
echo "  1. System boots"
echo "  2. Auto-login as $ACTUAL_USER on tty1"
echo "  3. .bash_profile runs"
echo "  4. X server starts"
echo "  5. streamyou-kiosk script launches"
echo "  6. Chromium opens in kiosk mode pointing to http://localhost:3000"
echo ""
echo "Next Steps:"
echo ""
echo "  1. Reboot to test:"
echo "     sudo reboot"
echo ""
echo "  2. If it doesn't work after reboot, check diagnostics:"
echo "     ./scripts/raspberry-pi/check-autoboot.sh"
echo ""
echo "  3. To test manually without rebooting:"
echo "     /usr/local/bin/streamyou-kiosk"
echo ""
echo "  4. To temporarily return to desktop:"
echo "     Press Ctrl+Alt+F2 (switch to tty2)"
echo "     Login manually"
echo "     Run: DISPLAY=:0 startlxde-pi &"
echo ""
echo "  5. To permanently disable auto-boot:"
echo "     Remove: $USER_HOME/.bash_profile"
echo "     Or run: sudo systemctl set-default graphical.target"
echo ""
echo "======================================================================"
echo ""
read -p "Reboot now? [y/N]: " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Rebooting in 3 seconds..."
    sleep 3
    reboot
else
    echo "Remember to reboot to see the changes take effect!"
fi
