# 🎬 Welcome to StreamYou v1.0.0!

**A Netflix-style streaming application with Raspberry Pi kiosk mode**

---

## 🚀 Quick Start (Choose One)

### Option 1: Web Application (5 Minutes)

```bash
npm install
cp .env.example .env
# Edit .env with your API keys
npm run dev
# Open http://localhost:5173
```

### Option 2: Raspberry Pi Kiosk (15 Minutes)

```bash
# Copy to Raspberry Pi, then:
sudo ./scripts/raspberry-pi/streamyou-install.sh
sudo reboot
```

---

## 📖 Documentation Guide

**New to StreamYou? Start here:**

1. **[INSTALL.txt](INSTALL.txt)** ⭐ - Simplest installation instructions
2. **[QUICK_START.md](QUICK_START.md)** - Detailed 5-15 minute setup guide
3. **[PACKAGE_CONTENTS.txt](PACKAGE_CONTENTS.txt)** - What's in this package

**Need help?**

4. **[DEBUG.md](DEBUG.md)** - Comprehensive troubleshooting (check here first!)
5. **[README.md](README.md)** - Complete documentation with all features

**Advanced:**

6. **[DISTRIBUTION.md](DISTRIBUTION.md)** - Package overview and distribution info
7. **[CHANGELOG.md](CHANGELOG.md)** - Version history and release notes
8. **[BUTTON_SYSTEM_DOCS.md](BUTTON_SYSTEM_DOCS.md)** - Button component reference
9. **[HEADER_SYSTEM_DOCS.md](HEADER_SYSTEM_DOCS.md)** - Header component reference

---

## 🔑 API Keys Required

You need two API keys to use StreamYou:

### 1. TMDB (Free)
- Sign up: https://www.themoviedb.org/signup
- Get key: https://www.themoviedb.org/settings/api

### 2. AllDebrid (Paid Subscription)
- Sign up: https://alldebrid.com
- Get key: https://alldebrid.com/apikeys

**Add these to:**
- Web: `.env` file
- Raspberry Pi: Settings → API Configuration

---

## ✨ What You Get

### Core Features
- ✅ Netflix-style UI with smooth animations
- ✅ Multi-profile support with watch history
- ✅ Personalized recommendations
- ✅ Continue watching from where you left off
- ✅ Advanced search with virtual keyboard
- ✅ My List for favorite content

### Raspberry Pi Features
- ✅ Boot directly into kiosk mode
- ✅ Remote/controller navigation
- ✅ System control (RetroPie/Desktop switching)
- ✅ 4K/HDR support
- ✅ Hardware video acceleration
- ✅ Optimized for Raspberry Pi CM5

---

## 🛠️ Installation Paths

### Web Application

```bash
# Development
npm install          # Install dependencies
npm run dev          # Start dev server (http://localhost:5173)

# Production
npm run build        # Build optimized version
npm run preview      # Preview production build
```

### Raspberry Pi Kiosk

```bash
# One-command installation (recommended)
sudo ./scripts/raspberry-pi/streamyou-install.sh

# Diagnostics (if issues occur)
sudo ./scripts/raspberry-pi/streamyou-debug.sh

# Service management
sudo systemctl status streamyou
sudo systemctl restart streamyou
sudo journalctl -u streamyou -f
```

---

## 🚨 Troubleshooting

### Web App Issues

**Dependencies failed:**
```bash
rm -rf node_modules package-lock.json
npm install
```

**Port in use:**
```bash
lsof -ti:5173 | xargs kill
npm run dev
```

### Raspberry Pi Issues

**Service won't start:**
```bash
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

**Black screen:**
```bash
# Press Ctrl+Alt+F2, then:
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

**Network problems:**
```bash
sudo ./scripts/raspberry-pi/configure-wifi.sh
```

**See [DEBUG.md](DEBUG.md) for comprehensive solutions!**

---

## 📊 Package Contents

```
STREAM-YOU-app/
├── 📄 Documentation (9 files)
│   ├── START_HERE.md (you are here!)
│   ├── INSTALL.txt
│   ├── QUICK_START.md
│   ├── README.md
│   ├── DEBUG.md
│   └── ...
├── 📁 Source Code
│   ├── src/ (14 JavaScript files)
│   ├── public/ (icons, assets, avatars)
│   └── Application files
└── 📁 Raspberry Pi Scripts
    └── scripts/raspberry-pi/ (8 shell scripts)
```

**Total size:** ~1.7 MB (without node_modules)

---

## 🎯 Next Steps

1. ✅ Install dependencies or run Raspberry Pi installer
2. ✅ Configure API keys
3. ✅ Create profiles for family members
4. ✅ Set 5 genre preferences per profile
5. ✅ Start streaming!

---

## 💡 Pro Tips

- **Use controller** for navigation (much better than keyboard!)
- **Enable auto-play** for seamless binge-watching
- **Add to My List** for quick access to favorites
- **Create profiles** for individual recommendations
- **Select genres** for better content matching

---

## 📞 Support

1. Check **[DEBUG.md](DEBUG.md)** for troubleshooting
2. Review **[README.md](README.md)** for features
3. Run diagnostic script: `sudo ./scripts/raspberry-pi/streamyou-debug.sh`
4. Report issues on GitHub with debug output

---

## 📄 License

MIT License - See [LICENSE](LICENSE) file

**Third-party services:** TMDB (attribution required), AllDebrid (subscription required)

**Disclaimer:** Users are responsible for ensuring they have rights to access content.

---

**Version:** 1.0.0  
**Release Date:** October 6, 2025

**Happy Streaming!** 🎬🍿

---

**For installation, start with [INSTALL.txt](INSTALL.txt) or [QUICK_START.md](QUICK_START.md)**
