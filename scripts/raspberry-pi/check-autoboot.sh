#!/bin/bash

###############################################################################
# StreamYou Auto-Boot Diagnostic Tool
# Checks what's configured and what's missing for kiosk auto-boot
###############################################################################

echo "======================================================================"
echo "StreamYou Auto-Boot Diagnostics"
echo "======================================================================"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_header() {
    echo -e "\n${BLUE}▶ $1${NC}"
    echo "----------------------------------------------------------------------"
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

print_info() {
    echo "  $1"
}

# Check 1: StreamYou Service
print_header "1. StreamYou Service Status"

if systemctl is-active --quiet streamyou; then
    print_success "StreamYou service is RUNNING"
    print_info "URL: http://localhost:3000"
else
    print_error "StreamYou service is NOT running"
    print_info "Start it with: sudo systemctl start streamyou"
fi

if systemctl is-enabled --quiet streamyou; then
    print_success "StreamYou service is ENABLED (starts on boot)"
else
    print_error "StreamYou service is NOT enabled"
    print_info "Enable it with: sudo systemctl enable streamyou"
fi

# Check 2: Auto-Login Configuration
print_header "2. Auto-Login Configuration"

AUTOLOGIN_FILE="/etc/systemd/system/getty@tty1.service.d/autologin.conf"
if [ -f "$AUTOLOGIN_FILE" ]; then
    print_success "Auto-login configuration file exists"
    
    if grep -q "autologin" "$AUTOLOGIN_FILE"; then
        USERNAME=$(grep "autologin" "$AUTOLOGIN_FILE" | grep -oP "autologin \K\w+")
        print_success "Auto-login configured for user: $USERNAME"
    else
        print_error "Auto-login file exists but not configured properly"
    fi
else
    print_error "Auto-login NOT configured"
    print_info "File missing: $AUTOLOGIN_FILE"
fi

# Check 3: Bash Profile / Auto-Start X
print_header "3. X Session Auto-Start"

BASH_PROFILE="$HOME/.bash_profile"
PROFILE="$HOME/.profile"
BASHRC="$HOME/.bashrc"

found_autostart=false

for file in "$BASH_PROFILE" "$PROFILE" "$BASHRC"; do
    if [ -f "$file" ]; then
        if grep -q "streamyou-kiosk\|startx" "$file"; then
            print_success "Auto-start X found in: $(basename $file)"
            found_autostart=true
            print_info "$(grep -n "streamyou\|startx" "$file" | head -1)"
        fi
    fi
done

if [ "$found_autostart" = false ]; then
    print_error "X session auto-start NOT configured"
    print_info "Missing auto-start in .bash_profile, .profile, or .bashrc"
fi

# Check 4: Kiosk Launcher Script
print_header "4. Kiosk Launcher Script"

KIOSK_SCRIPT="/usr/local/bin/streamyou-kiosk"
if [ -f "$KIOSK_SCRIPT" ]; then
    print_success "Kiosk launcher script exists"
    
    if [ -x "$KIOSK_SCRIPT" ]; then
        print_success "Script is executable"
    else
        print_error "Script exists but is NOT executable"
        print_info "Fix with: sudo chmod +x $KIOSK_SCRIPT"
    fi
else
    print_error "Kiosk launcher script NOT found: $KIOSK_SCRIPT"
fi

# Check 5: X Server Packages
print_header "5. X Server and Window Manager"

PACKAGES=("xserver-xorg" "xinit" "matchbox-window-manager" "chromium-browser" "unclutter")

for pkg in "${PACKAGES[@]}"; do
    if dpkg -l | grep -q "^ii  $pkg"; then
        print_success "$pkg is installed"
    else
        print_warning "$pkg is NOT installed"
    fi
done

# Check 6: Current Desktop Environment
print_header "6. Desktop Environment Check"

if [ -n "$DISPLAY" ]; then
    print_info "Currently running in X session: $DISPLAY"
    
    if pgrep -x "lxsession" > /dev/null; then
        print_warning "LXDE desktop is running (normal Raspbian desktop)"
    fi
    
    if pgrep -x "chromium-browser" > /dev/null; then
        print_success "Chromium is running"
    else
        print_info "Chromium is NOT currently running"
    fi
else
    print_info "Not currently in an X session (console mode)"
fi

# Check 7: What happens on login
print_header "7. Login Behavior Analysis"

echo "When you boot:"
echo ""

if [ ! -f "$AUTOLOGIN_FILE" ]; then
    echo "  1. ✗ You see login prompt (no auto-login)"
    echo "  2. → You have to manually log in"
    echo "  3. → Desktop loads (normal Raspbian)"
    echo ""
    echo "PROBLEM: Auto-login not configured"
else
    echo "  1. ✓ Auto-login should work"
fi

if [ "$found_autostart" = false ]; then
    echo "  2. ✗ X session NOT auto-started"
    echo "  3. → Default desktop environment loads"
    echo ""
    echo "PROBLEM: Kiosk mode not auto-starting"
else
    echo "  2. ✓ X session should auto-start"
fi

if [ ! -f "$KIOSK_SCRIPT" ]; then
    echo "  3. ✗ Kiosk launcher missing"
    echo ""
    echo "PROBLEM: No kiosk script to run"
else
    echo "  3. ✓ Kiosk launcher exists"
fi

# Summary
print_header "8. Summary & Next Steps"

echo ""
ISSUES=0

if ! systemctl is-enabled --quiet streamyou 2>/dev/null; then
    echo "❌ ISSUE 1: StreamYou service not enabled"
    echo "   Fix: sudo systemctl enable streamyou"
    echo ""
    ((ISSUES++))
fi

if [ ! -f "$AUTOLOGIN_FILE" ]; then
    echo "❌ ISSUE 2: Auto-login not configured"
    echo "   Fix: Run the setup script in the next section"
    echo ""
    ((ISSUES++))
fi

if [ "$found_autostart" = false ]; then
    echo "❌ ISSUE 3: X session auto-start not configured"
    echo "   Fix: Run the setup script in the next section"
    echo ""
    ((ISSUES++))
fi

if [ ! -f "$KIOSK_SCRIPT" ]; then
    echo "❌ ISSUE 4: Kiosk launcher script missing"
    echo "   Fix: Run the setup script in the next section"
    echo ""
    ((ISSUES++))
fi

if [ $ISSUES -eq 0 ]; then
    echo "✅ Everything looks configured correctly!"
    echo ""
    echo "If it's still not auto-booting, try:"
    echo "  1. sudo reboot"
    echo "  2. Check logs: sudo journalctl -u streamyou"
    echo "  3. Test manually: /usr/local/bin/streamyou-kiosk"
else
    echo "Found $ISSUES issue(s) preventing auto-boot."
    echo ""
    echo "To fix all issues automatically, run:"
    echo "  sudo ./scripts/raspberry-pi/setup-autoboot.sh"
    echo ""
    echo "Or see the manual instructions in the guide."
fi

echo ""
echo "======================================================================"
