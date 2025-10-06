#!/bin/bash

###############################################################################
# Script Validation Tool
# Verifies that all Raspberry Pi scripts are Linux-compatible
###############################################################################

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ERRORS=0
WARNINGS=0

echo "======================================================================"
echo "StreamYou Raspberry Pi Script Validator"
echo "======================================================================"
echo ""

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
    ((ERRORS++))
}

print_warning() {
    echo -e "${YELLOW}!${NC} $1"
    ((WARNINGS++))
}

print_info() {
    echo "  $1"
}

echo "Checking scripts in: $SCRIPT_DIR"
echo ""

# Check 1: Verify all .sh files have correct shebang
echo "1. Checking shebang lines..."
for script in "$SCRIPT_DIR"/*.sh; do
    if [ -f "$script" ]; then
        filename=$(basename "$script")
        first_line=$(head -n 1 "$script")
        
        if [[ "$first_line" == "#!/bin/bash" ]] || [[ "$first_line" == "#!/usr/bin/env bash" ]]; then
            print_success "$filename has correct shebang"
        else
            print_error "$filename has incorrect shebang: $first_line"
        fi
    fi
done
echo ""

# Check 2: Verify executable permissions
echo "2. Checking executable permissions..."
for script in "$SCRIPT_DIR"/*.sh; do
    if [ -f "$script" ]; then
        filename=$(basename "$script")
        
        if [ -x "$script" ]; then
            print_success "$filename is executable"
        else
            print_error "$filename is not executable (run: chmod +x $script)"
        fi
    fi
done
echo ""

# Check 3: Check for DOS line endings (CRLF)
echo "3. Checking line endings (should be Unix/LF, not DOS/CRLF)..."
for script in "$SCRIPT_DIR"/*.sh; do
    if [ -f "$script" ]; then
        filename=$(basename "$script")
        
        # Check for carriage return characters
        if grep -q $'\r' "$script"; then
            print_error "$filename has DOS (CRLF) line endings - run: dos2unix $script"
        else
            print_success "$filename has Unix (LF) line endings"
        fi
    fi
done
echo ""

# Check 4: Check for macOS-specific commands
echo "4. Checking for macOS-specific commands..."
MACOS_COMMANDS=("open" "pbcopy" "pbpaste" "osascript" "launchctl" "brew")

for script in "$SCRIPT_DIR"/*.sh; do
    if [ -f "$script" ]; then
        filename=$(basename "$script")
        
        # Skip validation script itself
        if [[ "$filename" == "validate-scripts.sh" ]]; then
            print_info "$filename (validation script - skipped)"
            continue
        fi
        
        found_macos=false
        
        for cmd in "${MACOS_COMMANDS[@]}"; do
            if grep -q "\b$cmd\b" "$script"; then
                print_warning "$filename contains macOS command: $cmd"
                found_macos=true
            fi
        done
        
        if [ "$found_macos" = false ]; then
            print_success "$filename has no macOS-specific commands"
        fi
    fi
done
echo ""

# Check 5: Verify required Linux commands are used
echo "5. Checking for required Linux commands..."
LINUX_COMMANDS=("apt" "systemctl" "chmod" "chown")

for script in "$SCRIPT_DIR"/*.sh; do
    if [ -f "$script" ]; then
        filename=$(basename "$script")
        
        # Skip validation script itself
        if [[ "$filename" == "validate-scripts.sh" ]]; then
            continue
        fi
        
        found_linux=false
        for cmd in "${LINUX_COMMANDS[@]}"; do
            if grep -q "\b$cmd\b" "$script"; then
                found_linux=true
                break
            fi
        done
        
        if [ "$found_linux" = true ]; then
            print_success "$filename uses Linux commands"
        else
            print_warning "$filename may not use standard Linux commands"
        fi
    fi
done
echo ""

# Check 6: Verify sudo usage where needed
echo "6. Checking for proper sudo usage..."
SCRIPTS_NEEDING_SUDO=("install-kiosk.sh" "configure-wifi.sh" "setup-controllers.sh" "create-boot-config.sh" "retropie-integration.sh" "desktop-integration.sh")

for script_name in "${SCRIPTS_NEEDING_SUDO[@]}"; do
    script="$SCRIPT_DIR/$script_name"
    if [ -f "$script" ]; then
        # Check if script uses sudo or has root check
        if grep -q "sudo\|EUID.*0\|root" "$script"; then
            print_success "$script_name uses sudo or checks for root"
        else
            print_warning "$script_name may need sudo privileges but doesn't check"
        fi
    fi
done
echo ""

# Check 7: Verify file encoding (should be UTF-8)
echo "7. Checking file encoding..."
for script in "$SCRIPT_DIR"/*.sh; do
    if [ -f "$script" ]; then
        filename=$(basename "$script")
        
        # Check if file command is available
        if command -v file &> /dev/null; then
            encoding=$(file -b --mime-encoding "$script")
            
            if [[ "$encoding" == "utf-8" ]] || [[ "$encoding" == "us-ascii" ]]; then
                print_success "$filename has valid encoding: $encoding"
            else
                print_error "$filename has incorrect encoding: $encoding (should be UTF-8)"
            fi
        else
            print_warning "Cannot check encoding (file command not available)"
            break
        fi
    fi
done
echo ""

# Check 8: Look for hardcoded paths that might not exist on Linux
echo "8. Checking for potential path issues..."
for script in "$SCRIPT_DIR"/*.sh; do
    if [ -f "$script" ]; then
        filename=$(basename "$script")
        
        # Skip validation script itself
        if [[ "$filename" == "validate-scripts.sh" ]]; then
            continue
        fi
        
        # Check for absolute paths that might be macOS-specific
        if grep -q "/Users/\|/Applications/\|/Library/" "$script"; then
            print_error "$filename contains macOS-specific paths"
        else
            print_success "$filename has no macOS-specific paths"
        fi
    fi
done
echo ""

# Check 9: Verify bash syntax
echo "9. Checking bash syntax..."
for script in "$SCRIPT_DIR"/*.sh; do
    if [ -f "$script" ]; then
        filename=$(basename "$script")
        
        if bash -n "$script" 2>/dev/null; then
            print_success "$filename has valid bash syntax"
        else
            print_error "$filename has syntax errors (run: bash -n $script)"
        fi
    fi
done
echo ""

# Summary
echo "======================================================================"
echo "Validation Summary"
echo "======================================================================"
echo ""

TOTAL_SCRIPTS=$(find "$SCRIPT_DIR" -name "*.sh" -type f | wc -l | tr -d ' ')
echo "Total scripts checked: $TOTAL_SCRIPTS"
echo ""

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    print_success "All scripts are Linux-compatible!"
    echo ""
    echo "✓ All scripts have correct shebangs"
    echo "✓ All scripts have executable permissions"
    echo "✓ All scripts use Unix line endings"
    echo "✓ No macOS-specific commands found"
    echo "✓ Scripts use appropriate Linux commands"
    echo "✓ All scripts have valid syntax"
    echo ""
    exit 0
elif [ $ERRORS -eq 0 ]; then
    echo -e "${YELLOW}Warnings found: $WARNINGS${NC}"
    echo ""
    echo "Scripts are compatible but have some warnings."
    echo "Review the warnings above for potential improvements."
    echo ""
    exit 0
else
    echo -e "${RED}Errors found: $ERRORS${NC}"
    echo -e "${YELLOW}Warnings found: $WARNINGS${NC}"
    echo ""
    echo "Some scripts have compatibility issues that must be fixed."
    echo "Review the errors above and make necessary corrections."
    echo ""
    exit 1
fi
