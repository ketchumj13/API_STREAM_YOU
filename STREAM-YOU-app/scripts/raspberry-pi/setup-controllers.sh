#!/bin/bash

###############################################################################
# Remote Control / Game Controller Setup for StreamYou
# 
# This script configures input devices for optimal navigation in kiosk mode
# Supports: IR remotes, Bluetooth game controllers, USB controllers
###############################################################################

set -e

echo "================================================"
echo "StreamYou Remote/Controller Setup"
echo "================================================"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "Please run as root (use sudo)"
    exit 1
fi

# Function to install LIRC (Linux Infrared Remote Control)
setup_ir_remote() {
    echo "Setting up IR Remote Control..."
    
    # Install LIRC
    apt-get update
    apt-get install -y lirc
    
    # Configure LIRC
    cat > /etc/lirc/lirc_options.conf <<'EOF'
[lircd]
nodaemon        = False
driver          = default
device          = /dev/lirc0
output          = /var/run/lirc/lircd
pidfile         = /var/run/lirc/lircd.pid
plugindir       = /usr/lib/aarch64-linux-gnu/lirc/plugins
permission      = 666
allow-simulate  = No
repeat-max      = 600

[lircmd]
uinput          = False
nodaemon        = False
EOF

    # Enable LIRC overlay in config.txt
    if ! grep -q "dtoverlay=gpio-ir" /boot/firmware/config.txt; then
        echo "dtoverlay=gpio-ir,gpio_pin=17" >> /boot/firmware/config.txt
        echo "dtoverlay=gpio-ir-tx,gpio_pin=18" >> /boot/firmware/config.txt
    fi
    
    # Enable and start LIRC
    systemctl enable lircd
    systemctl start lircd
    
    echo "✓ IR Remote support installed"
    echo "! Run 'irrecord' to record your remote buttons"
    echo "! Reboot required for GPIO IR overlay"
}

# Function to setup Bluetooth controllers
setup_bluetooth_controller() {
    echo "Setting up Bluetooth Controller Support..."
    
    # Install Bluetooth packages
    apt-get update
    apt-get install -y bluetooth bluez bluez-tools
    
    # Enable Bluetooth
    systemctl enable bluetooth
    systemctl start bluetooth
    
    # Install joystick utilities
    apt-get install -y joystick jstest-gtk
    
    echo ""
    echo "✓ Bluetooth support installed"
    echo ""
    echo "To pair a controller:"
    echo "1. Put your controller in pairing mode"
    echo "2. Run: bluetoothctl"
    echo "3. Type: scan on"
    echo "4. Type: pair [MAC_ADDRESS]"
    echo "5. Type: trust [MAC_ADDRESS]"
    echo "6. Type: connect [MAC_ADDRESS]"
    echo ""
    read -p "Do you want to pair a controller now? (y/n): " pair_now
    
    if [ "$pair_now" = "y" ]; then
        echo "Starting Bluetooth pairing wizard..."
        echo "Put your controller in pairing mode now..."
        sleep 3
        bluetoothctl
    fi
}

# Function to setup USB controllers
setup_usb_controller() {
    echo "Setting up USB Controller Support..."
    
    # Install xserver-xorg-input packages
    apt-get update
    apt-get install -y \
        xserver-xorg-input-joystick \
        joystick \
        jstest-gtk
    
    # Create udev rules for controller auto-detection
    cat > /etc/udev/rules.d/99-joystick.rules <<'EOF'
# Generic USB game controllers
SUBSYSTEM=="input", ATTRS{idVendor}=="*", ATTRS{idProduct}=="*", MODE="0666"
KERNEL=="js[0-9]*", MODE="0666"
KERNEL=="event[0-9]*", MODE="0666"
EOF

    # Reload udev rules
    udevadm control --reload-rules
    udevadm trigger
    
    echo "✓ USB controller support installed"
    echo "! Plug in your USB controller and run 'jstest /dev/input/js0' to test"
}

# Function to configure controller key mappings for Chromium
setup_controller_keymapping() {
    echo "Setting up Controller Key Mappings..."
    
    # Install antimicro (controller to keyboard mapper)
    apt-get update
    apt-get install -y antimicrox
    
    # Create default profile for StreamYou navigation
    mkdir -p /home/pi/.config/antimicrox
    
    cat > /home/pi/.config/antimicrox/streamyou-nav.gamecontroller.xml <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<gamecontroller configversion="19" appversion="3.2.3">
    <!--StreamYou Navigation Profile-->
    <set index="1">
        <stick index="1">
            <stickbutton index="1">
                <slots>
                    <slot>
                        <code>0x1000013</code> <!-- Up Arrow -->
                    </slot>
                </slots>
            </stickbutton>
            <stickbutton index="3">
                <slots>
                    <slot>
                        <code>0x1000012</code> <!-- Down Arrow -->
                    </slot>
                </slots>
            </stickbutton>
            <stickbutton index="4">
                <slots>
                    <slot>
                        <code>0x1000014</code> <!-- Left Arrow -->
                    </slot>
                </slots>
            </stickbutton>
            <stickbutton index="2">
                <slots>
                    <slot>
                        <code>0x1000015</code> <!-- Right Arrow -->
                    </slot>
                </slots>
            </stickbutton>
        </stick>
        <button index="1">
            <slots>
                <slot>
                    <code>0x01000004</code> <!-- Enter/Select -->
                </slot>
            </slots>
        </button>
        <button index="2">
            <slots>
                <slot>
                    <code>0x01000000</code> <!-- Escape/Back -->
                </slot>
            </slots>
        </button>
    </set>
</gamecontroller>
EOF

    chown -R pi:pi /home/pi/.config/antimicrox
    
    echo "✓ Controller key mappings configured"
    echo "  D-Pad → Arrow Keys"
    echo "  A Button → Enter"
    echo "  B Button → Escape"
}

# Function to auto-start controller mapper
setup_autostart_antimicro() {
    echo "Setting up auto-start for controller mapper..."
    
    mkdir -p /home/pi/.config/autostart
    
    cat > /home/pi/.config/autostart/antimicrox.desktop <<'EOF'
[Desktop Entry]
Type=Application
Name=AntiMicroX StreamYou Profile
Exec=antimicrox --hidden --profile /home/pi/.config/antimicrox/streamyou-nav.gamecontroller.xml
X-GNOME-Autostart-enabled=true
EOF

    chown -R pi:pi /home/pi/.config/autostart
    
    echo "✓ Controller mapper will auto-start with X session"
}

# Function to test controller input
test_controller() {
    echo "Testing Controller Input..."
    echo ""
    
    # List available input devices
    echo "Available input devices:"
    ls -l /dev/input/js* 2>/dev/null || echo "No joystick devices found"
    ls -l /dev/input/event* 2>/dev/null | head -5
    
    echo ""
    read -p "Enter device to test (e.g., /dev/input/js0): " device
    
    if [ -e "$device" ]; then
        echo "Testing $device (press Ctrl+C to exit)..."
        jstest "$device"
    else
        echo "Device not found: $device"
    fi
}

# Function to setup CEC for TV remote control
setup_cec() {
    echo "Setting up HDMI CEC (TV Remote Control)..."
    
    # Install CEC utilities
    apt-get update
    apt-get install -y cec-utils
    
    # Create CEC key mapping script
    cat > /usr/local/bin/cec-to-keys.sh <<'EOF'
#!/bin/bash
# Map CEC remote buttons to keyboard keys for StreamYou

cec-client -d 1 | while read line; do
    case "$line" in
        *"key pressed: up"*)
            xdotool key Up
            ;;
        *"key pressed: down"*)
            xdotool key Down
            ;;
        *"key pressed: left"*)
            xdotool key Left
            ;;
        *"key pressed: right"*)
            xdotool key Right
            ;;
        *"key pressed: select"*)
            xdotool key Return
            ;;
        *"key pressed: exit"*)
            xdotool key Escape
            ;;
        *"key pressed: play"*)
            xdotool key space
            ;;
    esac
done
EOF

    chmod +x /usr/local/bin/cec-to-keys.sh
    
    # Install xdotool
    apt-get install -y xdotool
    
    echo "✓ HDMI CEC support installed"
    echo "! Add '/usr/local/bin/cec-to-keys.sh &' to your startup script"
}

# Main menu
while true; do
    echo ""
    echo "Input Device Setup Options:"
    echo "1) Setup IR Remote Control"
    echo "2) Setup Bluetooth Controller"
    echo "3) Setup USB Controller"
    echo "4) Configure Controller Key Mappings"
    echo "5) Setup Auto-start for Controller Mapper"
    echo "6) Setup HDMI CEC (TV Remote)"
    echo "7) Test Controller Input"
    echo "8) Install All (Recommended)"
    echo "9) Exit"
    echo ""
    read -p "Select an option [1-9]: " choice
    
    case $choice in
        1)
            setup_ir_remote
            ;;
        2)
            setup_bluetooth_controller
            ;;
        3)
            setup_usb_controller
            ;;
        4)
            setup_controller_keymapping
            ;;
        5)
            setup_autostart_antimicro
            ;;
        6)
            setup_cec
            ;;
        7)
            test_controller
            ;;
        8)
            echo "Installing all input device support..."
            setup_bluetooth_controller
            setup_usb_controller
            setup_controller_keymapping
            setup_autostart_antimicro
            setup_cec
            echo ""
            echo "✓ All input devices configured!"
            echo "! Reboot recommended"
            ;;
        9)
            echo "Exiting..."
            exit 0
            ;;
        *)
            echo "Invalid option. Please select 1-9."
            ;;
    esac
done
