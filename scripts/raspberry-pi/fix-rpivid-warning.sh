#!/bin/bash

###############################################################################
# Fix RPIVID Deprecation Warning
# Removes deprecated rpivid-v4l2 overlay and suppresses firmware warnings
###############################################################################

echo "======================================================================"
echo "StreamYou - Fix RPIVID Deprecation Warning"
echo "======================================================================"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
   echo "⚠️  Please run as root: sudo $0"
   exit 1
fi

# Detect boot partition location
BOOT_DIR=""
if [ -d "/boot/firmware" ]; then
    BOOT_DIR="/boot/firmware"
elif [ -d "/boot" ]; then
    BOOT_DIR="/boot"
else
    echo "❌ Cannot find boot partition!"
    echo "   Tried: /boot/firmware and /boot"
    exit 1
fi

echo "📍 Boot partition found at: $BOOT_DIR"
echo ""

# Backup existing files
echo "💾 Creating backups..."
cp "$BOOT_DIR/config.txt" "$BOOT_DIR/config.txt.backup.$(date +%Y%m%d_%H%M%S)"
cp "$BOOT_DIR/cmdline.txt" "$BOOT_DIR/cmdline.txt.backup.$(date +%Y%m%d_%H%M%S)"
echo "   ✓ Backups created"
echo ""

# Fix 1: Remove deprecated rpivid-v4l2 from config.txt
echo "🔧 Fix 1: Removing deprecated rpivid-v4l2 overlay..."
if grep -q "dtoverlay=rpivid-v4l2" "$BOOT_DIR/config.txt"; then
    sed -i.bak '/dtoverlay=rpivid-v4l2/d' "$BOOT_DIR/config.txt"
    echo "   ✓ Removed rpivid-v4l2 overlay"
else
    echo "   ℹ️  rpivid-v4l2 overlay not found (already removed or never added)"
fi
echo ""

# Fix 2: Add quiet parameter to config.txt if not present
echo "🔧 Fix 2: Adding quiet parameter to config.txt..."
if ! grep -q "^quiet" "$BOOT_DIR/config.txt"; then
    # Add after boot_delay or at end of [all] section
    if grep -q "boot_delay" "$BOOT_DIR/config.txt"; then
        sed -i.bak '/boot_delay/a quiet' "$BOOT_DIR/config.txt"
    else
        echo -e "\n# Suppress firmware warnings\nquiet" >> "$BOOT_DIR/config.txt"
    fi
    echo "   ✓ Added quiet parameter"
else
    echo "   ℹ️  quiet parameter already present"
fi
echo ""

# Fix 3: Add kernel parameters to suppress warnings in cmdline.txt
echo "🔧 Fix 3: Adding kernel parameters to suppress warnings..."
CMDLINE=$(cat "$BOOT_DIR/cmdline.txt")

# Add firmware.dyndbg="-p" if not present
if ! echo "$CMDLINE" | grep -q "firmware.dyndbg"; then
    CMDLINE="$CMDLINE firmware.dyndbg=\"-p\""
    echo "   ✓ Added firmware.dyndbg parameter"
fi

# Add printk.devkmsg=off if not present
if ! echo "$CMDLINE" | grep -q "printk.devkmsg"; then
    CMDLINE="$CMDLINE printk.devkmsg=off"
    echo "   ✓ Added printk.devkmsg parameter"
fi

# Write back cmdline.txt (single line)
echo "$CMDLINE" > "$BOOT_DIR/cmdline.txt"
echo ""

# Show what was done
echo "======================================================================"
echo "✅ Fixes Applied Successfully"
echo "======================================================================"
echo ""
echo "Changes made:"
echo "  1. Removed deprecated rpivid-v4l2 overlay from config.txt"
echo "  2. Added 'quiet' parameter to config.txt"
echo "  3. Added firmware warning suppression to cmdline.txt"
echo ""
echo "Backups created:"
ls -lh "$BOOT_DIR"/*.backup.* 2>/dev/null | tail -2
echo ""
echo "⚠️  IMPORTANT: Reboot required for changes to take effect"
echo ""
echo "To reboot now:"
echo "  sudo reboot"
echo ""
echo "To restore backups if needed:"
echo "  sudo cp $BOOT_DIR/config.txt.backup.* $BOOT_DIR/config.txt"
echo "  sudo cp $BOOT_DIR/cmdline.txt.backup.* $BOOT_DIR/cmdline.txt"
echo "  sudo reboot"
echo ""
echo "======================================================================"
