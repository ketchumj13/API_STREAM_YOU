# Stream-You for Raspberry Pi CM5

A streaming companion designed for Raspbian OS on the Raspberry Pi Compute Module 5 (CM5). Stream-You delivers a living-room experience with a React-based interface, fast Vite tooling, and a native Linux wrapper powered by Tauri for lightning-fast performance on embedded hardware.

---

## 🚀 Features

### Core Functionality
- **Living-Room UI** – Remote-friendly React interface tailored to HDMI displays and 10-foot navigation
- **Smart Recommendations** – AI-assisted catalog rails driven by viewing analytics
- **Watch Progress Sync** – Resume any title with precise position tracking
- **Provider Multiplexing** – Real-Debrid, manual HLS, and community streaming sources in one place
- **Offline-Ready Packaging** – Tauri bundle runs without a desktop manager and starts full screen on boot

### User Experience
- **Continue Watching** – High-visibility rail for unfinished content
- **Personalized Rows** – Genre, mood, and popularity filters tuned to the household profile
- **Powerful Search** – Title, cast, keywords, and release filters with instant suggestions
- **My List** – Curate and prioritize picks in a private queue
- **Viewing Insights** – Spotlight what you stream most with weekly highlights

---

## 🛠️ Technical Architecture

### Frontend Stack
- **React 18 + TypeScript** – Component-driven UI with hooks and suspense-ready data flows
- **Vite Build Pipeline** – Blazing-fast HMR and esbuild transforms for iterative development on the CM5
- **Tailwind/Styled System Ready** – Pluggable styling with dark-mode defaults tuned for TV panels

### Native Shell (Tauri)
- **Rust Core** – Lightweight WebView2 wrapper targeting `aarch64-unknown-linux-gnu`
- **Custom Commands** – Secure bridge for torrent resolution, credential storage, and playback launchers
- **Auto-Updater Hooks** – Optional OTA updates via configurable provider endpoints

### Services & Data Layer
- **TMDB Integrations** – Metadata, artwork, and trailers via REST adapters
- **Debrid Connectors** – Real-Debrid and AllDebrid REST clients with rate limiting and retry logic
- **Storage** – Encrypted provider tokens in the OS keyring plus persistent watch history in SQLite
- **Telemetry** – Structured logs and optional Prometheus exporter for fleet monitoring
- **Client SDKs** – Modular fetch layers in `src/api/tmdb.js` and `src/api/alldebrid.js` with caching, toast surfacing, and graceful offline fallbacks

---

## 🧱 Hardware & OS Requirements
- Raspberry Pi Compute Module 5 with 32-bit or 64-bit Raspbian Bookworm (desktop or lite)
- Minimum 4 GB RAM for smooth video preview thumbnails
- GPU-enabled configuration (V3D) and Chromium dependencies for WebView
- HDMI-connected display and Bluetooth/USB input device for remote navigation

---

## ⚙️ Prerequisites
Install the following on Raspbian before building:

- Node.js 20+ (use `nvm` or `asdf` for ARM64 binaries)
- pnpm 9+ (recommended) or npm/yarn
- Rust toolchain with `aarch64-unknown-linux-gnu` target:
  ```bash
  rustup target add aarch64-unknown-linux-gnu
  ```
- Tauri CLI:
  ```bash
  cargo install tauri-cli
  ```
- System packages:
  ```bash
  sudo apt install libwebkit2gtk-4.1-dev build-essential libssl-dev \
    libayatana-appindicator3-dev librsvg2-dev
  ```

---

## 🔑 API Keys & Configuration
Create a `.env` file in the project root (copy from `.env.example`) with the following keys:

```env
VITE_TMDB_API_KEY=YOUR_TMDB_API_KEY
VITE_TMDB_ACCESS_TOKEN=YOUR_TMDB_V4_TOKEN # Optional but recommended when using OAuth flows
VITE_REAL_DEBRID_CLIENT_ID=YOUR_REAL_DEBRID_CLIENT_ID
VITE_ALL_DEBRID_API_KEY=YOUR_ALL_DEBRID_API_KEY
VITE_ALL_DEBRID_AGENT=StreamYouCM5 # Must match your registered AllDebrid agent name
VITE_APP_BASE_URL=http://localhost:1420
VITE_DEFAULT_STREAM_LINK= # Optional: fallback magnet or hoster URL for demo playback

# Optional telemetry endpoints
VITE_SENTRY_DSN=
VITE_PROM_REMOTE_WRITE=
```

Tauri-specific secrets live in `src-tauri/tauri.conf.json` or `tauri.conf.json5`. Never commit production tokens—reference them with the config `tauri > bundle > resources` or environment variables during build (`TAURI_PRIVATE_KEY`, etc.).

---

## 🗂️ Project Structure

```
Stream-You/
├── src/                     # React UI (routes, components, hooks)
│   ├── api/                 # TMDB & AllDebrid REST clients and caching helpers
│   └── components/          # Hero, preview, and control systems for the TV UI
├── src-tauri/               # Rust shell (commands, configuration, updater)
├── public/                  # Static assets served by Vite
├── scripts/                 # Tooling & deployment utilities
├── tests/                   # Playwright + Vitest specs
├── package.json             # App dependencies and scripts
├── pnpm-lock.yaml           # Deterministic installs
└── vite.config.ts           # Build and dev server settings
```

---

## 🎯 Getting Started on Raspbian
1. **Clone the repository** onto your CM5 or development machine.
2. **Install dependencies:**
   ```bash
   pnpm install
   ```
3. **Configure environment:**
   ```bash
   cp .env.example .env
   nano .env
   ```
4. **Run the Vite dev server** (ideal when iterating with SSH + VS Code):
   ```bash
   pnpm dev -- --host 0.0.0.0 --port 1420
   ```
5. **Launch the Tauri shell** in development:
   ```bash
   pnpm tauri dev
   ```

When developing remotely, forward port `1420` through SSH to inspect the React UI in a browser while the CM5 renders the native window.

---

## 📦 Packaging for CM5
Build an optimized ARM64 bundle directly on the Pi (recommended) or via cross-compilation:

```bash
pnpm tauri build --target aarch64-unknown-linux-gnu
```

The output `.AppImage` and `.deb` live in `src-tauri/target/release/bundle/`. Copy the artifacts to `/opt/stream-you` or deploy via your preferred device management tool. For kiosk setups, enable auto-launch with a systemd service that calls the packaged binary on boot.

---

## 🔄 Continuous Deployment Tips
- Integrate GitHub Actions runners on ARM64 for reproducible builds
- Cache pnpm store and Rust artifacts to reduce CI times
- Sign releases with `TAURI_PRIVATE_KEY` for secure OTA updates
- Optionally publish `.deb` artifacts to a self-hosted APT repo for fleet updates

---

## 🔒 Compliance & Privacy
- **Content Responsibility** – Users must ensure they have rights to stream the media they access
- **Data Locality** – Watch history and analytics remain on-device unless remote sync is enabled
- **Secure Storage** – Provider tokens stored via Tauri’s keyring API leveraging Linux Secret Service
- **Telemetry Opt-In** – All metrics integrations are disabled by default

---

## 🧠 Future Enhancements
- Voice-control support through ALSA-compatible microphones
- HDR metadata passthrough for compatible displays
- Offline-first caching of key art and metadata
- Hardware-accelerated video player integration via GStreamer or MPV

---

## 🤝 Contributing
1. Fork the repository and create a feature branch.
2. Follow the existing coding standards (ESLint + Prettier enforced via CI).
3. Add or update unit and end-to-end tests (Vitest + Playwright).
4. Submit a pull request with a concise description and screenshots when relevant.
5. Use Issues for bug reports and feature requests. Include hardware details (CM5 variant, RAM, attached storage) and the exact Raspbian build.

---

**Built with ❤️ for Raspberry Pi Compute Module 5**