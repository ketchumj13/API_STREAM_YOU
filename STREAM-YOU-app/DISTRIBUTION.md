# StreamYou v1.0.0 Distribution Package

This package contains everything you need to run StreamYou as a web application or deploy it as a Raspberry Pi kiosk.

---

## 📦 Package Contents

```
STREAM-YOU-app/
├── .env.example              # Environment variables template
├── .gitignore                # Git ignore rules
├── LICENSE                   # MIT License + third-party notices
├── README.md                 # Complete documentation
├── DEBUG.md                  # Comprehensive troubleshooting guide
├── QUICK_START.md            # Quick start guide (5-15 min setup)
├── CHANGELOG.md              # Version history and release notes
├── BUTTON_SYSTEM_DOCS.md     # Button component documentation
├── HEADER_SYSTEM_DOCS.md     # Header component documentation
├── package.json              # Node.js dependencies
├── vite.config.mjs           # Vite build configuration
├── index.html                # Main HTML entry point
├── style.css                 # Global styles
├── splash.html               # Matrix rain splash screen
├── server.js                 # Express server (Raspberry Pi)
├── src/                      # Source code
│   ├── api/                  # TMDB and AllDebrid API clients
│   ├── components/           # UI components
│   ├── utils/                # Utility functions
│   └── app.js                # Main application logic
├── public/                   # Static assets
│   ├── icons/                # UI icons
│   ├── movie-preview-buttons/ # Button assets
│   ├── header-buttons/       # Header button assets
│   └── avatars/              # User avatar images
└── scripts/                  # Deployment scripts
    └── raspberry-pi/         # Raspberry Pi kiosk scripts
        ├── streamyou-install.sh        # Master installation script
        ├── streamyou-debug.sh          # Master diagnostic script
        ├── streamyou-kiosk-improved.sh # Kiosk launcher
        ├── configure-wifi.sh           # WiFi configuration
        ├── setup-controllers.sh        # Controller setup
        ├── retropie-integration.sh     # RetroPie integration
        ├── desktop-integration.sh      # Desktop integration
        ├── find-chromium.sh            # Chromium detection
        ├── config-cm5-optimized.txt    # CM5 boot config
        └── README.md                   # Scripts documentation
```

---

## 🚀 Quick Start

### Web Application (5 Minutes)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure API keys:**
   ```bash
   cp .env.example .env
   # Edit .env with your TMDB and AllDebrid API keys
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Open [http://localhost:5173](http://localhost:5173)**

**See [QUICK_START.md](QUICK_START.md) for detailed instructions.**

### Raspberry Pi Kiosk (15 Minutes)

1. **Copy to Raspberry Pi:**
   ```bash
   scp -r STREAM-YOU-app pi@raspberrypi.local:/home/pi/
   ```

2. **SSH into Raspberry Pi:**
   ```bash
   ssh pi@raspberrypi.local
   cd STREAM-YOU-app
   ```

3. **Run installation:**
   ```bash
   sudo ./scripts/raspberry-pi/streamyou-install.sh
   ```

4. **Reboot:**
   ```bash
   sudo reboot
   ```

**See [README.md](README.md) § Raspberry Pi Kiosk Installation for complete guide.**

---

## 📋 System Requirements

### Web Application
- Node.js 18+
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Internet connection
- TMDB API key (free)
- AllDebrid API key (optional)

### Raspberry Pi Kiosk
- Raspberry Pi CM5 (recommended), Pi 5, or Pi 4 (4GB+ RAM)
- Raspbian OS (Bookworm or later)
- WiFi or Ethernet connection
- HDMI display (4K supported)
- Remote control or game controller (recommended)
- Minimum 2GB free disk space

---

## 🔑 API Keys Required

### TMDB API Key
1. Sign up at [themoviedb.org](https://www.themoviedb.org/signup)
2. Go to Account Settings → API
3. Request an API key (free tier available)
4. Copy API key and Access Token

### AllDebrid API Key
1. Register at [alldebrid.com](https://alldebrid.com)
2. Navigate to API Keys section
3. Generate a new API key
4. Copy API key

**Add these to `.env` file (web) or StreamYou Settings (Raspberry Pi)**

---

## 📖 Documentation

| Document | Description |
|----------|-------------|
| **README.md** | Complete documentation with installation, usage, and features |
| **QUICK_START.md** | Get running in 5-15 minutes |
| **DEBUG.md** | Comprehensive troubleshooting guide |
| **CHANGELOG.md** | Version history and release notes |
| **BUTTON_SYSTEM_DOCS.md** | Button component reference |
| **HEADER_SYSTEM_DOCS.md** | Header component reference |
| **scripts/raspberry-pi/README.md** | Raspberry Pi scripts documentation |

---

## ✨ Features

- **Netflix-Style UI** - Modern, responsive interface
- **Multi-Profile System** - Individual watch history and preferences
- **Personalized Recommendations** - Based on genre preferences
- **Continue Watching** - Resume from exact timestamp
- **Advanced Search** - Virtual keyboard, filters for Movies/TV/Actors
- **My List** - Save favorite content
- **Raspberry Pi Kiosk** - Boot directly into StreamYou
- **Controller Support** - Bluetooth, USB, IR, HDMI CEC
- **System Control** - RetroPie/Desktop switching, restart, shutdown
- **4K/HDR Support** - Optimized for Raspberry Pi CM5
- **Hardware Acceleration** - H.264/H.265 video decode

---

## 🛠️ Build Commands

```bash
# Development server with hot reload
npm run dev

# Production build
npm run build

# Preview production build
npm run preview
```

---

## 🍓 Raspberry Pi Commands

```bash
# Installation
sudo ./scripts/raspberry-pi/streamyou-install.sh

# Diagnostics
sudo ./scripts/raspberry-pi/streamyou-debug.sh

# Service management
sudo systemctl status streamyou
sudo systemctl restart streamyou

# View logs
sudo journalctl -u streamyou -f

# Configure WiFi
sudo ./scripts/raspberry-pi/configure-wifi.sh

# Setup controllers
sudo ./scripts/raspberry-pi/setup-controllers.sh
```

---

## 🚨 Troubleshooting

### Quick Fixes

**Web application issues:**
```bash
rm -rf node_modules package-lock.json
npm install
npm run dev
```

**Raspberry Pi issues:**
```bash
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

**See [DEBUG.md](DEBUG.md) for comprehensive troubleshooting.**

---

## 📄 License

MIT License - See [LICENSE](LICENSE) file for details.

**Third-party services:**
- TMDB API (attribution required)
- AllDebrid (subscription required)

**Content disclaimer:** Users are responsible for ensuring they have rights to access content.

---

## 🙏 Acknowledgments

- **TMDB** - Comprehensive movie/TV metadata
- **AllDebrid** - Streaming source resolution
- **Raspberry Pi Foundation** - Amazing hardware
- **Vite** - Lightning-fast build tool
- **Express.js** - Web framework

---

## 📞 Support

- **Documentation:** Start with [README.md](README.md) or [QUICK_START.md](QUICK_START.md)
- **Troubleshooting:** See [DEBUG.md](DEBUG.md)
- **Issues:** Report on GitHub

---

## 🎯 Next Steps

1. **Read [QUICK_START.md](QUICK_START.md)** for fastest setup
2. **Configure API keys** in `.env` or Settings
3. **Create profiles** for family members
4. **Set genre preferences** for better recommendations
5. **Enjoy streaming!** 🎬🍿

---

**Version:** 1.0.0  
**Release Date:** October 6, 2025  
**Built with ❤️ for home entertainment**
