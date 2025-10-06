#!/bin/bash

###############################################################################
# StreamYou - Complete Installation Script for Raspberry Pi
# One script to install and configure everything
###############################################################################

set -e  # Exit on error

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_header() {
    echo -e "\n${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║  $1${NC}"
    echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}\n"
}

print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}!${NC} $1"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
   echo -e "${RED}Please run as root: sudo $0${NC}"
   exit 1
fi

# Get actual user
ACTUAL_USER="${SUDO_USER:-$USER}"
if [ "$ACTUAL_USER" = "root" ]; then
    ACTUAL_USER="pi"
fi
USER_HOME=$(eval echo ~$ACTUAL_USER)

print_header "StreamYou Complete Installation for Raspberry Pi"

echo "Installation Configuration:"
echo "  User: $ACTUAL_USER"
echo "  Home: $USER_HOME"
echo "  Install Dir: /opt/streamyou"
echo ""
read -p "Press Enter to continue or Ctrl+C to cancel..."
echo ""

# Step 1: DNS and Network Check
print_header "Step 1: Network & DNS Configuration"

check_dns() {
    if ! nslookup deb.debian.org &>/dev/null; then
        print_warning "DNS resolution issue detected, fixing..."
        cp /etc/resolv.conf /etc/resolv.conf.backup 2>/dev/null || true
        echo "nameserver 8.8.8.8" > /etc/resolv.conf
        echo "nameserver 8.8.4.4" >> /etc/resolv.conf
        echo "nameserver 1.1.1.1" >> /etc/resolv.conf
        print_success "DNS configured with Google/Cloudflare servers"
    else
        print_success "DNS is working"
    fi
}

check_network() {
    if ! ping -c 1 8.8.8.8 &>/dev/null && ! ping -c 1 1.1.1.1 &>/dev/null; then
        print_error "No network connectivity detected"
        echo ""
        echo "Please configure WiFi first:"
        echo "  sudo $(dirname "$0")/configure-wifi.sh"
        echo ""
        read -p "Continue anyway? [y/N]: " -n 1 -r
        echo ""
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    else
        print_success "Network connectivity OK"
    fi
}

check_dns
check_network

# Step 2: Update System
print_header "Step 2: System Update"

echo "Updating package lists (this may take a moment)..."
for i in {1..3}; do
    if apt update; then
        print_success "Package lists updated"
        break
    else
        print_warning "Attempt $i/3 failed, retrying in 5 seconds..."
        sleep 5
    fi
done

# Step 3: Install Packages
print_header "Step 3: Installing Required Packages"

PACKAGES=(
    "xserver-xorg xinit x11-xserver-utils"
    "matchbox-window-manager unclutter xdotool"
    "chromium"
    "nodejs npm"
)

for package_group in "${PACKAGES[@]}"; do
    echo "Installing: $package_group"
    if apt install -y $package_group; then
        print_success "Installed: $package_group"
    else
        print_warning "Failed to install: $package_group (continuing...)"
    fi
done

# Step 4: Check Node.js Version
print_header "Step 4: Node.js Configuration"

if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    print_success "Node.js version: $(node --version)"
    
    if [ "$NODE_VERSION" -lt 18 ]; then
        print_warning "Node.js 18+ required, upgrading..."
        if curl -fsSL https://deb.nodesource.com/setup_18.x | bash -; then
            apt install -y nodejs
            print_success "Node.js 18 installed"
        else
            print_warning "NodeSource installation failed, using existing version"
        fi
    fi
else
    print_error "Node.js not installed after package installation"
    exit 1
fi

# Step 5: Install StreamYou Application
print_header "Step 5: Installing StreamYou Application"

INSTALL_DIR="/opt/streamyou"
mkdir -p "$INSTALL_DIR"

if [ -f "package.json" ]; then
    print_success "Found package.json in current directory"
    echo "Copying application files..."
    cp -r ./* "$INSTALL_DIR/" 2>/dev/null || true
    cp -r ./.* "$INSTALL_DIR/" 2>/dev/null || true
    
    cd "$INSTALL_DIR"
    
    echo "Installing dependencies..."
    if npm install; then
        print_success "Dependencies installed"
    else
        print_error "Failed to install dependencies"
        exit 1
    fi
    
    echo "Building application..."
    if npm run build; then
        print_success "Application built successfully"
    else
        print_error "Build failed"
        exit 1
    fi
    
    # Verify build
    if [ ! -d "$INSTALL_DIR/dist" ]; then
        print_error "Build did not create dist directory"
        exit 1
    fi
    
    if [ ! -f "$INSTALL_DIR/server.js" ]; then
        print_error "server.js not found"
        exit 1
    fi
    
    print_success "Application installed and built"
    
    # Clean up dev dependencies
    echo "Cleaning up development dependencies..."
    npm prune --production
    
else
    print_error "package.json not found. Please run from StreamYou project directory"
    exit 1
fi

chown -R $ACTUAL_USER:$ACTUAL_USER "$INSTALL_DIR"

# Step 6: Create Systemd Service
print_header "Step 6: Creating Systemd Service"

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

systemctl daemon-reload
systemctl enable streamyou
systemctl start streamyou

print_success "Systemd service created and started"

# Step 7: Create Kiosk Launcher
print_header "Step 7: Creating Kiosk Launcher"

cat > /usr/local/bin/streamyou-kiosk << 'EOF'
#!/bin/bash

exec 2>&1 | tee -a /tmp/streamyou-kiosk.log
echo "=== StreamYou Kiosk Starting - $(date) ==="

export DISPLAY=:0
echo "Display set to :0"

# Wait for X server
sleep 8
RETRIES=0
while ! xset q &>/dev/null && [ $RETRIES -lt 30 ]; do
    echo "Waiting for X server... ($RETRIES/30)"
    sleep 1
    RETRIES=$((RETRIES + 1))
done

if ! xset q &>/dev/null; then
    echo "ERROR: X server failed to start"
    exit 1
fi

# Wait for StreamYou service
RETRIES=0
while ! curl -s -f http://localhost:3000 > /dev/null 2>&1 && [ $RETRIES -lt 60 ]; do
    echo "Waiting for StreamYou... ($RETRIES/60)"
    sleep 1
    RETRIES=$((RETRIES + 1))
done

if ! curl -s -f http://localhost:3000 > /dev/null 2>&1; then
    echo "ERROR: StreamYou service not responding"
    exit 1
fi

# Configure display
xset s off 2>/dev/null
xset s noblank 2>/dev/null
unclutter -idle 0.1 -root &

# Find Chromium command
CHROMIUM_CMD=""
for cmd in chromium chromium-browser google-chrome chrome; do
    if command -v "$cmd" &> /dev/null; then
        CHROMIUM_CMD="$cmd"
        break
    fi
done

if [ -z "$CHROMIUM_CMD" ]; then
    echo "ERROR: Chromium not found"
    exit 1
fi

# Clean up
killall $CHROMIUM_CMD 2>/dev/null
sleep 3
rm -f ~/.config/chromium/SingletonLock 2>/dev/null

# Start Chromium
$CHROMIUM_CMD \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --no-first-run \
  --disable-session-crashed-bubble \
  --password-store=basic \
  --incognito \
  http://localhost:3000 &

# Start window manager
matchbox-window-manager -use_titlebar no &

wait
EOF

chmod +x /usr/local/bin/streamyou-kiosk
print_success "Kiosk launcher created"

# Step 8: Configure Auto-Boot
print_header "Step 8: Configuring Auto-Boot"

echo "Configuring auto-login..."
AUTOLOGIN_DIR="/etc/systemd/system/getty@tty1.service.d"
mkdir -p "$AUTOLOGIN_DIR"

cat > "$AUTOLOGIN_DIR/autologin.conf" << EOF
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin $ACTUAL_USER --noclear %I \$TERM
EOF

print_success "Auto-login configured"

echo "Configuring X auto-start..."
cat > "$USER_HOME/.bash_profile" << 'EOF'
# StreamYou Kiosk Auto-Start
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  startx /usr/local/bin/streamyou-kiosk -- -nocursor vt$XDG_VTNR
fi
EOF

chown $ACTUAL_USER:$ACTUAL_USER "$USER_HOME/.bash_profile"
print_success "X auto-start configured"

# Ask about boot target
if systemctl get-default | grep -q graphical; then
    echo ""
    read -p "Switch to console boot (recommended)? [Y/n]: " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Nn]$ ]]; then
        systemctl set-default multi-user.target
        print_success "Switched to console boot target"
    fi
fi

# Step 9: Optional Components
print_header "Step 9: Optional Components"

echo ""
read -p "Install controller/remote support? [y/N]: " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    if [ -f "$(dirname "$0")/setup-controllers.sh" ]; then
        bash "$(dirname "$0")/setup-controllers.sh"
    else
        print_warning "Controller setup script not found"
    fi
fi

echo ""
read -p "Configure WiFi now? [y/N]: " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    if [ -f "$(dirname "$0")/configure-wifi.sh" ]; then
        bash "$(dirname "$0")/configure-wifi.sh"
    else
        print_warning "WiFi configuration script not found"
    fi
fi

# Installation Complete
print_header "Installation Complete!"

echo ""
echo "✅ StreamYou has been successfully installed!"
echo ""
echo "What was configured:"
echo "  ✓ StreamYou service running on http://localhost:3000"
echo "  ✓ Auto-login as $ACTUAL_USER"
echo "  ✓ Auto-start in kiosk mode"
echo "  ✓ Chromium browser in fullscreen"
echo ""
echo "Next steps:"
echo ""
echo "  1. Test the service:"
echo "     curl http://localhost:3000"
echo ""
echo "  2. Reboot to see kiosk mode:"
echo "     sudo reboot"
echo ""
echo "  3. To access console from kiosk mode:"
echo "     Press Ctrl+Alt+F2"
echo ""
echo "  4. To return to desktop mode:"
echo "     mv ~/.bash_profile ~/.bash_profile.disabled"
echo "     sudo systemctl set-default graphical.target"
echo "     sudo reboot"
echo ""
echo "Logs and debugging:"
echo "  - Service logs: sudo journalctl -u streamyou -f"
echo "  - Kiosk logs: cat /tmp/streamyou-kiosk.log"
echo "  - Debug tool: sudo $(dirname "$0")/streamyou-debug.sh"
echo ""
echo "════════════════════════════════════════════════════════"
echo ""

read -p "Reboot now? [y/N]: " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Rebooting in 3 seconds..."
    sleep 3
    reboot
fi
