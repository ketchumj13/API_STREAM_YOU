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

# Function to check and fix DNS issues
check_dns() {
  echo "🔍 Checking DNS resolution..."
  
  if ! nslookup deb.debian.org &> /dev/null && ! nslookup archive.raspberrypi.org &> /dev/null; then
    echo "   ⚠️  DNS resolution issues detected"
    echo "   Attempting to fix DNS configuration..."
    
    # Backup existing resolv.conf
    if [ -f /etc/resolv.conf ]; then
      cp /etc/resolv.conf /etc/resolv.conf.backup
    fi
    
    # Add Google DNS servers
    cat > /etc/resolv.conf << EOF
# Temporary DNS fix for StreamYou installation
nameserver 8.8.8.8
nameserver 8.8.4.4
nameserver 1.1.1.1
EOF
    
    # Test again
    if nslookup deb.debian.org &> /dev/null; then
      echo "   ✓ DNS resolution fixed"
    else
      echo "   ⚠️  DNS issues persist, continuing anyway..."
    fi
  else
    echo "   ✓ DNS resolution working"
  fi
}

echo "📋 Installation Configuration:"
echo "   User: $ACTUAL_USER"
echo "   Home: $USER_HOME"
echo ""

# Check DNS first
check_dns
echo ""

# Network connectivity check
echo "🌐 Checking network connectivity..."
if ping -c 1 -W 5 8.8.8.8 &> /dev/null; then
  echo "   ✓ Network connection active"
elif ping -c 1 -W 5 1.1.1.1 &> /dev/null; then
  echo "   ✓ Network connection active"
else
  echo "   ⚠️  WARNING: No network connectivity detected"
  echo "   Package installation may fail. Check your WiFi/network connection."
  echo ""
  read -p "   Continue anyway? (y/N): " -n 1 -r
  echo ""
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "   Installation cancelled. Please configure network and try again."
    echo "   Tip: Run 'sudo ./scripts/raspberry-pi/configure-wifi.sh' to setup WiFi"
    exit 1
  fi
fi
echo ""

# Step 1: Update system
echo "📦 Step 1/7: Updating system packages..."
echo "   This may take a few minutes..."

# Update package lists with retry logic
echo "   Updating package lists..."
MAX_RETRIES=3
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
  if sudo apt update; then
    echo "   ✓ Package lists updated successfully"
    break
  else
    RETRY_COUNT=$((RETRY_COUNT + 1))
    if [ $RETRY_COUNT -lt $MAX_RETRIES ]; then
      echo "   ⚠️  Update failed, retrying ($RETRY_COUNT/$MAX_RETRIES)..."
      sleep 5
    else
      echo "   ⚠️  Update failed after $MAX_RETRIES attempts"
      echo "   Continuing with cached package lists..."
    fi
  fi
done

# Upgrade existing packages
echo "   Upgrading installed packages..."
if sudo apt upgrade -y; then
  echo "   ✓ System packages upgraded"
else
  echo "   ⚠️  Some packages may not have upgraded, continuing..."
fi

# Step 2: Install required packages
echo "📦 Step 2/7: Installing required packages..."
echo "   Installing X server and window manager..."

# Install packages one group at a time for better error handling
PACKAGES_TO_INSTALL=(
  "xserver-xorg xinit x11-xserver-utils"
  "matchbox-window-manager unclutter xdotool"
  "chromium-browser"
  "nodejs npm"
)

for PACKAGE_GROUP in "${PACKAGES_TO_INSTALL[@]}"; do
  echo "   Installing: $PACKAGE_GROUP"
  if sudo apt install -y $PACKAGE_GROUP; then
    echo "   ✓ Installed: $PACKAGE_GROUP"
  else
    echo "   ⚠️  Warning: Failed to install $PACKAGE_GROUP"
    echo "   You may need to install manually: sudo apt install $PACKAGE_GROUP"
  fi
done

# Step 3: Install Node.js LTS if needed
echo "📦 Step 3/7: Checking Node.js version..."

# Check if node is installed and get version
if command -v node &> /dev/null; then
  NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
  echo "   Current Node.js version: $(node --version)"
  
  if [ "$NODE_VERSION" -lt 18 ]; then
    echo "   Node.js 18+ required, installing..."
    
    # Try to install from NodeSource
    if curl -fsSL https://deb.nodesource.com/setup_18.x | sudo bash -; then
      sudo apt install -y nodejs
      echo "   ✓ Node.js 18 installed"
    else
      echo "   ⚠️  Failed to install Node.js 18 from NodeSource"
      echo "   Continuing with existing Node.js version"
    fi
  else
    echo "   ✓ Node.js version is sufficient"
  fi
else
  echo "   ⚠️  Node.js not found after installation"
  echo "   Attempting to install from default repositories..."
  sudo apt install -y nodejs npm || echo "   ⚠️  Manual Node.js installation may be required"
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
  
  # Install ALL dependencies (including devDependencies for build)
  echo "   Installing Node dependencies (including dev dependencies for build)..."
  if npm install; then
    echo "   ✓ Dependencies installed"
  else
    echo "   ✗ Failed to install dependencies"
    echo "   Please check your internet connection and try again"
    exit 1
  fi
  
  # Build the application
  echo "   Building application..."
  if npm run build; then
    echo "   ✓ Application built successfully"
  else
    echo "   ✗ Build failed"
    echo "   Check the error messages above"
    exit 1
  fi
  
  # Verify dist directory was created
  if [ ! -d "$INSTALL_DIR/dist" ]; then
    echo "   ✗ Build did not create dist directory"
    exit 1
  fi
  
  # Verify server.js exists
  if [ ! -f "$INSTALL_DIR/server.js" ]; then
    echo "   ✗ server.js not found"
    exit 1
  fi
  
  # Verify splash.html exists
  if [ ! -f "$INSTALL_DIR/splash.html" ]; then
    echo "   ⚠️  Warning: splash.html not found"
  fi
  
  echo "   ✓ All required files verified"
  
  # Remove devDependencies to save space (optional)
  echo "   Cleaning up development dependencies..."
  npm prune --production
  
else
  echo "   ✗ Error: Please run this script from the StreamYou project directory"
  echo "   The current directory should contain package.json"
  exit 1
fi

# Set correct permissions
echo "   Setting permissions..."
chown -R $ACTUAL_USER:$ACTUAL_USER "$INSTALL_DIR"
chmod +x "$INSTALL_DIR/server.js" 2>/dev/null || true

# Step 5: Create systemd service
echo "📝 Step 5/7: Creating systemd service..."
cat > /etc/systemd/system/streamyou.service << EOF
[Unit]
Description=StreamYou Kiosk Mode
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$ACTUAL_USER
WorkingDirectory=$INSTALL_DIR
Environment="NODE_ENV=production"
Environment="PORT=3000"
ExecStart=/usr/bin/node $INSTALL_DIR/server.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=streamyou

[Install]
WantedBy=multi-user.target
EOF

echo "   ✓ Systemd service created"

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
