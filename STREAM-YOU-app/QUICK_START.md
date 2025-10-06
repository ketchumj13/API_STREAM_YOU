# StreamYou Quick Start Guide

Get StreamYou running in minutes!

---

## 🌐 Web Application (5 Minutes)

### Prerequisites
- Node.js 18+ installed
- TMDB API key ([get here](https://www.themoviedb.org/settings/api))
- AllDebrid API key ([get here](https://alldebrid.com/apikeys))

### Installation Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure API keys:**
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Open browser:**
   - Navigate to [http://localhost:5173](http://localhost:5173)
   - Create a profile
   - Start streaming!

### Production Build

```bash
npm run build
npm run preview
```

---

## 🍓 Raspberry Pi Kiosk (15 Minutes)

### Prerequisites
- Raspberry Pi (CM5, Pi 5, or Pi 4 with 4GB+ RAM)
- Raspbian OS installed
- WiFi or Ethernet connection
- Remote control or game controller (recommended)

### One-Command Installation

1. **Clone repository on Raspberry Pi:**
   ```bash
   cd ~
   git clone https://github.com/ketchumj13/API_STREAM_YOU.git
   cd API_STREAM_YOU
   ```

2. **Run master installation script:**
   ```bash
   sudo ./scripts/raspberry-pi/streamyou-install.sh
   ```

3. **Follow prompts:**
   - DNS configuration (automatic)
   - System update
   - Package installation
   - Application build
   - Controller setup (optional)
   - WiFi tools (optional)

4. **Reboot:**
   ```bash
   sudo reboot
   ```

### What You Get

✅ Auto-boot into StreamYou kiosk mode  
✅ Fullscreen Chromium browser  
✅ Matrix rain splash screen  
✅ System control (RetroPie/Desktop switching)  
✅ Remote/controller navigation support  
✅ Hardware video acceleration  
✅ Optimized for 4K displays  

---

## 🎮 Configure Controllers

### Bluetooth Game Controller

1. Put controller in pairing mode:
   - **Xbox:** Hold Xbox + Pair buttons
   - **PlayStation:** Hold Share + PS buttons
   - **Switch Pro:** Hold Sync button

2. Pair via Bluetooth:
   ```bash
   bluetoothctl
   scan on
   # Wait for controller
   pair [MAC_ADDRESS]
   trust [MAC_ADDRESS]
   connect [MAC_ADDRESS]
   quit
   ```

### TV Remote (HDMI CEC)

```bash
sudo ./scripts/raspberry-pi/setup-controllers.sh
# Select option 6 (HDMI CEC)
```

---

## 🔑 Add API Keys

### In Web Application

1. Open `.env` file
2. Add your keys:
   ```
   VITE_TMDB_API_KEY=your_key_here
   VITE_ALL_DEBRID_API_KEY=your_key_here
   ```

### In Raspberry Pi Kiosk

1. Open StreamYou
2. Click profile icon → Settings
3. Scroll to "API Configuration"
4. Enter TMDB API key
5. Enter AllDebrid API key
6. Click "Save Changes"

---

## 🚨 Troubleshooting

### Web Application Issues

**Port already in use:**
```bash
# Change port in vite.config.mjs or kill process using 5173
lsof -ti:5173 | xargs kill
```

**Dependencies failed:**
```bash
rm -rf node_modules package-lock.json
npm install
```

### Raspberry Pi Issues

**Service won't start:**
```bash
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

**Black screen after boot:**
```bash
# Press Ctrl+Alt+F2
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

**Network problems:**
```bash
sudo ./scripts/raspberry-pi/configure-wifi.sh
```

---

## 📖 Next Steps

- **Full Documentation:** See [README.md](README.md)
- **Troubleshooting Guide:** See [DEBUG.md](DEBUG.md)
- **Component Docs:** See BUTTON_SYSTEM_DOCS.md and HEADER_SYSTEM_DOCS.md

---

## 💡 Pro Tips

1. **Use controller for navigation** - Much better than keyboard/mouse
2. **Enable auto-play next episode** - Binge-watch seamlessly
3. **Add content to My List** - Quick access to favorites
4. **Create profiles for family** - Individual watch history
5. **Select 5 genre preferences** - Better recommendations

---

**Happy Streaming!** 🎬🍿
