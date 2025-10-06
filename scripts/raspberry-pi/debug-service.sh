#!/bin/bash

###############################################################################
# StreamYou Service Debug Tool
# Helps diagnose why the StreamYou service is not starting
###############################################################################

echo "======================================================================"
echo "StreamYou Service Debugging Tool"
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

# Check 1: Service Status
print_header "1. Service Status"
if systemctl is-active --quiet streamyou; then
    print_success "Service is running"
else
    print_error "Service is NOT running"
fi

if systemctl is-enabled --quiet streamyou; then
    print_success "Service is enabled (will start on boot)"
else
    print_warning "Service is NOT enabled"
fi

echo ""
systemctl status streamyou --no-pager -l

# Check 2: Installation Directory
print_header "2. Installation Directory Check"
INSTALL_DIR="/opt/streamyou"

if [ -d "$INSTALL_DIR" ]; then
    print_success "Installation directory exists: $INSTALL_DIR"
    
    # Check key files
    if [ -f "$INSTALL_DIR/server.js" ]; then
        print_success "server.js found"
    else
        print_error "server.js NOT found"
    fi
    
    if [ -f "$INSTALL_DIR/package.json" ]; then
        print_success "package.json found"
    else
        print_error "package.json NOT found"
    fi
    
    if [ -d "$INSTALL_DIR/dist" ]; then
        print_success "dist directory found"
        
        if [ -f "$INSTALL_DIR/dist/index.html" ]; then
            print_success "dist/index.html found"
        else
            print_error "dist/index.html NOT found (build may have failed)"
        fi
    else
        print_error "dist directory NOT found (application was not built)"
    fi
    
    if [ -d "$INSTALL_DIR/node_modules" ]; then
        print_success "node_modules directory found"
        
        # Check for Express
        if [ -d "$INSTALL_DIR/node_modules/express" ]; then
            print_success "Express module installed"
        else
            print_error "Express module NOT installed"
        fi
    else
        print_error "node_modules directory NOT found (npm install was not run)"
    fi
    
    if [ -f "$INSTALL_DIR/splash.html" ]; then
        print_success "splash.html found"
    else
        print_warning "splash.html NOT found (splash screen won't work)"
    fi
    
else
    print_error "Installation directory does NOT exist: $INSTALL_DIR"
fi

# Check 3: Node.js
print_header "3. Node.js Configuration"

if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    print_success "Node.js is installed: $NODE_VERSION"
    
    NODE_MAJOR=$(echo $NODE_VERSION | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_MAJOR" -ge 18 ]; then
        print_success "Node.js version is sufficient (18+)"
    else
        print_warning "Node.js version is old (< 18). Upgrade recommended."
    fi
    
    echo "   Node path: $(which node)"
else
    print_error "Node.js is NOT installed"
fi

if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    print_success "npm is installed: $NPM_VERSION"
else
    print_error "npm is NOT installed"
fi

# Check 4: Port Availability
print_header "4. Port Check"

PORT=3000
if sudo lsof -i :$PORT &> /dev/null; then
    print_warning "Port $PORT is already in use:"
    sudo lsof -i :$PORT
else
    print_success "Port $PORT is available"
fi

# Check 5: Permissions
print_header "5. File Permissions"

if [ -d "$INSTALL_DIR" ]; then
    INSTALL_OWNER=$(stat -c '%U' "$INSTALL_DIR" 2>/dev/null || stat -f '%Su' "$INSTALL_DIR")
    echo "   Installation directory owner: $INSTALL_OWNER"
    
    if [ -f "$INSTALL_DIR/server.js" ]; then
        SERVER_PERMS=$(stat -c '%a' "$INSTALL_DIR/server.js" 2>/dev/null || stat -f '%A' "$INSTALL_DIR/server.js")
        echo "   server.js permissions: $SERVER_PERMS"
    fi
fi

# Check 6: Service Logs
print_header "6. Recent Service Logs (last 50 lines)"
sudo journalctl -u streamyou -n 50 --no-pager

# Check 7: Try to run manually
print_header "7. Manual Test"
echo "Attempting to run server.js manually to see detailed errors..."
echo ""

if [ -d "$INSTALL_DIR" ] && [ -f "$INSTALL_DIR/server.js" ]; then
    echo "Running: cd $INSTALL_DIR && node server.js"
    echo ""
    
    cd "$INSTALL_DIR"
    timeout 5s node server.js 2>&1 || true
    
    echo ""
    echo "If you see errors above, those are preventing the service from starting."
else
    print_error "Cannot run manual test - files are missing"
fi

# Summary and Recommendations
print_header "8. Summary & Recommendations"

echo ""
echo "Common fixes:"
echo ""
echo "1. If 'dist directory NOT found':"
echo "   cd $INSTALL_DIR && npm run build"
echo ""
echo "2. If 'node_modules NOT found':"
echo "   cd $INSTALL_DIR && npm install"
echo ""
echo "3. If 'Express module NOT installed':"
echo "   cd $INSTALL_DIR && npm install express"
echo ""
echo "4. If permission errors:"
echo "   sudo chown -R pi:pi $INSTALL_DIR"
echo ""
echo "5. If port 3000 is in use:"
echo "   sudo lsof -i :3000"
echo "   Kill the process or change PORT in service file"
echo ""
echo "6. To view live logs:"
echo "   sudo journalctl -u streamyou -f"
echo ""
echo "7. To restart service:"
echo "   sudo systemctl restart streamyou"
echo ""
echo "8. To re-run installation:"
echo "   cd ~/API_STREAM_YOU"
echo "   sudo ./scripts/raspberry-pi/install-kiosk.sh"
echo ""
echo "======================================================================"
