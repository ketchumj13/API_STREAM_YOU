#!/bin/bash
#
# StreamYou Kiosk Mode Installer for Raspberry Pi
# This script sets up auto-boot to StreamYou in kiosk mode
#
# Usage: sudo bash install-kiosk.sh
#

set -e

echo "╔═══════════════════════════════════════════════════════╗"
echo "║         StreamYou Kiosk Mode Installer                ║"
echo "║              for Raspberry Pi                         ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
  echo "❌ Please run as root: sudo bash install-kiosk.sh"
  exit 1
fi

# Get the actual user (not root)
ACTUAL_USER=${SUDO_USER:-$USER}
USER_HOME=$(eval echo ~$ACTUAL_USER)

echo "📋 Installation Configuration:"
echo "   User: $ACTUAL_USER"
echo "   Home: $USER_HOME"
echo ""

# Step 1: Update system
echo "📦 Step 1/7: Updating system packages..."
apt-get update
apt-get upgrade -y

# Step 2: Install required packages
echo "📦 Step 2/7: Installing required packages..."
apt-get install -y \
  chromium-browser \
  unclutter \
  xdotool \
  x11-xserver-utils \
  matchbox-window-manager \
  xserver-xorg \
  xinit \
  nodejs \
  npm

# Step 3: Install Node.js LTS if needed
echo "📦 Step 3/7: Checking Node.js version..."
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  echo "   Installing Node.js 18 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
  apt-get install -y nodejs
fi

# Step 4: Install StreamYou application
echo "📦 Step 4/7: Installing StreamYou application..."
INSTALL_DIR="/opt/streamyou"
mkdir -p "$INSTALL_DIR"

# Check if we're running from the project directory
if [ -f "package.json" ]; then
  echo "   Copying files from current directory..."
  cp -r ./* "$INSTALL_DIR/"
  cd "$INSTALL_DIR"
  
  # Install dependencies
  echo "   Installing Node dependencies..."
  npm install --production
  
  # Build the application
  echo "   Building application..."
  npm run build
else
  echo "   ⚠️  Please run this script from the StreamYou project directory"
  echo "   Or manually copy files to $INSTALL_DIR"
fi

# Set correct permissions
chown -R $ACTUAL_USER:$ACTUAL_USER "$INSTALL_DIR"

# Step 5: Create systemd service
echo "📝 Step 5/7: Creating systemd service..."
cat > /etc/systemd/system/streamyou.service << EOF
[Unit]
Description=StreamYou Kiosk Mode
After=network.target

[Service]
Type=simple
User=$ACTUAL_USER
WorkingDirectory=$INSTALL_DIR
Environment="NODE_ENV=production"
Environment="PORT=3000"
ExecStart=/usr/bin/node $INSTALL_DIR/server.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Step 6: Create kiosk start script
echo "📝 Step 6/7: Creating kiosk startup script..."
cat > /usr/local/bin/streamyou-kiosk << 'EOF'
#!/bin/bash
# StreamYou Kiosk Mode Launcher

# Wait for network
while ! ping -c1 localhost &>/dev/null; do
  sleep 1
done

# Hide cursor
unclutter -idle 0.1 &

# Disable screen saver and power management
xset s off
xset s noblank
xset -dpms

# Allow remote connections (optional)
xhost +local:

# Start matchbox window manager (lightweight)
matchbox-window-manager -use_titlebar no &

# Wait for server to be ready
sleep 3

# Launch Chromium in kiosk mode
chromium-browser \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --no-first-run \
  --disable-session-crashed-bubble \
  --disable-features=TranslateUI \
  --check-for-update-interval=31536000 \
  --start-fullscreen \
  http://localhost:3000/splash
EOF

chmod +x /usr/local/bin/streamyou-kiosk

# Step 7: Configure auto-login and auto-start
echo "📝 Step 7/7: Configuring auto-start..."

# Create .xinitrc for auto-start
cat > "$USER_HOME/.xinitrc" << EOF
#!/bin/bash
exec /usr/local/bin/streamyou-kiosk
EOF

chmod +x "$USER_HOME/.xinitrc"
chown $ACTUAL_USER:$ACTUAL_USER "$USER_HOME/.xinitrc"

# Enable auto-login
mkdir -p /etc/systemd/system/getty@tty1.service.d
cat > /etc/systemd/system/getty@tty1.service.d/autologin.conf << EOF
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin $ACTUAL_USER --noclear %I \$TERM
EOF

# Create auto-start X on login
if ! grep -q "startx" "$USER_HOME/.bash_profile" 2>/dev/null; then
  cat >> "$USER_HOME/.bash_profile" << 'EOF'

# Auto-start X on login to tty1
if [ -z "$DISPLAY" ] && [ "$XDG_VTNR" = "1" ]; then
  exec startx
fi
EOF
  chown $ACTUAL_USER:$ACTUAL_USER "$USER_HOME/.bash_profile"
fi

# Enable and start the service
systemctl daemon-reload
systemctl enable streamyou.service
systemctl start streamyou.service

echo ""
echo "✅ Installation complete!"
echo ""
echo "╔═══════════════════════════════════════════════════════╗"
echo "║              Installation Summary                     ║"
echo "╠═══════════════════════════════════════════════════════╣"
echo "║ ✓ Kiosk mode configured                               ║"
echo "║ ✓ StreamYou service installed                         ║"
echo "║ ✓ Auto-login enabled                                  ║"
echo "║ ✓ Auto-start X configured                             ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""
echo "📝 Next steps:"
echo "   1. Reboot your Raspberry Pi: sudo reboot"
echo "   2. StreamYou will start automatically on boot"
echo "   3. Access via browser at: http://$(hostname).local:3000"
echo ""
echo "🔧 Useful commands:"
echo "   • Check service status:  systemctl status streamyou"
echo "   • View logs:             journalctl -u streamyou -f"
echo "   • Stop service:          sudo systemctl stop streamyou"
echo "   • Restart service:       sudo systemctl restart streamyou"
echo ""

read -p "Would you like to reboot now? (y/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo "🔄 Rebooting..."
  reboot
fi
