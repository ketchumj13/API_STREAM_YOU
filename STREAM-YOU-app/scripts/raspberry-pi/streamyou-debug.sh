#!/bin/bash

###############################################################################
# StreamYou - Complete Debug and Diagnostic Tool
# One script to diagnose all issues
###############################################################################

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_header() {
    echo -e "\n${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║  $1${NC}"
    echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}\n"
}

print_success() { echo -e "${GREEN}✓${NC} $1"; }
print_error() { echo -e "${RED}✗${NC} $1"; }
print_warning() { echo -e "${YELLOW}!${NC} $1"; }
print_info() { echo "  $1"; }

ISSUES=0

print_header "StreamYou Complete Diagnostic Tool"

# 1. System Information
print_header "1. System Information"

echo "Hostname: $(hostname)"
echo "OS: $(cat /etc/os-release | grep PRETTY_NAME | cut -d'"' -f2)"
echo "Kernel: $(uname -r)"
echo "Architecture: $(uname -m)"
if command -v vcgencmd &>/dev/null; then
    echo "Temperature: $(vcgencmd measure_temp 2>/dev/null || echo 'N/A')"
    echo "GPU Memory: $(vcgencmd get_mem gpu 2>/dev/null || echo 'N/A')"
fi
echo ""

# 2. Network & DNS
print_header "2. Network & DNS Status"

if ping -c 1 8.8.8.8 &>/dev/null; then
    print_success "Internet connectivity OK"
else
    print_error "No internet connectivity"
    ((ISSUES++))
fi

if nslookup deb.debian.org &>/dev/null; then
    print_success "DNS resolution working"
else
    print_error "DNS resolution failed"
    print_info "Fix: Add to /etc/resolv.conf: nameserver 8.8.8.8"
    ((ISSUES++))
fi

if command -v iwconfig &>/dev/null; then
    if iwconfig 2>/dev/null | grep -q "ESSID"; then
        SSID=$(iwconfig 2>/dev/null | grep ESSID | cut -d'"' -f2)
        print_success "WiFi connected to: $SSID"
    fi
fi
echo ""

# 3. StreamYou Service
print_header "3. StreamYou Service Status"

if systemctl is-active --quiet streamyou; then
    print_success "Service is RUNNING"
else
    print_error "Service is NOT running"
    print_info "Start: sudo systemctl start streamyou"
    ((ISSUES++))
fi

if systemctl is-enabled --quiet streamyou; then
    print_success "Service is ENABLED (auto-starts on boot)"
else
    print_error "Service is NOT enabled"
    print_info "Enable: sudo systemctl enable streamyou"
    ((ISSUES++))
fi

if curl -s -f http://localhost:3000 > /dev/null 2>&1; then
    print_success "StreamYou responding on http://localhost:3000"
else
    print_error "StreamYou NOT responding on port 3000"
    print_info "Check logs: sudo journalctl -u streamyou -n 50"
    ((ISSUES++))
fi

echo ""
echo "Service Details:"
systemctl status streamyou --no-pager -l | head -15
echo ""

# 4. Installation Directory
print_header "4. Installation Check"

INSTALL_DIR="/opt/streamyou"

if [ -d "$INSTALL_DIR" ]; then
    print_success "Installation directory exists: $INSTALL_DIR"
    
    [ -f "$INSTALL_DIR/server.js" ] && print_success "server.js found" || { print_error "server.js NOT found"; ((ISSUES++)); }
    [ -f "$INSTALL_DIR/package.json" ] && print_success "package.json found" || { print_error "package.json NOT found"; ((ISSUES++)); }
    [ -d "$INSTALL_DIR/dist" ] && print_success "dist directory found" || { print_error "dist NOT found - run: cd /opt/streamyou && npm run build"; ((ISSUES++)); }
    [ -f "$INSTALL_DIR/dist/index.html" ] && print_success "dist/index.html found" || { print_error "dist/index.html NOT found"; ((ISSUES++)); }
    [ -d "$INSTALL_DIR/node_modules" ] && print_success "node_modules found" || { print_error "node_modules NOT found - run: cd /opt/streamyou && npm install"; ((ISSUES++)); }
    [ -d "$INSTALL_DIR/node_modules/express" ] && print_success "Express module installed" || { print_error "Express NOT installed"; ((ISSUES++)); }
    [ -f "$INSTALL_DIR/splash.html" ] && print_success "splash.html found" || print_warning "splash.html NOT found"
    
else
    print_error "Installation directory NOT found: $INSTALL_DIR"
    ((ISSUES++))
fi
echo ""

# 5. Node.js
print_header "5. Node.js Configuration"

if command -v node &>/dev/null; then
    NODE_VERSION=$(node --version)
    print_success "Node.js installed: $NODE_VERSION"
    
    NODE_MAJOR=$(echo $NODE_VERSION | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_MAJOR" -ge 18 ]; then
        print_success "Node.js version OK (18+)"
    else
        print_warning "Node.js version < 18, upgrade recommended"
        print_info "Upgrade: curl -fsSL https://deb.nodesource.com/setup_18.x | sudo bash -"
    fi
    
    echo "  Node path: $(which node)"
else
    print_error "Node.js NOT installed"
    ((ISSUES++))
fi

if command -v npm &>/dev/null; then
    print_success "npm installed: $(npm --version)"
else
    print_error "npm NOT installed"
    ((ISSUES++))
fi
echo ""

# 6. Chromium
print_header "6. Chromium Configuration"

CHROMIUM_CMD=""
for cmd in chromium chromium-browser google-chrome chrome; do
    if command -v "$cmd" &>/dev/null; then
        CHROMIUM_CMD="$cmd"
        print_success "Chromium found: $cmd at $(which $cmd)"
        VERSION=$($cmd --version 2>/dev/null || echo "Unknown")
        print_info "Version: $VERSION"
        break
    fi
done

if [ -z "$CHROMIUM_CMD" ]; then
    print_error "Chromium NOT installed"
    print_info "Install: sudo apt install -y chromium"
    ((ISSUES++))
fi
echo ""

# 7. X Server Packages
print_header "7. X Server & Window Manager"

REQUIRED_PACKAGES=("xserver-xorg" "xinit" "matchbox-window-manager" "unclutter")

for pkg in "${REQUIRED_PACKAGES[@]}"; do
    if dpkg -l | grep -q "^ii  $pkg"; then
        print_success "$pkg installed"
    else
        print_error "$pkg NOT installed"
        print_info "Install: sudo apt install -y $pkg"
        ((ISSUES++))
    fi
done
echo ""

# 8. Auto-Boot Configuration
print_header "8. Auto-Boot Configuration"

AUTOLOGIN_FILE="/etc/systemd/system/getty@tty1.service.d/autologin.conf"
if [ -f "$AUTOLOGIN_FILE" ]; then
    print_success "Auto-login configured"
    if grep -q "autologin" "$AUTOLOGIN_FILE"; then
        USERNAME=$(grep "autologin" "$AUTOLOGIN_FILE" | grep -oP "autologin \K\w+" || echo "unknown")
        print_info "Auto-login user: $USERNAME"
    fi
else
    print_error "Auto-login NOT configured"
    print_info "Fix: Run sudo ./streamyou-install.sh"
    ((ISSUES++))
fi

BASH_PROFILE="$HOME/.bash_profile"
if [ -f "$BASH_PROFILE" ]; then
    if grep -q "streamyou-kiosk\|startx" "$BASH_PROFILE"; then
        print_success "X auto-start configured in .bash_profile"
    else
        print_error ".bash_profile exists but no auto-start configured"
        ((ISSUES++))
    fi
else
    print_error ".bash_profile NOT found"
    print_info "Fix: Run sudo ./streamyou-install.sh"
    ((ISSUES++))
fi

KIOSK_SCRIPT="/usr/local/bin/streamyou-kiosk"
if [ -f "$KIOSK_SCRIPT" ]; then
    print_success "Kiosk launcher exists"
    [ -x "$KIOSK_SCRIPT" ] && print_success "Kiosk launcher is executable" || { print_error "Kiosk launcher NOT executable"; ((ISSUES++)); }
else
    print_error "Kiosk launcher NOT found"
    print_info "Fix: Run sudo ./streamyou-install.sh"
    ((ISSUES++))
fi

BOOT_TARGET=$(systemctl get-default)
print_info "Boot target: $BOOT_TARGET"
echo ""

# 9. Port Check
print_header "9. Port Availability"

if lsof -i :3000 &>/dev/null 2>&1; then
    print_info "Port 3000 in use by:"
    lsof -i :3000 2>/dev/null | grep LISTEN
else
    print_warning "Port 3000 not in use (service may not be running)"
fi
echo ""

# 10. Running Processes
print_header "10. Running Processes"

if [ -n "$DISPLAY" ]; then
    print_info "Current DISPLAY: $DISPLAY"
fi

if pgrep -x "X" > /dev/null; then
    print_success "X server is running"
    ps aux | grep -E "X|Xorg" | grep -v grep
else
    print_info "X server NOT running (normal if in console mode)"
fi

if pgrep -f "$CHROMIUM_CMD" > /dev/null 2>&1; then
    print_success "Chromium is running"
else
    print_info "Chromium NOT running"
fi

if pgrep -x "matchbox" > /dev/null; then
    print_success "Matchbox window manager running"
else
    print_info "Matchbox NOT running"
fi
echo ""

# 11. Logs
print_header "11. Recent Logs"

echo "StreamYou Service Logs (last 20 lines):"
echo "----------------------------------------"
sudo journalctl -u streamyou -n 20 --no-pager 2>/dev/null || echo "No service logs available"
echo ""

if [ -f "/tmp/streamyou-kiosk.log" ]; then
    echo "Kiosk Launcher Log (last 20 lines):"
    echo "------------------------------------"
    tail -20 /tmp/streamyou-kiosk.log
    echo ""
fi

if [ -f "$HOME/.local/share/xorg/Xorg.0.log" ]; then
    echo "X Server Errors:"
    echo "----------------"
    grep -E "EE|WW" "$HOME/.local/share/xorg/Xorg.0.log" | tail -10 || echo "No X server errors"
    echo ""
fi

# 12. Summary
print_header "12. Diagnostic Summary"

if [ $ISSUES -eq 0 ]; then
    echo -e "${GREEN}✅ No issues found! StreamYou should be working correctly.${NC}"
    echo ""
    echo "If you're still having problems:"
    echo "  1. Check logs: sudo journalctl -u streamyou -f"
    echo "  2. Test manually: curl http://localhost:3000"
    echo "  3. Reboot: sudo reboot"
else
    echo -e "${RED}❌ Found $ISSUES issue(s) that need attention${NC}"
    echo ""
    echo "Common fixes:"
    echo ""
    echo "  1. Reinstall StreamYou:"
    echo "     cd ~/API_STREAM_YOU && sudo ./scripts/raspberry-pi/streamyou-install.sh"
    echo ""
    echo "  2. If service not running:"
    echo "     sudo systemctl restart streamyou"
    echo "     sudo journalctl -u streamyou -n 50"
    echo ""
    echo "  3. If dist directory missing:"
    echo "     cd /opt/streamyou && npm install && npm run build"
    echo ""
    echo "  4. If auto-boot not working:"
    echo "     Check .bash_profile: cat ~/.bash_profile"
    echo "     Check auto-login: cat /etc/systemd/system/getty@tty1.service.d/autologin.conf"
    echo ""
    echo "  5. For complete debugging guide:"
    echo "     See DEBUG.md in the project root"
fi

echo ""
echo "════════════════════════════════════════════════════════"
echo ""
echo "Log files locations:"
echo "  - Service: sudo journalctl -u streamyou"
echo "  - Kiosk: /tmp/streamyou-kiosk.log"
echo "  - Chromium: /tmp/chromium.log"
echo "  - X Server: ~/.local/share/xorg/Xorg.0.log"
echo ""
echo "Useful commands:"
echo "  - Restart service: sudo systemctl restart streamyou"
echo "  - View live logs: sudo journalctl -u streamyou -f"
echo "  - Test kiosk: /usr/local/bin/streamyou-kiosk"
echo "  - Switch to console: Ctrl+Alt+F2"
echo "  - Switch to kiosk: Ctrl+Alt+F1"
echo ""
echo "════════════════════════════════════════════════════════"
