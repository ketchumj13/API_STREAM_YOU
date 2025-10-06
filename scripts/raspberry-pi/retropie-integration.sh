#!/bin/bash
#
# RetroPie Integration Script
# Adds "Return to StreamYou" option in RetroPie menu
#
# Usage: sudo bash retropie-integration.sh
#

set -e

echo "╔═══════════════════════════════════════════════════════╗"
echo "║          RetroPie → StreamYou Integration             ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
  echo "❌ Please run as root: sudo bash retropie-integration.sh"
  exit 1
fi

ACTUAL_USER=${SUDO_USER:-$USER}
USER_HOME=$(eval echo ~$ACTUAL_USER)
RETROPIE_DIR="$USER_HOME/RetroPie"

# Check if RetroPie is installed
if [ ! -d "$RETROPIE_DIR" ]; then
  echo "❌ RetroPie not found at $RETROPIE_DIR"
  echo "   Please install RetroPie first"
  exit 1
fi

echo "✅ Found RetroPie installation"
echo ""

# Create the return script
echo "📝 Creating return-to-streamyou script..."
cat > /usr/local/bin/return-to-streamyou << 'EOF'
#!/bin/bash
# Return to StreamYou from RetroPie

# Kill EmulationStation
killall emulationstation 2>/dev/null || true

# Small delay
sleep 1

# Restart StreamYou service
sudo systemctl start streamyou.service

# If service doesn't exist, launch directly
if ! systemctl is-active --quiet streamyou.service; then
  export DISPLAY=:0
  /usr/local/bin/streamyou-kiosk &
fi
EOF

chmod +x /usr/local/bin/return-to-streamyou

# Create desktop entry for EmulationStation
echo "📝 Creating EmulationStation menu entry..."
mkdir -p "$RETROPIE_DIR/retropiemenu"

cat > "$RETROPIE_DIR/retropiemenu/streamyou.sh" << 'EOF'
#!/bin/bash
# StreamYou Launcher from RetroPie

/usr/local/bin/return-to-streamyou
EOF

chmod +x "$RETROPIE_DIR/retropiemenu/streamyou.sh"
chown $ACTUAL_USER:$ACTUAL_USER "$RETROPIE_DIR/retropiemenu/streamyou.sh"

# Create gamelist entry
echo "📝 Adding to RetroPie menu..."
GAMELIST="$RETROPIE_DIR/retropiemenu/gamelist.xml"

# Backup existing gamelist if it exists
if [ -f "$GAMELIST" ]; then
  cp "$GAMELIST" "${GAMELIST}.backup"
fi

# Check if StreamYou entry already exists
if grep -q "streamyou.sh" "$GAMELIST" 2>/dev/null; then
  echo "   Entry already exists, skipping..."
else
  # Add StreamYou entry to gamelist
  if [ -f "$GAMELIST" ]; then
    # Insert before closing </gameList>
    sed -i '/<\/gameList>/i \
  <game>\
    <path>./streamyou.sh</path>\
    <name>Return to StreamYou</name>\
    <desc>Exit RetroPie and return to StreamYou streaming interface</desc>\
    <image></image>\
    <developer>StreamYou</developer>\
    <genre>System</genre>\
  </game>' "$GAMELIST"
  else
    # Create new gamelist
    cat > "$GAMELIST" << 'XMLEOF'
<?xml version="1.0"?>
<gameList>
  <game>
    <path>./streamyou.sh</path>
    <name>Return to StreamYou</name>
    <desc>Exit RetroPie and return to StreamYou streaming interface</desc>
    <image></image>
    <developer>StreamYou</developer>
    <genre>System</genre>
  </game>
</gameList>
XMLEOF
  fi
  chown $ACTUAL_USER:$ACTUAL_USER "$GAMELIST"
fi

echo ""
echo "✅ RetroPie integration complete!"
echo ""
echo "╔═══════════════════════════════════════════════════════╗"
echo "║            Integration Summary                        ║"
echo "╠═══════════════════════════════════════════════════════╣"
echo "║ ✓ Return script created                               ║"
echo "║ ✓ RetroPie menu entry added                           ║"
echo "║ ✓ Gamelist updated                                    ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""
echo "📝 How to use:"
echo "   1. Launch RetroPie from StreamYou"
echo "   2. Navigate to 'RetroPie' menu in EmulationStation"
echo "   3. Select 'Return to StreamYou'"
echo "   4. StreamYou will launch automatically"
echo ""
