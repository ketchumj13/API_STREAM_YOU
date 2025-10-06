# Changelog

All notable changes to StreamYou will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-10-06

### Added
- Netflix-style UI with modern, responsive design
- Multi-profile support with individual watch history
- Personalized content recommendations based on genre preferences
- Continue watching feature with precise timestamp tracking
- Advanced search with virtual on-screen keyboard
- My List functionality for saving favorite content
- Hero rotation with auto-rotating featured content
- TMDB API integration for comprehensive metadata
- AllDebrid integration for streaming sources
- Raspberry Pi kiosk mode deployment
- System control features (RetroPie/Desktop switching, restart, shutdown)
- Comprehensive master installation script (streamyou-install.sh)
- Master diagnostic script (streamyou-debug.sh)
- Improved kiosk launcher with better reliability
- Controller support (Bluetooth, USB, IR, HDMI CEC)
- WiFi configuration helper
- RetroPie and Desktop integration scripts
- CM5-optimized boot configuration
- Auto-boot setup with auto-login and X auto-start
- Matrix rain splash screen
- Hardware video acceleration support

### Features
- 16 avatar options for profiles
- Age-based content filtering
- Genre preference system (5 selections per profile)
- Watch history (up to 20 items per profile)
- Smart completion detection
- Multi-source streaming resolution
- Quality selection (Auto, 4K, 1080p, 720p, 480p)
- Auto-play next episode
- Fullscreen video playback
- Resume from saved position
- Profile-specific settings

### Documentation
- Comprehensive README.md with installation and usage guides
- DEBUG.md with detailed troubleshooting procedures
- BUTTON_SYSTEM_DOCS.md for button component reference
- HEADER_SYSTEM_DOCS.md for header component reference
- Updated scripts/raspberry-pi/README.md

### Raspberry Pi Support
- Raspberry Pi CM5 (16GB RAM) - Optimized
- Raspberry Pi 5 - Fully supported
- Raspberry Pi 4 (4GB+ RAM) - Supported
- 4K/HDR output support
- Hardware video decode (H.264/H.265)
- GPU memory optimization (512MB for CM5)
- CPU/GPU frequency optimization
- WiFi performance tuning
- Silent boot with kernel parameters
- RPIVID deprecation warning fix
- Chromium package detection (chromium vs chromium-browser)

### Technical
- Vanilla JavaScript frontend
- Vite build pipeline
- Express.js server (for Raspberry Pi)
- Systemd service integration
- X Server + Matchbox window manager
- Chromium kiosk mode
- Local storage for user data
- Smart caching system
- Comprehensive error handling

### Known Issues
- None at release

---

## Release Notes

### Version 1.0.0

This is the initial stable release of StreamYou, a Netflix-style streaming application with full Raspberry Pi kiosk mode support.

**Highlights:**
- Complete web application with modern UI
- Full Raspberry Pi deployment with one-command installation
- Comprehensive troubleshooting tools and documentation
- Multi-profile support with personalized recommendations
- Hardware-optimized for Raspberry Pi CM5

**Installation:**
- Web: `npm install && npm run dev`
- Raspberry Pi: `sudo ./scripts/raspberry-pi/streamyou-install.sh`

**Upgrading:**
- This is the first release, no upgrade path needed

**Breaking Changes:**
- None (initial release)

**Contributors:**
- Jakob Ketchum (@ketchumj13)

---

For detailed installation instructions, see [README.md](README.md)  
For troubleshooting, see [DEBUG.md](DEBUG.md)
