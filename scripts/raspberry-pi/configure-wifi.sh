#!/bin/bash

###############################################################################
# WiFi Configuration Helper for Raspberry Pi CM5
# 
# This script helps configure WiFi credentials for StreamYou kiosk mode
###############################################################################

set -e

echo "================================================"
echo "StreamYou WiFi Configuration Helper"
echo "================================================"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "Please run as root (use sudo)"
    exit 1
fi

# Function to configure WiFi using nmcli (NetworkManager)
configure_wifi_nmcli() {
    echo "Configuring WiFi using NetworkManager..."
    
    read -p "Enter WiFi SSID (network name): " WIFI_SSID
    read -sp "Enter WiFi Password: " WIFI_PASSWORD
    echo ""
    
    # Create connection
    nmcli device wifi connect "$WIFI_SSID" password "$WIFI_PASSWORD"
    
    if [ $? -eq 0 ]; then
        echo "✓ WiFi configured successfully!"
        echo "✓ Connected to: $WIFI_SSID"
    else
        echo "✗ Failed to connect to WiFi"
        return 1
    fi
}

# Function to configure WiFi using wpa_supplicant
configure_wifi_wpa() {
    echo "Configuring WiFi using wpa_supplicant..."
    
    read -p "Enter WiFi SSID (network name): " WIFI_SSID
    read -sp "Enter WiFi Password: " WIFI_PASSWORD
    echo ""
    
    read -p "Enter country code (e.g., US, GB, DE, FR): " COUNTRY_CODE
    
    # Create wpa_supplicant.conf
    cat > /etc/wpa_supplicant/wpa_supplicant.conf <<EOF
country=$COUNTRY_CODE
ctrl_interface=DIR=/var/run/wpa_supplicant GROUP=netdev
update_config=1

network={
    ssid="$WIFI_SSID"
    psk="$WIFI_PASSWORD"
    key_mgmt=WPA-PSK
}
EOF

    chmod 600 /etc/wpa_supplicant/wpa_supplicant.conf
    
    # Restart networking
    systemctl restart dhcpcd
    systemctl restart wpa_supplicant
    
    echo "✓ WiFi configuration saved"
    echo "Waiting for connection..."
    sleep 5
    
    # Check if connected
    if iwconfig wlan0 | grep -q "ESSID:\"$WIFI_SSID\""; then
        echo "✓ Connected to: $WIFI_SSID"
        echo "✓ IP Address: $(hostname -I | awk '{print $1}')"
    else
        echo "! WiFi configured but not yet connected"
        echo "  The system will attempt to connect on next boot"
    fi
}

# Function to scan available networks
scan_networks() {
    echo "Scanning for available WiFi networks..."
    echo ""
    
    # Bring up interface
    ip link set wlan0 up 2>/dev/null || true
    
    # Scan
    if command -v nmcli &> /dev/null; then
        nmcli device wifi list
    else
        iwlist wlan0 scan | grep -E "ESSID|Quality|Encryption" | sed 's/^[ \t]*//'
    fi
}

# Function to show current WiFi status
show_status() {
    echo "Current WiFi Status:"
    echo "==================="
    echo ""
    
    if command -v nmcli &> /dev/null; then
        nmcli device status | grep wifi
        echo ""
        nmcli connection show --active | grep wifi
    else
        iwconfig wlan0 2>/dev/null || echo "wlan0 not found"
        echo ""
        echo "IP Address: $(hostname -I | awk '{print $1}')"
    fi
}

# Function to configure static IP (optional)
configure_static_ip() {
    echo "Configuring Static IP Address..."
    echo ""
    
    read -p "Enter static IP address (e.g., 192.168.1.100): " STATIC_IP
    read -p "Enter gateway IP (e.g., 192.168.1.1): " GATEWAY_IP
    read -p "Enter DNS server (e.g., 8.8.8.8): " DNS_SERVER
    
    # For dhcpcd
    cat >> /etc/dhcpcd.conf <<EOF

# Static IP configuration for StreamYou
interface wlan0
static ip_address=$STATIC_IP/24
static routers=$GATEWAY_IP
static domain_name_servers=$DNS_SERVER
EOF

    echo "✓ Static IP configured: $STATIC_IP"
    echo "! Reboot required for changes to take effect"
}

# Main menu
while true; do
    echo ""
    echo "WiFi Configuration Options:"
    echo "1) Scan for WiFi networks"
    echo "2) Configure WiFi (NetworkManager)"
    echo "3) Configure WiFi (wpa_supplicant)"
    echo "4) Show WiFi status"
    echo "5) Configure static IP"
    echo "6) Exit"
    echo ""
    read -p "Select an option [1-6]: " choice
    
    case $choice in
        1)
            scan_networks
            ;;
        2)
            if command -v nmcli &> /dev/null; then
                configure_wifi_nmcli
            else
                echo "NetworkManager not installed. Please use option 3."
            fi
            ;;
        3)
            configure_wifi_wpa
            ;;
        4)
            show_status
            ;;
        5)
            configure_static_ip
            ;;
        6)
            echo "Exiting..."
            exit 0
            ;;
        *)
            echo "Invalid option. Please select 1-6."
            ;;
    esac
done
