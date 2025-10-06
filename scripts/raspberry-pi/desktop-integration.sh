#!/bin/bash
#
# Desktop Integration Script
# Adds "Return to StreamYou" launcher on Raspbian Desktop
#
# Usage: sudo bash desktop-integration.sh
#

set -e

echo "╔═══════════════════════════════════════════════════════╗"
echo "║        Raspbian Desktop → StreamYou Integration       ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""

ACTUAL_USER=${SUDO_USER:-$USER}
USER_HOME=$(eval echo ~$ACTUAL_USER)

# Create the return script (same as RetroPie)
echo "📝 Creating return-to-streamyou script..."
cat > /usr/local/bin/return-to-streamyou << 'EOF'
#!/bin/bash
# Return to StreamYou from Desktop

# Kill desktop session
killall lxsession 2>/dev/null || true
killall lxpanel 2>/dev/null || true
killall pcmanfm 2>/dev/null || true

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

# Create desktop shortcut
echo "📝 Creating desktop shortcut..."
mkdir -p "$USER_HOME/Desktop"

cat > "$USER_HOME/Desktop/StreamYou.desktop" << 'EOF'
[Desktop Entry]
Type=Application
Name=StreamYou
Comment=Launch StreamYou Streaming Interface
Icon=/opt/streamyou/examples/stream _you_logo_Front2.png
Exec=/usr/local/bin/return-to-streamyou
Terminal=false
Categories=AudioVideo;Video;Network;
StartupNotify=true
EOF

chmod +x "$USER_HOME/Desktop/StreamYou.desktop"
chown $ACTUAL_USER:$ACTUAL_USER "$USER_HOME/Desktop/StreamYou.desktop"

# Create application menu entry
echo "📝 Adding to application menu..."
mkdir -p "$USER_HOME/.local/share/applications"

cat > "$USER_HOME/.local/share/applications/streamyou.desktop" << 'EOF'
[Desktop Entry]
Type=Application
Name=StreamYou
Comment=Launch StreamYou Streaming Interface
Icon=/opt/streamyou/examples/stream _you_logo_Front2.png
Exec=/usr/local/bin/return-to-streamyou
Terminal=false
Categories=AudioVideo;Video;Network;
StartupNotify=true
Keywords=stream;video;movies;tv;media;
EOF

chmod +x "$USER_HOME/.local/share/applications/streamyou.desktop"
chown -R $ACTUAL_USER:$ACTUAL_USER "$USER_HOME/.local/share/applications"

# Update desktop database
if command -v update-desktop-database &> /dev/null; then
  update-desktop-database "$USER_HOME/.local/share/applications" 2>/dev/null || true
fi

echo ""
echo "✅ Desktop integration complete!"
echo ""
echo "╔═══════════════════════════════════════════════════════╗"
echo "║            Integration Summary                        ║"
echo "╠═══════════════════════════════════════════════════════╣"
echo "║ ✓ Return script created                               ║"
echo "║ ✓ Desktop shortcut added                              ║"
echo "║ ✓ Application menu entry added                        ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""
echo "📝 How to use:"
echo "   1. Launch Desktop from StreamYou"
echo "   2. Double-click 'StreamYou' icon on desktop"
echo "      OR"
echo "   3. Find 'StreamYou' in the application menu"
echo "   4. StreamYou will launch automatically"
echo ""
