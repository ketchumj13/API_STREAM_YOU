````markdown
# StreamYou

A modern streaming web application with a Netflix-style interface. StreamYou provides a living-room TV experience with personalized recommendations, watch history tracking, and multi-provider streaming source integration powered by TMDB and AllDebrid.

**Perfect for Raspberry Pi kiosk deployments** – Boot directly into a dedicated streaming experience with remote/controller support.

---

## 🚀 Features

### Core Functionality
- **Netflix-Style UI** – Modern, responsive interface with smooth animations and TV-optimized navigation
- **Smart Recommendations** – Personalized content rails based on user profiles and viewing preferences
- **Watch Progress Tracking** – Continue watching from where you left off with precise position sync
- **Multi-Source Streaming** – Integrates TMDB metadata with AllDebrid instant availability
- **Profile System** – Multiple user profiles with individual watch history and genre preferences
- **Raspberry Pi Kiosk Mode** – Boot directly into StreamYou with remote/controller support

### User Experience
- **Continue Watching** – Quick resume for unfinished content across all pages
- **Personalized Content** – "Matched to You" rails based on profile genre preferences and age ratings
- **Advanced Search** – Virtual on-screen keyboard with filters for Movies, TV Shows, and Actors
- **My List** – Save and organize favorite titles for easy access
- **Hero Rotation** – Auto-rotating featured content with manual carousel control
- **System Control** – Integrated controls for RetroPie, Desktop, restart, and shutdown (Raspberry Pi)

---

## 📋 Table of Contents

- [Web Application Setup](#-web-application-setup)
- [Raspberry Pi Kiosk Installation](#-raspberry-pi-kiosk-installation)
- [API Keys Configuration](#-api-keys-configuration)
- [Usage](#-usage)
- [Features Deep Dive](#-features-deep-dive)
- [Troubleshooting](#-troubleshooting)
- [Contributing](#-contributing)

---

## 💻 Web Application Setup

### Requirements
- Modern web browser with ES6+ support (Chrome, Firefox, Safari, Edge)
- Node.js 18+ for development
- npm or pnpm package manager
- TMDB API key (free tier available)
- AllDebrid API key (optional, for streaming sources)

### Quick Start

1. **Clone the repository:**
   ```bash
   git clone https://github.com/ketchumj13/API_STREAM_YOU.git
   cd API_STREAM_YOU
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser

5. **Build for production:**
   ```bash
   npm run build
   ```

### Available Scripts

- **`npm run dev`** - Start development server with hot module replacement
- **`npm run build`** - Create optimized production build
- **`npm run preview`** - Preview production build locally

---

## 🍓 Raspberry Pi Kiosk Installation

Transform your Raspberry Pi into a dedicated streaming kiosk that boots directly into StreamYou!

### Supported Hardware

- **Raspberry Pi CM5** (16GB RAM) - Recommended, optimized configuration included
- **Raspberry Pi 5** - Fully supported
- **Raspberry Pi 4** (4GB+ RAM) - Supported

### Prerequisites

- Raspberry Pi with Raspbian OS installed
- WiFi or Ethernet connection
- HDMI display (4K supported on CM5/Pi 5)
- Remote control or game controller (Xbox, PlayStation, generic USB/Bluetooth)
- SSH access configured

### One-Command Installation

```bash
# On your Raspberry Pi:
cd /home/pi
git clone https://github.com/ketchumj13/API_STREAM_YOU.git
cd API_STREAM_YOU
sudo ./scripts/raspberry-pi/streamyou-install.sh
```

This comprehensive installation script will:

1. ✅ Check and configure DNS/network settings
2. ✅ Update system packages with retry logic
3. ✅ Install X server, Chromium, matchbox window manager
4. ✅ Install/upgrade Node.js to version 18+
5. ✅ Build and install StreamYou application
6. ✅ Create systemd service for auto-start
7. ✅ Configure kiosk launcher with Chromium auto-detection
8. ✅ Setup auto-boot (auto-login + X auto-start)
9. ✅ Optionally install controller support and WiFi tools

**Installation time**: ~10-15 minutes

### Post-Installation

After installation completes:

```bash
sudo reboot
```

Your Raspberry Pi will now:
1. Boot silently with custom splash screen
2. Auto-login to console
3. Auto-start X server
4. Launch StreamYou in fullscreen kiosk mode
5. Display Matrix rain splash (3 seconds)
6. Load main StreamYou interface

### Controller Setup

The installation script offers controller support during setup. If you need to configure controllers later:

```bash
sudo ./scripts/raspberry-pi/setup-controllers.sh
```

Supported devices:
- ✅ Bluetooth game controllers (Xbox, PlayStation, Switch Pro)
- ✅ USB game controllers
- ✅ IR remotes
- ✅ HDMI CEC (TV remote)

**Controller Mapping:**
- D-Pad / Left Stick → Arrow keys (navigation)
- A Button / Select → Enter (confirm)
- B Button / Back → Escape (go back)
- Start Button → Space (play/pause)

### CM5-Specific Optimizations

For Raspberry Pi CM5 (16GB RAM), the installation includes optimized settings:

- **GPU Memory**: 512MB (optimized for 16GB total RAM)
- **CPU Frequency**: 2.4GHz (CM5 maximum)
- **GPU Frequency**: 750MHz
- **4K/HDR Support**: Enabled
- **Hardware Video Decode**: H.264/H.265 acceleration
- **WiFi Optimization**: Power management disabled for stability

These are automatically applied during installation.

### System Control Features

Once running on Raspberry Pi, StreamYou includes system control buttons in Settings:

- **Launch RetroPie** - Switch to RetroPie gaming (if installed)
- **Launch Desktop** - Return to Raspbian desktop
- **Restart System** - Reboot the Raspberry Pi
- **Shutdown System** - Power off safely

### RetroPie Integration (Optional)

If you have RetroPie installed, add a "Return to StreamYou" menu entry:

```bash
sudo ./scripts/raspberry-pi/retropie-integration.sh
```

This allows seamless switching between StreamYou and RetroPie gaming.

### Diagnostic Tools

If you encounter issues, use the comprehensive debug script:

```bash
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

This checks:
- System information (temp, GPU memory, OS version)
- Network and DNS status
- StreamYou service status and responsiveness
- Installation verification (all files, dist, node_modules)
- Node.js and Chromium versions
- X server and window manager packages
- Auto-boot configuration
- Port availability and running processes
- Recent logs (service, kiosk, X server)
- Issue summary with actionable fix commands

### Boot Flow

```
Raspberry Pi Boot
    ↓
Silent Boot (kernel parameters)
    ↓
Auto-login (pi user on tty1)
    ↓
.bash_profile executes
    ↓
Checks: tty1 + X not running?
    ↓
YES: startx /usr/local/bin/streamyou-kiosk
    ↓
X server starts
    ↓
Kiosk launcher waits for StreamYou service
    ↓
Chromium opens in fullscreen kiosk mode
    ↓
Loads localhost:3000
    ↓
Matrix rain splash (3 seconds)
    ↓
StreamYou main interface
```

### Accessing Console

If you need to access the terminal while kiosk mode is running:

- **Switch to tty2**: Press `Ctrl+Alt+F2`
- **Login**: Enter username and password
- **Return to kiosk**: Press `Ctrl+Alt+F1`

### Service Management

```bash
# Check service status
sudo systemctl status streamyou

# Start/stop/restart service
sudo systemctl start streamyou
sudo systemctl stop streamyou
sudo systemctl restart streamyou

# View service logs
sudo journalctl -u streamyou -f

# Disable auto-start (temporary)
mv ~/.bash_profile ~/.bash_profile.disabled

# Re-enable auto-start
mv ~/.bash_profile.disabled ~/.bash_profile
```

### Updating StreamYou

To update the application:

```bash
cd /home/pi/API_STREAM_YOU
git pull
npm install
npm run build
sudo cp -r dist/* /opt/streamyou/
sudo systemctl restart streamyou
```

---

## 🔑 API Keys Configuration

### Getting API Keys

#### TMDB API Key
1. Sign up at [themoviedb.org](https://www.themoviedb.org/signup)
2. Go to Account Settings → API
3. Request an API key (free tier available)
4. Copy your API key and Access Token

#### AllDebrid API Key
1. Register at [alldebrid.com](https://alldebrid.com)
2. Login and navigate to API Keys section
3. Generate a new API key
4. Copy your API key

### Web Application Configuration

Create a `.env` file in the project root:

```env
VITE_TMDB_API_KEY=YOUR_TMDB_API_KEY
VITE_TMDB_ACCESS_TOKEN=YOUR_TMDB_V4_TOKEN
VITE_ALL_DEBRID_API_KEY=YOUR_ALL_DEBRID_API_KEY
VITE_ALL_DEBRID_AGENT=StreamYou
```

### Raspberry Pi Configuration

On Raspberry Pi, configure API keys through the web interface:

1. Open StreamYou
2. Click profile icon → **Settings**
3. Scroll to **API Configuration** section
4. Enter your TMDB API key
5. Enter your AllDebrid API key
6. Click **Save Changes**
7. Verify green status indicators appear

---

## 🎮 Usage

### Profile Management

**Creating a Profile:**
1. Click **Select Profile** or profile icon
2. Click **+ New Profile**
3. Choose an avatar (16 options available)
4. Enter name and birth date
5. Select 5 genre interests
6. Click **Create Profile**

**Switching Profiles:**
- Click profile icon in top-right
- Select different profile from list

### Content Discovery

**Homepage:**
- **Hero Banner**: Auto-rotating featured content with manual carousel
- **Continue Watching**: Resume in-progress content
- **Matched to You**: Personalized based on your genre preferences
- **Genre Rails**: Curated collections (Trending, Popular, Top Rated, etc.)

**Search:**
- Click search icon or press `/` key
- Use virtual keyboard (great for remotes!)
- Filter by: All, Movies, TV Shows, Actors
- Click result to view details

**My List:**
- Click **+ My List** on any title details page
- Access via profile menu → **My List**
- Remove with **- Remove from List** button

### Video Playback

**Starting Playback:**
1. Browse or search for content
2. Click on title card
3. View details and trailers
4. Click **Play** button
5. Select streaming source (if multiple available)
6. Video plays in fullscreen

**Playback Controls:**
- **Space**: Play/Pause
- **Arrow Left**: Rewind 10 seconds
- **Arrow Right**: Forward 10 seconds
- **F**: Toggle fullscreen
- **M**: Toggle mute
- **Escape**: Exit player

**Resume Watching:**
- StreamYou automatically saves your progress
- Content appears in "Continue Watching"
- Click to resume from last position
- Progress tracked per profile

### Settings

Access via profile menu → **Settings**

**API Configuration:**
- Enter/update TMDB API key
- Enter/update AllDebrid API key
- View connection status

**Playback Settings:**
- Preferred quality (Auto, 4K, 1080p, 720p, 480p)
- Auto-play next episode toggle

**System Control** (Raspberry Pi only):
- Launch RetroPie
- Launch Desktop
- Restart System
- Shutdown System

---

## 🎨 Features Deep Dive

### Profile System

**Multi-User Support:**
- Unlimited profiles per device
- Each profile has:
  - Custom avatar (16 options)
  - Individual watch history (up to 20 items)
  - Genre preferences (5 selections)
  - Age-based content filtering
  - Separate "My List"

**Age Filtering:**
- Content filtered by certification ratings
- Based on profile birth date
- Ensures age-appropriate recommendations

### Watch History & Progress

**Automatic Tracking:**
- Tracks playback position every few seconds
- Minimum watch time threshold (prevents accidental tracking)
- Smart completion detection (90%+ watched = complete)
- Profile-specific history

**Continue Watching:**
- Shows unfinished content across all pages
- Sorted by most recently watched
- Click to resume from exact timestamp
- Automatically removed when completed

### Content Discovery

**Hero Rotation:**
- Featured content with large backdrop
- Auto-rotates every 10 seconds
- Manual navigation with arrow buttons
- Displays title, rating, overview, genres

**Personalized Rails:**
- **Matched to You**: Based on genre preferences and age
- **Trending**: What's popular right now
- **Top Rated**: Highest-rated content
- **Genre-Specific**: Action, Comedy, Drama, Horror, Sci-Fi, etc.

**Advanced Search:**
- Virtual keyboard for TV/remote navigation
- Real-time results (800ms debounce)
- Filter by media type
- Actor search with filmography
- Keyboard and mouse/touch support

### Streaming Integration

**Multi-Source Resolution:**
- Primary: TMDB torrent scraping
- Secondary: AllDebrid instant availability
- Fallback: IMDb/Torrentio integration

**Quality Selection:**
- Automatic quality matching
- Prefers highest available quality
- Episode matching for TV shows
- Handles season packs and single episodes

**Playback Features:**
- Resume from saved timestamp
- Fullscreen playback
- Standard video controls
- Hardware acceleration (Raspberry Pi)

---

## 🛠️ Technical Architecture

### Frontend Stack
- **Vanilla JavaScript** – Fast, lightweight component system without framework overhead
- **Vite Build Pipeline** – Lightning-fast HMR and optimized production builds
- **Custom Design System** – Netflix-inspired UI components with CSS variables
- **Modular Architecture** – Organized component and API modules

### Services & Data Layer
- **TMDB Integration** – Metadata, artwork, trailers, external IDs via REST API
- **AllDebrid Connector** – Instant torrent/magnet link resolution
- **Local Storage** – Profile management, watch history, preferences
- **Caching System** – Smart preview data caching
- **Error Handling** – Graceful fallbacks with user-friendly messages

### Raspberry Pi Stack
- **Express.js Server** – Serves app and provides system control API
- **Systemd Service** – Auto-start on boot with restart on failure
- **Chromium Kiosk** – Fullscreen browser in kiosk mode
- **Matchbox WM** – Lightweight window manager
- **X Server** – Minimal X11 server for display

### Project Structure

```
StreamYou/
├── src/
│   ├── api/                 # API clients for TMDB and AllDebrid
│   │   ├── tmdb.js          # TMDB REST API client
│   │   ├── alldebrid.js     # AllDebrid API client
│   │   └── errors.js        # Error handling utilities
│   ├── components/          # UI component modules
│   │   ├── buttons.js       # Button component system
│   │   ├── headers.js       # Header navigation components
│   │   └── previews.js      # Preview card components
│   ├── utils/               # Utility functions
│   │   └── alldebrid-instant.js  # AllDebrid source fetching
│   └── app.js               # Main application logic
├── server.js                # Express server (Raspberry Pi)
├── splash.html              # Matrix rain splash screen
├── scripts/raspberry-pi/    # Raspberry Pi deployment scripts
│   ├── streamyou-install.sh       # Master installation script
│   ├── streamyou-debug.sh         # Master diagnostic script
│   ├── streamyou-kiosk-improved.sh # Kiosk launcher
│   ├── setup-controllers.sh       # Controller setup
│   ├── configure-wifi.sh          # WiFi configuration
│   └── config-cm5-optimized.txt   # CM5 boot config
├── public/                  # Static assets
├── dist/                    # Production build output
├── index.html               # Main HTML entry point
├── style.css                # Global styles
├── vite.config.mjs          # Vite configuration
└── package.json             # Dependencies and scripts
```

---

## 🔍 Troubleshooting

For comprehensive troubleshooting, see **[DEBUG.md](DEBUG.md)**.

### Quick Fixes

**Service won't start (Raspberry Pi):**
```bash
sudo systemctl status streamyou
sudo journalctl -u streamyou -n 50
```

**Black screen after boot:**
```bash
# Switch to tty2 (Ctrl+Alt+F2)
# Run diagnostic script
sudo ./scripts/raspberry-pi/streamyou-debug.sh
```

**Network issues:**
```bash
ping -c 4 8.8.8.8
sudo ./scripts/raspberry-pi/configure-wifi.sh
```

**Controller not working:**
```bash
jstest /dev/input/js0
sudo ./scripts/raspberry-pi/setup-controllers.sh
```

---

## 🔒 Privacy & Data

- **Local Storage Only** – All user data stored in browser local storage
- **No Server Backend** – Direct API calls to TMDB and AllDebrid from client
- **API Key Security** – Keys in environment variables, never committed to version control
- **Content Responsibility** – Users must ensure they have rights to access streamed content

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes and test thoroughly
4. Commit your changes (`git commit -m 'Add amazing feature'`)
5. Push to the branch (`git push origin feature/amazing-feature`)
6. Open a Pull Request

Please ensure your code follows the existing style and all features are tested before submitting.

---

## 📝 License

This project is for educational and personal use only. Ensure you comply with TMDB's terms of service and have appropriate rights to access streamed content.

---

## 📚 Additional Documentation

- **[DEBUG.md](DEBUG.md)** - Comprehensive troubleshooting guide
- **[BUTTON_SYSTEM_DOCS.md](BUTTON_SYSTEM_DOCS.md)** - Button component documentation
- **[HEADER_SYSTEM_DOCS.md](HEADER_SYSTEM_DOCS.md)** - Header component documentation

---

**Built with ❤️ using Vite, TMDB API, and AllDebrid**

**Special Thanks:**
- The Movie Database (TMDB) for comprehensive media metadata
- AllDebrid for streaming source resolution
- Raspberry Pi Foundation for amazing hardware
- Open source community for tools and libraries