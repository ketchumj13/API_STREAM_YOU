````markdown
# StreamYou

A modern streaming web application with a Netflix-style interface. StreamYou provides a living-room TV experience with personalized recommendations, watch history tracking, and multi-provider streaming source integration powered by TMDB and AllDebrid.

---

## 🚀 Features

### Core Functionality
- **Netflix-Style UI** – Modern, responsive interface with smooth animations and TV-optimized navigation
- **Smart Recommendations** – Personalized content rails based on user profiles and viewing preferences
- **Watch Progress Tracking** – Continue watching from where you left off with precise position sync
- **Multi-Source Streaming** – Integrates TMDB metadata with AllDebrid instant availability
- **Profile System** – Multiple user profiles with individual watch history and genre preferences

### User Experience
- **Continue Watching** – Quick resume for unfinished content across all pages
- **Personalized Content** – "Matched to You" rails based on profile genre preferences and age ratings
- **Advanced Search** – Virtual on-screen keyboard with filters for Movies, TV Shows, and Actors
- **My List** – Save and organize favorite titles for easy access
- **Hero Rotation** – Auto-rotating featured content with manual carousel control

---

## 🛠️ Technical Architecture

### Frontend Stack
- **Vanilla JavaScript** – Fast, lightweight component system without framework overhead
- **Vite Build Pipeline** – Lightning-fast HMR and optimized production builds with code splitting
- **Custom Design System** – Netflix-inspired UI components with CSS custom properties for theming
- **Modular Architecture** – Organized component and API modules for maintainability

### Services & Data Layer
- **TMDB Integration** – Comprehensive metadata, artwork, trailers, and external IDs via REST API
- **AllDebrid Connector** – Instant torrent/magnet link resolution with multi-source support
- **Local Storage** – Profile management, watch history, and user preferences stored client-side
- **Caching System** – Smart preview data caching to minimize API calls
- **Error Handling** – Graceful fallbacks for missing data with user-friendly error messages

---

## 🧱 Requirements
- Modern web browser with ES6+ support (Chrome, Firefox, Safari, Edge)
- Node.js 18+ for development
- npm or pnpm package manager
- TMDB API key (free tier available)
- AllDebrid API key (optional, for streaming sources)

---

## ⚙️ Prerequisites
Install the following for development:

- **Node.js 18+** (use `nvm` or download from [nodejs.org](https://nodejs.org))
- **npm** (comes with Node.js) or **pnpm** (recommended):
  ```bash
  npm install -g pnpm
  ```

---

## 🔑 API Keys & Configuration
Create a `.env` file in the project root with the following keys:

```env
VITE_TMDB_API_KEY=YOUR_TMDB_API_KEY
VITE_TMDB_ACCESS_TOKEN=YOUR_TMDB_V4_TOKEN
VITE_ALL_DEBRID_API_KEY=YOUR_ALL_DEBRID_API_KEY
VITE_ALL_DEBRID_AGENT=StreamYou
VITE_DEFAULT_STREAM_LINK=  # Optional fallback stream URL
```

**Getting API Keys:**
1. **TMDB**: Sign up at [themoviedb.org](https://www.themoviedb.org/signup) and request an API key from your account settings
2. **AllDebrid**: Register at [alldebrid.com](https://alldebrid.com) and generate an API key from your account

---

## 🗂️ Project Structure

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
├── public/                  # Static assets
├── examples/                # Example assets (logos, images)
├── dist/                    # Production build output
├── index.html               # Main HTML entry point
├── style.css                # Global styles and design system
├── vite.config.mjs          # Vite configuration
├── package.json             # Dependencies and scripts
└── README.md                # This file
```

---

## 🎯 Getting Started

1. **Clone the repository:**
   ```bash
   git clone https://github.com/ketchumj13/API_STREAM_YOU.git
   cd API_STREAM_YOU
   ```

2. **Install dependencies:**
   ```bash
   npm install
   # or with pnpm
   pnpm install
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
   The optimized build will be in the `dist/` directory

---

## 📦 Available Scripts

- **`npm run dev`** - Start development server with hot module replacement
- **`npm run build`** - Create optimized production build
- **`npm run preview`** - Preview production build locally

---

## 🎨 Key Features Deep Dive

### Profile System
- Multiple user profiles with custom avatars
- Age-based content filtering (certification ratings)
- Individual genre preferences for personalized recommendations
- Separate watch history per profile

### Watch History
- Automatic progress tracking with minimum watch time threshold
- Smart completion detection (doesn't show completed content in "Continue Watching")
- Resume from exact timestamp across all devices
- Profile-specific history with up to 20 recent items

### Content Discovery
- **Hero Rotation**: Auto-rotating featured content on homepage with manual navigation
- **Matched to You**: Personalized rails based on profile genres and age ratings
- **Genre Rails**: Curated collections for Action, Comedy, Drama, Sci-Fi, and more
- **Continue Watching**: Quick access to in-progress content across all pages

### Search Functionality
- Virtual on-screen keyboard for TV/remote navigation
- Real-time search with 800ms debounce
- Filter by media type (Movies, TV Shows, Actors)
- Keyboard and mouse/touch support

### Streaming Integration
- Multi-source resolution via TMDB scraping and AllDebrid
- Automatic quality selection and file matching for TV episodes
- Fallback to IMDb/Torrentio when TMDB sources unavailable
- Resume playback with precise timestamp seeking

---

## 🔒 Privacy & Data
- **Local Storage Only** – All user data (profiles, watch history, preferences) stored in browser local storage
- **No Server Backend** – Direct API calls to TMDB and AllDebrid from client
- **API Key Security** – Keys stored in environment variables, never committed to version control
- **Content Responsibility** – Users must ensure they have rights to access streamed content

---

## 🎮 Usage Tips

### Navigation
- Use arrow keys or mouse/touch to navigate
- Click/tap on content cards to view details
- Use the search feature for quick content discovery
- Create profiles for different family members

### Keyboard Shortcuts (Video Player)
- **Space**: Play/Pause
- **Arrow Left/Right**: Skip backward/forward 10 seconds
- **F**: Toggle fullscreen
- **M**: Toggle mute
- **Escape**: Exit player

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

This project is for educational and personal use only. Ensure you comply with TMDB's terms of service and have appropriate rights to access streaming content.

---

**Built with ❤️ using Vite, TMDB API, and AllDebrid**