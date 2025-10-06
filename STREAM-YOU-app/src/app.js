import { streamYouButtons } from './components/buttons.js';
import { streamYouHeaders } from './components/headers.js';
import './components/previews.js';
import { tmdbClient, buildImageUrl } from './api/tmdb.js';
import { allDebridClient } from './api/alldebrid.js';
import { fetchAllDebridSources } from './utils/alldebrid-instant.js';
import { ERROR_CODES, IntegrationError } from './api/errors.js';
import { SystemAPI } from './api/system.js';

const FALLBACK_BACKDROP = 'https://images.unsplash.com/photo-1525185837256-3c54c75de7f4?w=1400&h=800&fit=crop';
const FALLBACK_POSTER = 'https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?w=800&h=450&fit=crop';
const FALLBACK_OVERVIEW = 'StreamYou dynamic data is loading. Configure your API keys to hydrate this module automatically.';
const DEFAULT_STREAM_LINK = import.meta.env.VITE_DEFAULT_STREAM_LINK || '';

const ROUTES = Object.freeze({
  WHOS_WATCHING: 'whos_watching',
  CREATE_PROFILE: 'create_profile',
  ACCOUNT_HOME: 'account_homepage',
  TV_SHOWS: 'tv_shows_page',
  MOVIES: 'movies_page',
  MY_LIST: 'my_list_page',
  SEARCH: 'search_page',
  TV_DETAILS: 'tvshow_details',
  MOVIE_DETAILS: 'movie_details',
  ACTIVE_PLAYER_DEFAULT: 'active_player_page_default',
  ACTIVE_PLAYER_PAUSED: 'active_player_page_paused',
});

const DEFAULT_PROFILE = Object.freeze({
  id: 'alex',
  name: 'Alex',
  avatar: '/avatars/01.png',
  birthdate: '1990-01-01',
  genres: [],
});

const flowState = {
  currentRoute: ROUTES.WHOS_WATCHING,
  previousRoute: null,
  profile: { ...DEFAULT_PROFILE },
  selection: null,
  playback: null,
  resumeTimestamp: null,
};

// Make flowState available globally for resume functionality
window.flowState = flowState;

// Hero rotation system
const HERO_ROTATION_INTERVAL = 15000; // 15 seconds
const heroRotationState = {
  homeTimer: null,
  tvTimer: null,
  movieTimer: null,
  homeIndex: 0,
  tvIndex: 0,
  movieIndex: 0,
  homeContent: [], // Will contain alternating TV/Movie
  tvContent: [], // Top 10 TV shows
  movieContent: [], // Top 10 movies
  manualMode: false // When true, stops auto-rotation
};

// Watch History Management
const WATCH_HISTORY_KEY = 'sy-watch-history';
const MAX_WATCH_HISTORY = 20;
const TV_COMPLETION_THRESHOLD = 5 * 60; // 5 minutes in seconds
const MOVIE_COMPLETION_THRESHOLD = 10 * 60; // 10 minutes in seconds
const MIN_WATCH_TIME = 60; // 1 minute in seconds - minimum time to be added to continue watching

// Watch history item structure:
// {
//   id: string,
//   tmdbId: number,
//   mediaType: 'movie' | 'tv',
//   title: string,
//   posterPath: string,
//   timestamp: number, // seconds watched
//   duration: number, // total duration in seconds
//   source: string, // streaming source used
//   sourceUrl: string, // actual streaming URL
//   watchedAt: string, // ISO timestamp when last watched
//   profileId: string, // which profile watched it
//   seasonNumber?: number, // for TV shows
//   episodeNumber?: number, // for TV shows
//   episodeName?: string // for TV shows
// }

const previewDataCache = new Map();
let initialised = false;
let editModeActive = false;
let flowPages = [];
let hasFocusedFlow = false;
const sourceSelectionState = {
  container: null,
  list: null,
  title: null,
  subtitle: null,
  empty: null,
  context: null,
  streams: [],
};
const playerState = {
  isReady: false,
  container: null,
  video: null,
  hud: null,
  overlay: null,
  title: null,
  quality: null,
  host: null,
  hostInline: null,
  size: null,
  progressBar: null,
  elapsed: null,
  duration: null,
  hideTimeout: null, // Timer for auto-hiding controls
  paused: {
    container: null,
    hud: null,
    backdrop: null,
    title: null,
    overview: null,
    progressBar: null,
    elapsed: null,
    remaining: null,
    quality: null,
    host: null,
    size: null,
    resumeButton: null,
  },
};

// Toast notification system
function showToast(message, type = 'info') {
  // Remove existing toast
  const existing = document.querySelector('.sy-toast');
  if (existing) {
    existing.remove();
  }

  const toast = document.createElement('div');
  toast.className = `sy-toast sy-toast--${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  // Trigger animation
  requestAnimationFrame(() => {
    toast.classList.add('sy-toast--visible');
  });

  // Auto-remove
  setTimeout(() => {
    toast.classList.remove('sy-toast--visible');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function ready(callback) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', callback, { once: true });
  } else {
    callback();
  }
}

ready(() => {
  if (initialised) return;
  initialised = true;
  loadProfiles(); // Load profiles from localStorage
  renderProfilesGrid(); // Render profiles on Who's Watching page
  initFlowNavigation();
  initSourceModal();
  initSettingsModal();
  initCreateProfileForm();
  initPlayerShell();
  updateProfileContext(flowState.profile);
  bootstrap().catch((error) => {
    console.error('Failed to bootstrap StreamYou app', error);
    showToast('Unable to load dynamic data. Check the console for details.', 'error');
  });
  initDemoHandlers();
  registerGlobalEventListeners();
  
  // Cleanup hero rotations on page unload
  window.addEventListener('beforeunload', stopAllHeroRotations);
});

function initFlowNavigation() {
  flowPages = Array.from(document.querySelectorAll('.sy-flow-page[data-route]'));
  if (!flowPages.length) {
    return;
  }

  const chooseProfileButtons = document.querySelectorAll('[data-action="choose-profile"]');
  // console.log('[StreamYou] Found profile buttons:', chooseProfileButtons.length);
  chooseProfileButtons.forEach((button) => {
    button.addEventListener('click', () => {
  // console.log('[StreamYou] Profile clicked:', button.dataset.profileName);
      
      // Load full profile data from localStorage
      const profileId = button.dataset.profileId || DEFAULT_PROFILE.id;
      const profiles = loadProfiles();
      const fullProfile = profiles.find(p => p.id === profileId);
      
      const profile = fullProfile || {
        id: button.dataset.profileId || DEFAULT_PROFILE.id,
        name: button.dataset.profileName || DEFAULT_PROFILE.name,
        avatar: button.dataset.profileAvatar || DEFAULT_PROFILE.avatar,
        genres: [],
        birthdate: null,
      };
      
      flowState.profile = profile;
      updateProfileContext(profile);
      setRoute(ROUTES.ACCOUNT_HOME);
      showToast(`Welcome back, ${profile.name}!`, 'success');
      
      // Load personalized content for home page after route is set
      setTimeout(async () => {
  // console.log('[PROFILE SELECT] Loading personalized content for home page...');
  // console.log('[PROFILE SELECT] Profile genres:', flowState.profile?.genres);
        
        // Load continue watching for this profile
        updateContinueWatchingRail();
        
        // Load matched content
        await loadMatchedToYouRail('home');
        
      }, 300);
    });
  });

  document.querySelectorAll('[data-action="manage-profiles"]').forEach((button) => {
    button.addEventListener('click', () => {
      toggleEditMode();
    });
  });

  document.querySelectorAll('[data-action="add-profile"]').forEach((button) => {
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
  // console.log('[StreamYou] Add profile clicked');
  // console.log('[StreamYou] Setting route to:', ROUTES.CREATE_PROFILE);
  // console.log('[StreamYou] flowPages count:', flowPages.length);
      setRoute(ROUTES.CREATE_PROFILE);
      // Set max date for birthdate to today
      const birthdateInput = document.getElementById('profile-birthdate');
      if (birthdateInput) {
        birthdateInput.max = new Date().toISOString().split('T')[0];
      }
    });
  });

  document.querySelectorAll('[data-action="back-to-profiles"]').forEach((button) => {
    button.addEventListener('click', () => setRoute(ROUTES.WHOS_WATCHING));
  });

  document.querySelectorAll('[data-action="back-to-home"]').forEach((button) => {
    button.addEventListener('click', () => setRoute(ROUTES.ACCOUNT_HOME));
  });

  document.querySelectorAll('[data-action="play-movie"]').forEach((button) => {
    button.addEventListener('click', handlePlayMovie);
  });

  document.querySelectorAll('[data-flow-card]').forEach((card) => {
    card.addEventListener('click', handleFlowCardClick);
  });

  // Initialize profile dropdown
  initProfileDropdown();

  setRoute(flowState.currentRoute);
  focusInitialFlowSection();
}

function initProfileDropdown() {
  const dropdowns = document.querySelectorAll('[data-profile-dropdown]');
  if (!dropdowns.length) return;

  dropdowns.forEach(dropdown => {
    const toggleButton = dropdown.querySelector('[data-action="toggle-profile-menu"]');
    const menu = dropdown.querySelector('[data-profile-menu]');
    
    if (!toggleButton || !menu) return;

    // Toggle dropdown
    toggleButton.addEventListener('click', (e) => {
      e.stopPropagation();
      const isExpanded = toggleButton.getAttribute('aria-expanded') === 'true';
      
      if (isExpanded) {
        closeProfileMenu(dropdown);
      } else {
        openProfileMenu(dropdown);
      }
    });

    // Handle menu item clicks
    menu.addEventListener('click', (e) => {
      const item = e.target.closest('[data-action]');
      if (!item) return;

      const action = item.dataset.action;
      
      switch (action) {
        case 'open-settings':
          openSettingsModal();
          closeProfileMenu(dropdown);
          break;
        case 'switch-user':
          setRoute(ROUTES.WHOS_WATCHING);
          closeProfileMenu(dropdown);
          break;
        case 'launch-retropie':
          showToast('Launching RetroPie...', 'info');
          closeProfileMenu(dropdown);
          // Add actual RetroPie launch logic here
          break;
        case 'launch-raspbian':
          showToast('Launching Raspbian...', 'info');
          closeProfileMenu(dropdown);
          // Add actual Raspbian launch logic here
          break;
      }
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) {
        closeProfileMenu(dropdown);
      }
    });

    // Close on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeProfileMenu(dropdown);
      }
    });
  });

  function openProfileMenu(dropdown) {
    const toggleButton = dropdown.querySelector('[data-action="toggle-profile-menu"]');
    const menu = dropdown.querySelector('[data-profile-menu]');
    
    menu.hidden = false;
    toggleButton.setAttribute('aria-expanded', 'true');
  }

  function closeProfileMenu(dropdown) {
    const toggleButton = dropdown.querySelector('[data-action="toggle-profile-menu"]');
    const menu = dropdown.querySelector('[data-profile-menu]');
    
    menu.hidden = true;
    toggleButton.setAttribute('aria-expanded', 'false');
  }
}

// Profile Management
function loadProfiles() {
  try {
    const stored = localStorage.getItem('sy-profiles');
    const profiles = stored ? JSON.parse(stored) : [];
    return profiles;
  } catch (error) {
    console.error('Failed to load profiles:', error);
    return [];
  }
}

function saveProfiles(profiles) {
  try {
    localStorage.setItem('sy-profiles', JSON.stringify(profiles));
    return true;
  } catch (error) {
    console.error('Failed to save profiles:', error);
    showToast('Failed to save profile', 'error');
    return false;
  }
}

function deleteProfile(profileId) {
  const profiles = loadProfiles();
  const filteredProfiles = profiles.filter(p => p.id !== profileId);
  
  if (saveProfiles(filteredProfiles)) {
    showToast('Profile deleted successfully', 'success');
    renderProfilesGrid();
  }
}

function toggleEditMode() {
  editModeActive = !editModeActive;
  const profilesGrid = document.querySelector('.sy-flow-profile-grid');
  const manageButton = document.querySelector('[data-action="manage-profiles"]');
  
  if (!profilesGrid || !manageButton) return;
  
  if (editModeActive) {
    profilesGrid.classList.add('edit-mode');
    manageButton.textContent = 'Done';
    
    // Add delete buttons to all profile cards (except add profile)
    const profileCards = profilesGrid.querySelectorAll('[data-action="choose-profile"]');
    profileCards.forEach(card => {
      // Add delete button if not already present
      if (!card.querySelector('.sy-profile-delete')) {
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'sy-profile-delete';
        deleteBtn.type = 'button';
        deleteBtn.innerHTML = '<span class="sy-icon sy-icon--circle-error"></span>';
        deleteBtn.onclick = (e) => {
          e.stopPropagation();
          const profileId = card.dataset.profileId;
          const profileName = card.dataset.profileName;
          showDeleteConfirmation(profileId, profileName);
        };
        card.appendChild(deleteBtn);
      }
    });
  } else {
    profilesGrid.classList.remove('edit-mode');
    manageButton.textContent = 'Manage Profiles';
    
    // Remove delete buttons
    const profileCards = profilesGrid.querySelectorAll('[data-action="choose-profile"]');
    profileCards.forEach(card => {
      const deleteBtn = card.querySelector('.sy-profile-delete');
      if (deleteBtn) {
        deleteBtn.remove();
      }
    });
  }
}

function showDeleteConfirmation(profileId, profileName) {
  const modal = document.getElementById('delete-profile-modal');
  const nameSpan = document.getElementById('delete-profile-name');
  const yesBtn = document.getElementById('delete-profile-yes');
  
  if (modal && nameSpan && yesBtn) {
    nameSpan.textContent = profileName;
    modal.hidden = false;
    
    // Set up one-time click handlers
    const handleYes = () => {
      deleteProfile(profileId);
      modal.hidden = true;
      yesBtn.removeEventListener('click', handleYes);
    };
    
    const handleNo = () => {
      modal.hidden = true;
      yesBtn.removeEventListener('click', handleYes);
    };
    
    yesBtn.addEventListener('click', handleYes);
    document.getElementById('delete-profile-no').addEventListener('click', handleNo, { once: true });
  }
}

function renderProfilesGrid() {
  const profiles = loadProfiles();
  const profilesGrid = document.querySelector('.sy-flow-profile-grid');
  if (!profilesGrid) return;
  
  // Clear existing profile buttons (keep add button)
  const existingProfiles = profilesGrid.querySelectorAll('[data-action="choose-profile"]');
  existingProfiles.forEach(el => el.remove());
  
  // Get the add button
  const addButton = profilesGrid.querySelector('[data-action="add-profile"]');
  
  // Add profile buttons
  profiles.forEach(profile => {
    const button = document.createElement('button');
    button.className = 'sy-flow-profile';
    button.type = 'button';
    button.dataset.action = 'choose-profile';
    button.dataset.profileId = profile.id;
    button.dataset.profileName = profile.name;
    button.dataset.profileAvatar = profile.avatar;
    
    button.innerHTML = `
      <img src="${profile.avatar}" alt="${profile.name} profile avatar" loading="lazy" />
      <span>${profile.name}</span>
    `;
    
    // Add click listener
    button.addEventListener('click', () => {
      if (editModeActive) return; // Prevent profile selection in edit mode
      
  // console.log('[StreamYou] Profile clicked:', profile.name);
      flowState.profile = profile;
      updateProfileContext(profile);
      setRoute(ROUTES.ACCOUNT_HOME);
      showToast(`Welcome back, ${profile.name}!`, 'success');
    });
    
    // Insert before add button
    if (addButton) {
      profilesGrid.insertBefore(button, addButton);
    } else {
      profilesGrid.appendChild(button);
    }
  });
  
  // Re-apply edit mode UI if active
  if (editModeActive) {
    const profileCards = profilesGrid.querySelectorAll('[data-action="choose-profile"]');
    profileCards.forEach(card => {
      if (!card.querySelector('.sy-profile-delete')) {
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'sy-profile-delete';
        deleteBtn.type = 'button';
        deleteBtn.innerHTML = '<span class="sy-icon sy-icon--circle-error"></span>';
        deleteBtn.onclick = (e) => {
          e.stopPropagation();
          const profileId = card.dataset.profileId;
          const profileName = card.dataset.profileName;
          showDeleteConfirmation(profileId, profileName);
        };
        card.appendChild(deleteBtn);
      }
    });
  }
}

function calculateAge(birthdate) {
  const today = new Date();
  const birth = new Date(birthdate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

function getAgeRating(age) {
  if (age < 7) return 'G';
  if (age < 13) return 'PG';
  if (age < 17) return 'PG-13';
  if (age < 18) return 'R';
  return 'NC-17';
}

// Create Profile Form
function initCreateProfileForm() {
  const form = document.querySelector('[data-create-profile-form]');
  if (!form) return;

  // Avatar selection
  const avatarSelector = form.querySelector('[data-avatar-selector]');
  const avatarInput = form.querySelector('#profile-avatar');
  
  if (avatarSelector) {
    avatarSelector.querySelectorAll('.sy-avatar-option').forEach((option) => {
      option.addEventListener('click', () => {
        avatarSelector.querySelectorAll('.sy-avatar-option').forEach(opt => opt.classList.remove('selected'));
        option.classList.add('selected');
        avatarInput.value = option.dataset.avatar;
      });
    });
    // Select first avatar by default
    avatarSelector.querySelector('.sy-avatar-option')?.classList.add('selected');
  }

  // Genre selection
  const genreSelector = form.querySelector('[data-genre-selector]');
  const genreInput = form.querySelector('#profile-genres');
  const genreCount = form.querySelector('[data-genre-count]');
  const selectedGenres = [];

  if (genreSelector) {
    genreSelector.querySelectorAll('.sy-genre-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const genreId = parseInt(chip.dataset.genre, 10); // Convert to number
        
        if (chip.classList.contains('selected')) {
          // Deselect
          chip.classList.remove('selected');
          const index = selectedGenres.indexOf(genreId);
          if (index > -1) selectedGenres.splice(index, 1);
        } else {
          // Select (max 5)
          if (selectedGenres.length < 5) {
            chip.classList.add('selected');
            selectedGenres.push(genreId);
          } else {
            showToast('Maximum 5 genres allowed', 'warning');
          }
        }

        // Update count
        if (genreCount) {
          genreCount.textContent = `${selectedGenres.length} of 5 selected`;
        }

        // Update input
        genreInput.value = JSON.stringify(selectedGenres);

        // Enable/disable unselected chips
        genreSelector.querySelectorAll('.sy-genre-chip').forEach((c) => {
          if (!c.classList.contains('selected')) {
            c.disabled = selectedGenres.length >= 5;
          }
        });
      });
    });
  }

  // Cancel button
  form.querySelector('[data-action="cancel-create-profile"]')?.addEventListener('click', () => {
    form.reset();
    selectedGenres.length = 0;
    if (genreCount) genreCount.textContent = '0 of 5 selected';
    avatarSelector?.querySelectorAll('.sy-avatar-option').forEach(opt => opt.classList.remove('selected'));
    avatarSelector?.querySelector('.sy-avatar-option')?.classList.add('selected');
    genreSelector?.querySelectorAll('.sy-genre-chip').forEach(c => {
      c.classList.remove('selected');
      c.disabled = false;
    });
    setRoute(ROUTES.WHOS_WATCHING);
  });

  // Form submission
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const formData = new FormData(form);
    const name = formData.get('name');
    const avatar = formData.get('avatar');
    const birthdate = formData.get('birthdate');
    const genres = JSON.parse(formData.get('genres') || '[]');

    // Create profile
    const profile = {
      id: `user_${Date.now()}`,
      name,
      avatar,
      birthdate,
      genres,
      age: calculateAge(birthdate),
      contentRating: getAgeRating(calculateAge(birthdate)),
      createdAt: new Date().toISOString(),
    };

    // Save to profiles
    const profiles = loadProfiles();
    profiles.push(profile);
    saveProfiles(profiles);
    
    // Update profiles grid
    renderProfilesGrid();

    // Set as active profile
    flowState.profile = profile;
    updateProfileContext(profile);

    // Show success and navigate
    showToast(`Profile "${name}" created successfully!`, 'success');
    
    // Reset form
    form.reset();
    selectedGenres.length = 0;
    if (genreCount) genreCount.textContent = '0 of 5 selected';
    avatarSelector?.querySelectorAll('.sy-avatar-option').forEach(opt => opt.classList.remove('selected'));
    avatarSelector?.querySelector('.sy-avatar-option')?.classList.add('selected');
    genreSelector?.querySelectorAll('.sy-genre-chip').forEach(c => {
      c.classList.remove('selected');
      c.disabled = false;
    });

    // Navigate to home
    setRoute(ROUTES.ACCOUNT_HOME);
  });
}

function initSourceModal() {
  const container = document.querySelector('[data-source-modal]');
  if (!container) {
    return;
  }

  sourceSelectionState.container = container;
  sourceSelectionState.list = container.querySelector('[data-source-list]');
  sourceSelectionState.title = container.querySelector('[data-source-title]');
  sourceSelectionState.subtitle = container.querySelector('[data-source-subtitle]');
  sourceSelectionState.empty = container.querySelector('[data-source-empty]');

  container.addEventListener('click', (event) => {
    const action = event.target?.dataset?.action;
    if (action === 'close-source-modal') {
      closeSourceModal({ reason: 'dismiss' });
    }
  });

  if (sourceSelectionState.list) {
    sourceSelectionState.list.addEventListener('click', handleSourceOptionClick);
  }

  document.addEventListener('keydown', handleSourceModalKeydown);
}

function openSourceModal({ title, subtitle, streams = [], context } = {}) {
  const container = sourceSelectionState.container;
  if (!container) {
    return false;
  }

  sourceSelectionState.context = context || null;
  sourceSelectionState.streams = Array.isArray(streams) ? streams.slice() : [];

  if (sourceSelectionState.title) {
    sourceSelectionState.title.textContent = title || 'Select a source';
  }
  if (sourceSelectionState.subtitle) {
    sourceSelectionState.subtitle.textContent = subtitle || 'Choose a host and quality to start playback.';
  }

  renderSourceOptions();

  container.hidden = false;
  document.body.classList.add('sy-modal-open');

  const firstOption = container.querySelector('.sy-source-option');
  if (firstOption) {
    requestAnimationFrame(() => firstOption.focus());
  }

  return true;
}

function closeSourceModal({ preserveContext = false } = {}) {
  const container = sourceSelectionState.container;
  if (!container || container.hidden) {
    return;
  }

  container.hidden = true;
  document.body.classList.remove('sy-modal-open');

  if (sourceSelectionState.list) {
    sourceSelectionState.list.innerHTML = '';
  }
  if (sourceSelectionState.empty) {
    sourceSelectionState.empty.hidden = true;
  }

  if (!preserveContext) {
    sourceSelectionState.context = null;
  }
  sourceSelectionState.streams = [];
}

// Settings Modal Management
function initSettingsModal() {
  const container = document.querySelector('[data-settings-modal]');
  if (!container) {
    return;
  }

  // Load saved settings from localStorage
  loadSettings();
  
  // Initialize genre selector
  initSettingsGenreSelector();
  
  // Initialize avatar selector
  initSettingsAvatarSelector();

  // Wire up event listeners
  container.addEventListener('click', (event) => {
    const action = event.target?.closest('[data-action]')?.dataset?.action;
    if (action === 'close-settings') {
      closeSettingsModal();
    } else if (action === 'save-settings') {
      saveSettings();
    } else if (action === 'switch-profile') {
      closeSettingsModal();
      setRoute('whos_watching');
    } else if (action === 'open-settings') {
      openSettingsModal();
    } else if (action === 'launch-retropie') {
      handleLaunchRetroPie();
    } else if (action === 'launch-desktop') {
      handleLaunchDesktop();
    } else if (action === 'restart-system') {
      handleRestartSystem();
    } else if (action === 'shutdown-system') {
      handleShutdownSystem();
    }
  });

  // Global listener for settings button
  document.addEventListener('click', (event) => {
    const action = event.target?.closest('[data-action]')?.dataset?.action;
    if (action === 'open-settings') {
      openSettingsModal();
    }
  });

  // Auto-detect current profile
  updateActiveProfileDisplay();
}

function initSettingsAvatarSelector() {
  const avatarSelector = document.querySelector('[data-settings-avatar-selector]');
  if (!avatarSelector) return;

  avatarSelector.querySelectorAll('.sy-avatar-option').forEach(option => {
    option.addEventListener('click', () => {
      // Remove selection from all
      avatarSelector.querySelectorAll('.sy-avatar-option').forEach(opt => {
        opt.classList.remove('selected');
      });
      
      // Select clicked avatar
      option.classList.add('selected');
    });
  });
}

function initSettingsGenreSelector() {
  const genreSelector = document.querySelector('[data-settings-genre-selector]');
  const genreCount = document.querySelector('[data-settings-genre-count]');
  
  if (!genreSelector) return;
  
  genreSelector.querySelectorAll('.sy-genre-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (!flowState.profile) {
        showToast('Please select a profile first', 'warning');
        return;
      }
      
      const genreId = chip.dataset.genre;
      const profile = flowState.profile;
      const genres = profile.genres || [];
      
      if (chip.classList.contains('selected')) {
        // Deselect
        chip.classList.remove('selected');
        const index = genres.indexOf(genreId);
        if (index > -1) genres.splice(index, 1);
      } else {
        // Select (max 5)
        if (genres.length < 5) {
          chip.classList.add('selected');
          genres.push(genreId);
        } else {
          showToast('Maximum 5 genres allowed', 'warning');
          return;
        }
      }
      
      // Update profile
      profile.genres = genres;
      
      // Save profiles
      const profiles = loadProfiles();
      const profileIndex = profiles.findIndex(p => p.id === profile.id);
      if (profileIndex !== -1) {
        profiles[profileIndex] = profile;
        saveProfiles(profiles);
      }
      
      // Update count
      if (genreCount) {
        genreCount.textContent = `${genres.length} of 5 selected`;
      }
      
      // Enable/disable unselected chips
      genreSelector.querySelectorAll('.sy-genre-chip').forEach((c) => {
        if (!c.classList.contains('selected')) {
          c.disabled = genres.length >= 5;
        }
      });
      
      showToast('Genre preferences updated', 'success');
      
      // Refresh content with new genre preferences
      hydrateHeroCard().catch(console.error);
      hydratePreviewCarousel('trending').catch(console.error);
    });
  });
}

function openSettingsModal() {
  const container = document.querySelector('[data-settings-modal]');
  if (!container) {
    return;
  }

  container.hidden = false;
  document.body.classList.add('sy-modal-open');
  
  // Load current profile data
  if (flowState.profile) {
    // Load profile name
    const nameInput = container.querySelector('#settings-profile-name');
    if (nameInput) {
      nameInput.value = flowState.profile.name || '';
    }
    
    // Load birth date
    const birthdateInput = container.querySelector('#settings-birthdate');
    if (birthdateInput && flowState.profile.birthdate) {
      birthdateInput.value = flowState.profile.birthdate;
    }
    
    // Load avatar selection
    const avatarSelector = container.querySelector('[data-settings-avatar-selector]');
    if (avatarSelector && flowState.profile.avatar) {
      avatarSelector.querySelectorAll('.sy-avatar-option').forEach(option => {
        option.classList.remove('selected');
        if (option.dataset.avatar === flowState.profile.avatar) {
          option.classList.add('selected');
        }
      });
    }
    
    // Load genre preferences
    if (flowState.profile.genres) {
      const genreSelector = container.querySelector('[data-settings-genre-selector]');
      const genreCount = container.querySelector('[data-settings-genre-count]');
      
      if (genreSelector) {
        // Clear all selections
        genreSelector.querySelectorAll('.sy-genre-chip').forEach(chip => {
          chip.classList.remove('selected');
          chip.disabled = false;
        });
        
        // Apply current selections
        flowState.profile.genres.forEach(genreId => {
          const chip = genreSelector.querySelector(`[data-genre="${genreId}"]`);
          if (chip) chip.classList.add('selected');
        });
        
        // Update count
        if (genreCount) {
          genreCount.textContent = `${flowState.profile.genres.length} of 5 selected`;
        }
        
        // Disable unselected if at limit
        if (flowState.profile.genres.length >= 5) {
          genreSelector.querySelectorAll('.sy-genre-chip:not(.selected)').forEach(chip => {
            chip.disabled = true;
          });
        }
      }
    }
  }
  
  // Load app settings
  loadSettings();

  // Focus first input
  const firstInput = container.querySelector('input, select');
  if (firstInput) {
    requestAnimationFrame(() => firstInput.focus());
  }
}

function closeSettingsModal() {
  const container = document.querySelector('[data-settings-modal]');
  if (!container || container.hidden) {
    return;
  }

  container.hidden = true;
  document.body.classList.remove('sy-modal-open');
}

function loadSettings() {
  try {
    const saved = localStorage.getItem('sy-settings');
    const settings = saved ? JSON.parse(saved) : {};

    // Populate form
    const tmdbKey = document.getElementById('settings-tmdb-key');
    const alldebridKey = document.getElementById('settings-alldebrid-key');
    const autoPlay = document.getElementById('settings-auto-play');
    const quality = document.getElementById('settings-quality');

    if (tmdbKey) tmdbKey.value = settings.tmdbKey || import.meta.env.VITE_TMDB_API_KEY || '';
    if (alldebridKey) alldebridKey.value = settings.alldebridKey || import.meta.env.VITE_ALL_DEBRID_API_KEY || '';
    if (autoPlay) autoPlay.checked = settings.autoPlay !== false;
    if (quality) quality.value = settings.quality || 'auto';

    // Update status indicators
    updateSettingsStatus('tmdb', tmdbKey?.value);
    updateSettingsStatus('alldebrid', alldebridKey?.value);
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
}

function saveSettings() {
  try {
    // Save app settings
    const tmdbKey = document.getElementById('settings-tmdb-key')?.value || '';
    const alldebridKey = document.getElementById('settings-alldebrid-key')?.value || '';
    const autoPlay = document.getElementById('settings-auto-play')?.checked || false;
    const quality = document.getElementById('settings-quality')?.value || 'auto';

    const settings = {
      tmdbKey,
      alldebridKey,
      autoPlay,
      quality,
      savedAt: new Date().toISOString()
    };

    localStorage.setItem('sy-settings', JSON.stringify(settings));

    // Update status
    updateSettingsStatus('tmdb', tmdbKey);
    updateSettingsStatus('alldebrid', alldebridKey);

    // Save profile information
    if (flowState.profile) {
      const profileName = document.getElementById('settings-profile-name')?.value;
      const birthdate = document.getElementById('settings-birthdate')?.value;
      const avatarSelector = document.querySelector('[data-settings-avatar-selector]');
      const selectedAvatar = avatarSelector?.querySelector('.sy-avatar-option.selected');
      const genreSelector = document.querySelector('[data-settings-genre-selector]');
      const selectedGenres = Array.from(genreSelector?.querySelectorAll('.sy-genre-chip.selected') || [])
        .map(chip => parseInt(chip.dataset.genre, 10)); // Convert to numbers

      // Update profile data
      if (profileName) flowState.profile.name = profileName;
      if (birthdate) flowState.profile.birthdate = birthdate;
      if (selectedAvatar) flowState.profile.avatar = selectedAvatar.dataset.avatar;
      if (selectedGenres.length > 0) flowState.profile.genres = selectedGenres;

      // Save updated profile
      const profiles = loadProfiles();
      const profileIndex = profiles.findIndex(p => p.id === flowState.profile.id);
      if (profileIndex !== -1) {
        profiles[profileIndex] = flowState.profile;
        saveProfiles(profiles);
        
        // Update UI
        updateProfileContext(flowState.profile);
        updateActiveProfileDisplay();
        
        // Reload Matched to You rail with updated preferences - determine page type
        const currentPage = document.querySelector('[data-page-id].active')?.dataset.pageId;
        const pageType = currentPage === 'tv_shows_page' ? 'tv' : currentPage === 'movies_page' ? 'movie' : 'home';
        loadMatchedToYouRail(pageType);
      }
    }

    showToast('Settings saved successfully', 'success');
    
    // Close modal
    setTimeout(() => {
      closeSettingsModal();
    }, 500);
  } catch (error) {
    console.error('Failed to save settings:', error);
    showToast('Failed to save settings', 'error');
  }
}

function updateSettingsStatus(type, value) {
  const status = document.querySelector(`[data-status="${type}"]`);
  if (!status) return;

  if (value && value.length > 10) {
    status.textContent = `✓ Configured (ends in ${value.slice(-4)})`;
    status.dataset.state = 'success';
  } else if (value) {
    status.textContent = '⚠ Key seems incomplete';
    status.dataset.state = 'warning';
  } else {
    status.textContent = '';
    status.dataset.state = '';
  }
}

function updateActiveProfileDisplay() {
  const profileDisplay = document.querySelector('[data-active-profile]');
  if (profileDisplay && flowState.profile) {
    profileDisplay.textContent = `Signed in as ${flowState.profile.name}`;
  }
}

// Auto-hide controls functions
function showPlayerHUD() {
  if (!playerState.hud || !playerState.container) return;
  
  // Remove hidden class
  playerState.hud.classList.remove('sy-player-hud--hidden');
  playerState.container.style.cursor = 'default';
  
  // Clear existing timeout
  if (playerState.hideTimeout) {
    clearTimeout(playerState.hideTimeout);
    playerState.hideTimeout = null;
  }
  
  // Set new timeout to hide after 2 seconds
  playerState.hideTimeout = setTimeout(() => {
    hidePlayerHUD();
  }, 2000);
}

function hidePlayerHUD() {
  if (!playerState.hud || !playerState.container) return;
  
  // Only hide if video is playing (not paused)
  if (playerState.video && !playerState.video.paused) {
    playerState.hud.classList.add('sy-player-hud--hidden');
    playerState.container.style.cursor = 'none';
  }
}

function setupAutoHideControls() {
  if (!playerState.container) return;
  
  // Show HUD on mouse movement
  playerState.container.addEventListener('mousemove', showPlayerHUD);
  
  // Show HUD on mouse enter
  playerState.container.addEventListener('mouseenter', showPlayerHUD);
  
  // Show HUD on any click
  playerState.container.addEventListener('click', showPlayerHUD);
  
  // Show HUD on touch (for touch devices)
  playerState.container.addEventListener('touchstart', showPlayerHUD);
  
  // Show HUD when video is paused
  if (playerState.video) {
    playerState.video.addEventListener('pause', () => {
      if (playerState.hideTimeout) {
        clearTimeout(playerState.hideTimeout);
        playerState.hideTimeout = null;
      }
      showPlayerHUD();
    });
    
    // Start auto-hide timer when video plays
    playerState.video.addEventListener('play', () => {
      showPlayerHUD(); // Show initially, then will auto-hide
    });
  }
  
  // Initial show with auto-hide
  showPlayerHUD();
}

function setupProgressBarSeek() {
  const progressContainer = document.querySelector('[data-player-progress]');
  if (!progressContainer || !playerState.video) return;

  const progressTrack = progressContainer.querySelector('.sy-player-progress__track');
  if (!progressTrack) return;

  let isSeeking = false;

  function seekToPosition(event) {
    const rect = progressTrack.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const percent = Math.max(0, Math.min(1, clickX / rect.width));
    const seekTime = percent * playerState.video.duration;
    
    if (isFinite(seekTime)) {
      playerState.video.currentTime = seekTime;
      syncPlayerProgress();
    }
  }

  function showSeekingState() {
    progressContainer.classList.add('sy-player-progress--seeking');
  }

  function hideSeekingState() {
    progressContainer.classList.remove('sy-player-progress--seeking');
  }

  // Click to seek
  progressTrack.addEventListener('click', (e) => {
    e.stopPropagation(); // Prevent triggering other click handlers
    showSeekingState();
    seekToPosition(e);
    setTimeout(hideSeekingState, 500);
  });

  // Drag to seek
  progressTrack.addEventListener('mousedown', (e) => {
    e.preventDefault();
    isSeeking = true;
    showSeekingState();
    seekToPosition(e);
  });

  document.addEventListener('mousemove', (e) => {
    if (isSeeking) {
      seekToPosition(e);
    }
  });

  document.addEventListener('mouseup', () => {
    if (isSeeking) {
      isSeeking = false;
      hideSeekingState();
    }
  });

  // Touch support for mobile
  progressTrack.addEventListener('touchstart', (e) => {
    e.preventDefault();
    showSeekingState();
    const touch = e.touches[0];
    const rect = progressTrack.getBoundingClientRect();
    const clickX = touch.clientX - rect.left;
    const percent = Math.max(0, Math.min(1, clickX / rect.width));
    const seekTime = percent * playerState.video.duration;
    
    if (isFinite(seekTime)) {
      playerState.video.currentTime = seekTime;
      syncPlayerProgress();
      setTimeout(hideSeekingState, 500);
    }
  });

  // Make cursor pointer on hover
  progressTrack.style.cursor = 'pointer';
  
  // Store reference for keyboard controls
  playerState.showSeekingIndicator = showSeekingState;
  playerState.hideSeekingIndicator = hideSeekingState;
}

function setupKeyboardControls() {
  if (!playerState.video) return;

  document.addEventListener('keydown', (e) => {
    // Only handle keyboard if we're on the player page
    const activeRoute = document.querySelector('[data-route]:not([hidden])');
    if (!activeRoute || activeRoute.getAttribute('data-route') !== ROUTES.ACTIVE_PLAYER_DEFAULT) {
      return;
    }

    // Prevent default for media keys
    const mediaKeys = ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyF', 'KeyM', 'KeyK'];
    if (mediaKeys.includes(e.code)) {
      e.preventDefault();
    }

    switch (e.code) {
      // Play/Pause
      case 'Space':
      case 'KeyK':
        togglePlayPause();
        showPlayerHUD();
        break;

      // Seek backward 10 seconds
      case 'ArrowLeft':
      case 'MediaRewind':
        if (playerState.showSeekingIndicator) playerState.showSeekingIndicator();
        adjustPlayerTime(-10);
        showPlayerHUD();
        setTimeout(() => {
          if (playerState.hideSeekingIndicator) playerState.hideSeekingIndicator();
        }, 500);
        break;

      // Seek forward 10 seconds
      case 'ArrowRight':
      case 'MediaFastForward':
        if (playerState.showSeekingIndicator) playerState.showSeekingIndicator();
        adjustPlayerTime(10);
        showPlayerHUD();
        setTimeout(() => {
          if (playerState.hideSeekingIndicator) playerState.hideSeekingIndicator();
        }, 500);
        break;

      // Seek backward 5 seconds (shorter skip)
      case 'KeyJ':
        if (playerState.showSeekingIndicator) playerState.showSeekingIndicator();
        adjustPlayerTime(-5);
        showPlayerHUD();
        setTimeout(() => {
          if (playerState.hideSeekingIndicator) playerState.hideSeekingIndicator();
        }, 500);
        break;

      // Seek forward 5 seconds (shorter skip)
      case 'KeyL':
        if (playerState.showSeekingIndicator) playerState.showSeekingIndicator();
        adjustPlayerTime(5);
        showPlayerHUD();
        setTimeout(() => {
          if (playerState.hideSeekingIndicator) playerState.hideSeekingIndicator();
        }, 500);
        break;

      // Volume up
      case 'ArrowUp':
        if (playerState.video.muted) {
          playerState.video.muted = false;
        }
        playerState.video.volume = Math.min(1, playerState.video.volume + 0.1);
        showPlayerHUD();
        break;

      // Volume down
      case 'ArrowDown':
        playerState.video.volume = Math.max(0, playerState.video.volume - 0.1);
        if (playerState.video.volume === 0) {
          playerState.video.muted = true;
        }
        showPlayerHUD();
        break;

      // Mute/Unmute
      case 'KeyM':
        toggleMute();
        showPlayerHUD();
        break;

      // Toggle fullscreen
      case 'KeyF':
        toggleFullscreen();
        break;

      // Seek to beginning
      case 'Home':
      case 'Digit0':
        if (playerState.video) {
          if (playerState.showSeekingIndicator) playerState.showSeekingIndicator();
          playerState.video.currentTime = 0;
          showPlayerHUD();
          setTimeout(() => {
            if (playerState.hideSeekingIndicator) playerState.hideSeekingIndicator();
          }, 500);
        }
        break;

      // Seek to end
      case 'End':
        if (playerState.video && playerState.video.duration) {
          if (playerState.showSeekingIndicator) playerState.showSeekingIndicator();
          playerState.video.currentTime = playerState.video.duration - 5;
          showPlayerHUD();
          setTimeout(() => {
            if (playerState.hideSeekingIndicator) playerState.hideSeekingIndicator();
          }, 500);
        }
        break;

      // Seek to percentage (1-9 = 10%-90%)
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
      case 'Digit4':
      case 'Digit5':
      case 'Digit6':
      case 'Digit7':
      case 'Digit8':
      case 'Digit9':
        if (playerState.video && playerState.video.duration) {
          if (playerState.showSeekingIndicator) playerState.showSeekingIndicator();
          const digit = parseInt(e.code.replace('Digit', ''));
          playerState.video.currentTime = (digit / 10) * playerState.video.duration;
          showPlayerHUD();
          setTimeout(() => {
            if (playerState.hideSeekingIndicator) playerState.hideSeekingIndicator();
          }, 500);
        }
        break;

      // Exit player (Escape)
      case 'Escape':
        if (document.fullscreenElement) {
          toggleFullscreen();
        } else {
          exitPlayerToHome();
        }
        break;
    }
  });

  // Show HUD when any gamepad/remote button is pressed
  window.addEventListener('gamepadconnected', () => {
  // console.log('[StreamYou] Gamepad/Remote connected');
  });
}

function toggleFullscreen() {
  if (!playerState.container) return;
  
  if (!document.fullscreenElement) {
    // Enter fullscreen
    if (playerState.container.requestFullscreen) {
      playerState.container.requestFullscreen();
    } else if (playerState.container.webkitRequestFullscreen) {
      playerState.container.webkitRequestFullscreen(); // Safari
    } else if (playerState.container.mozRequestFullScreen) {
      playerState.container.mozRequestFullScreen(); // Firefox
    } else if (playerState.container.msRequestFullscreen) {
      playerState.container.msRequestFullscreen(); // IE/Edge
    }
  } else {
    // Exit fullscreen
    if (document.exitFullscreen) {
      document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen(); // Safari
    } else if (document.mozCancelFullScreen) {
      document.mozCancelFullScreen(); // Firefox
    } else if (document.msExitFullscreen) {
      document.msExitFullscreen(); // IE/Edge
    }
  }
}

function togglePlayPause() {
  if (!playerState.video) return;
  
  if (playerState.video.paused) {
    // Resume playing
    playerState.video.play().catch(error => {
      console.warn('Play failed:', error);
    });
    updatePlayPauseButton(false); // Not paused
  } else {
    // Pause
    playerState.video.pause();
    updatePlayPauseButton(true); // Paused
  }
}

function updatePlayPauseButton(isPaused) {
  const pauseButtons = document.querySelectorAll('[data-action="player-pause"]');
  pauseButtons.forEach(button => {
    const icon = button.querySelector('.sy-icon');
    const label = button.querySelector('.sy-player-control__label');
    
    if (icon) {
      if (isPaused) {
        // Show play icon when paused
        icon.classList.remove('sy-icon--pause');
        icon.classList.add('sy-icon--play');
      } else {
        // Show pause icon when playing
        icon.classList.remove('sy-icon--play');
        icon.classList.add('sy-icon--pause');
      }
    }
    
    if (label) {
      label.textContent = isPaused ? 'Play' : 'Pause';
    }
    
    button.setAttribute('aria-label', isPaused ? 'Play video' : 'Pause video');
  });
}

function toggleMute() {
  if (!playerState.video) return;
  
  // Toggle muted state
  playerState.video.muted = !playerState.video.muted;
  
  // Update all audio button icons
  const audioButtons = document.querySelectorAll('[data-action="player-audio"]');
  audioButtons.forEach(button => {
    const icon = button.querySelector('.sy-icon');
    const label = button.querySelector('.sy-player-control__label');
    
    if (icon) {
      if (playerState.video.muted) {
        // Change to muted icon
        icon.classList.remove('sy-icon--sound');
        icon.classList.add('sy-icon--mute');
      } else {
        // Change to unmuted icon
        icon.classList.remove('sy-icon--mute');
        icon.classList.add('sy-icon--sound');
      }
    }
    
    if (label) {
      label.textContent = playerState.video.muted ? 'Unmute' : 'Mute';
    }
    
    // Update aria-label
    button.setAttribute('aria-label', playerState.video.muted ? 'Unmute audio' : 'Mute audio');
  });
}

function initPlayerShell() {
  const container = document.querySelector(`[data-route="${ROUTES.ACTIVE_PLAYER_DEFAULT}"]`);
  if (!container) {
    return;
  }

  playerState.container = container;
  playerState.video = container.querySelector('[data-player-video]');
  playerState.hud = container.querySelector('[data-player-hud]');
  playerState.overlay = container.querySelector('[data-player-overlay]');
  playerState.title = container.querySelector('[data-player-title]');
  playerState.quality = container.querySelector('[data-player-quality]');
  playerState.host = container.querySelector('[data-player-host]');
  playerState.hostInline = container.querySelector('[data-player-host-inline]');
  playerState.size = container.querySelector('[data-player-source-size]');
  playerState.progressBar = container.querySelector('[data-player-progress-bar]');
  playerState.elapsed = container.querySelector('[data-player-elapsed]');
  playerState.duration = container.querySelector('[data-player-duration]');
  playerState.isReady = true;

  container.querySelectorAll('[data-action="player-exit"]').forEach((button) => {
    button.addEventListener('click', exitPlayerToHome);
  });

  container.querySelectorAll('[data-action="player-pause"]').forEach((button) => {
    button.addEventListener('click', togglePlayPause);
  });

  container.querySelectorAll('[data-action="player-skip-back"]').forEach((button) => {
    button.addEventListener('click', () => adjustPlayerTime(-10));
  });

  container.querySelectorAll('[data-action="player-skip-forward"]').forEach((button) => {
    button.addEventListener('click', () => adjustPlayerTime(10));
  });

  container.querySelectorAll('[data-action="player-fullscreen"]').forEach((button) => {
    button.addEventListener('click', toggleFullscreen);
  });

  container.querySelectorAll('[data-action="player-audio"]').forEach((button) => {
    button.addEventListener('click', toggleMute);
  });
  
  container.querySelectorAll('[data-action="player-next-episode"]').forEach((button) => {
    button.addEventListener('click', handleNextEpisode);
  });

  if (playerState.video) {
    playerState.video.addEventListener('timeupdate', syncPlayerProgress);
    playerState.video.addEventListener('loadedmetadata', syncPlayerProgress);
    playerState.video.addEventListener('ended', queueNextEpisode);
    
    // Update play/pause button when video state changes
    playerState.video.addEventListener('play', () => updatePlayPauseButton(false));
    playerState.video.addEventListener('pause', () => updatePlayPauseButton(true));
  }

  // Auto-hide controls functionality
  setupAutoHideControls();

  // Setup seekable progress bar
  setupProgressBarSeek();

  // Setup keyboard/remote controls
  setupKeyboardControls();

  const pausedContainer = document.querySelector(`[data-route="${ROUTES.ACTIVE_PLAYER_PAUSED}"]`);
  if (pausedContainer) {
    playerState.paused.container = pausedContainer;
    playerState.paused.hud = pausedContainer.querySelector('[data-player-hud-paused]');
    playerState.paused.backdrop = pausedContainer.querySelector('[data-player-paused-backdrop]');
    playerState.paused.title = pausedContainer.querySelector('[data-player-paused-title]');
    playerState.paused.overview = pausedContainer.querySelector('[data-player-paused-overview]');
    playerState.paused.progressBar = pausedContainer.querySelector('[data-player-paused-progress]');
    playerState.paused.elapsed = pausedContainer.querySelector('[data-player-paused-elapsed]');
    playerState.paused.remaining = pausedContainer.querySelector('[data-player-paused-remaining]');
    playerState.paused.quality = pausedContainer.querySelector('[data-player-paused-quality]');
    playerState.paused.host = pausedContainer.querySelector('[data-player-paused-host]');
    playerState.paused.size = pausedContainer.querySelector('[data-player-paused-source-size]');
    playerState.paused.resumeButton = pausedContainer.querySelector('[data-action="player-resume"]');

    pausedContainer.querySelectorAll('[data-action="player-exit"]').forEach((button) => {
      button.addEventListener('click', exitPlayerToHome);
    });

    pausedContainer.querySelectorAll('[data-action="player-resume"]').forEach((button) => {
      button.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('syPlayerResumeRequested'));
      });
    });

    pausedContainer.querySelectorAll('[data-action="player-restart"]').forEach((button) => {
      button.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('syPlayerRestartRequested'));
      });
    });

    pausedContainer.querySelectorAll('[data-action="player-next-episode"]').forEach((button) => {
      button.addEventListener('click', handleNextEpisode);
    });
  }
}

function updatePlayerMeta({ title, quality, host, sizeLabel } = {}) {
  if (!playerState.isReady) return;

  if (playerState.title && title) {
    playerState.title.textContent = title;
  }

  if (playerState.quality) {
    if (quality) {
      playerState.quality.textContent = quality;
      playerState.quality.hidden = false;
    } else {
      playerState.quality.hidden = true;
    }
  }

  if (playerState.host) {
    if (host) {
      playerState.host.textContent = host;
      playerState.host.hidden = false;
    } else {
      playerState.host.hidden = true;
    }
  }

  if (playerState.hostInline) {
    const wrapper = playerState.hostInline.closest('span');
    if (host) {
      playerState.hostInline.textContent = host;
      if (wrapper) wrapper.hidden = false;
    } else if (wrapper) {
      wrapper.hidden = true;
    }
  }

  if (playerState.size) {
    if (sizeLabel) {
      playerState.size.textContent = sizeLabel;
      playerState.size.hidden = false;
    } else {
      playerState.size.hidden = true;
    }
  }
}

function exitPlayerToHome() {
  if (playerState.video) {
    try {
      playerState.video.pause();
    } catch (error) {
      console.warn('Unable to pause video on exit', error);
    }
    playerState.video.removeAttribute('src');
    playerState.video.load();
  }
  flowState.playback = null;
  
  // Return to the previous page (details page) if available, otherwise go home
  const previousRoute = flowState.previousRoute;
  const isFromDetails = previousRoute === ROUTES.TV_DETAILS || previousRoute === ROUTES.MOVIE_DETAILS;
  setRoute(isFromDetails ? previousRoute : ROUTES.ACCOUNT_HOME);
}

async function handleNextEpisode() {
  // console.log('[StreamYou] ========== handleNextEpisode CALLED ==========');
  
  const playback = flowState.playback;
  if (!playback) {
    console.error('[StreamYou] No playback data available');
    showToast('Unable to determine current episode.', 'error');
    return;
  }
  
  if (playback.mediaType !== 'tv') {
  // console.log('[StreamYou] Not a TV show, ignoring next episode request');
    return;
  }
  
  const currentSeason = playback.season;
  const currentEpisode = playback.episode;
  const showId = playback.details?.id || flowState.currentShowId;
  const showTitle = playback.details?.title || playback.details?.name || 'TV Show';
  
  // console.log('[StreamYou] Current playback:', { showId, showTitle, currentSeason, currentEpisode });
  
  if (!showId || !currentSeason || !currentEpisode) {
    console.error('[StreamYou] Missing episode data');
    showToast('Unable to determine current episode.', 'error');
    return;
  }
  
  try {
    // Fetch current season details to check episode count
    const seasonDetails = await tmdbClient.getSeasonEpisodes(showId, currentSeason);
    const episodeCount = seasonDetails.episodes?.length || 0;
    
  // console.log('[StreamYou] Season', currentSeason, 'has', episodeCount, 'episodes');
    
    let nextSeason = currentSeason;
    let nextEpisode = currentEpisode + 1;
    let nextEpisodeName = '';
    
    // Check if we need to move to the next season
    if (nextEpisode > episodeCount) {
  // console.log('[StreamYou] End of season', currentSeason, ', checking for next season...');
      
      // Try to get next season
      nextSeason = currentSeason + 1;
      nextEpisode = 1;
      
      try {
        const nextSeasonDetails = await tmdbClient.getSeasonEpisodes(showId, nextSeason);
        if (!nextSeasonDetails.episodes || nextSeasonDetails.episodes.length === 0) {
          showToast('You\'ve reached the end of the series!', 'info');
          return;
        }
        nextEpisodeName = nextSeasonDetails.episodes[0]?.name || '';
  // console.log('[StreamYou] Moving to Season', nextSeason, 'Episode', nextEpisode);
      } catch (error) {
        console.error('[StreamYou] Next season not available:', error);
        showToast('No more episodes available.', 'info');
        return;
      }
    } else {
      // Get episode name from current season
      const episodeData = seasonDetails.episodes?.find(ep => ep.episode_number === nextEpisode);
      nextEpisodeName = episodeData?.name || '';
  // console.log('[StreamYou] Next episode in same season:', nextEpisode, nextEpisodeName);
    }
    
    showToast(`Loading ${showTitle} S${nextSeason}E${nextEpisode}...`, 'info');
    
    // Create a synthetic play event for the next episode
    const playButton = document.createElement('button');
    playButton.dataset.tmdbId = showId;
    playButton.dataset.mediaType = 'tv';
    playButton.dataset.movieTitle = showTitle;
    playButton.dataset.season = nextSeason;
    playButton.dataset.episode = nextEpisode;
    playButton.dataset.episodeName = nextEpisodeName;
    
    const event = new CustomEvent('play-episode', {
      detail: {
        button: playButton,
        movieId: showId,
        mediaType: 'tv',
        movieTitle: showTitle,
        season: nextSeason,
        episode: nextEpisode,
        episodeName: nextEpisodeName
      }
    });
    
    // Close the player and trigger source selection
    exitPlayerToHome();
    
    // Small delay to let the player close before opening source modal
    setTimeout(() => {
      handlePlayMovie(event);
    }, 100);
    
  } catch (error) {
    console.error('[StreamYou] Error loading next episode:', error);
    showToast('Unable to load next episode. Try manually selecting it.', 'error');
  }
}

function updateNextEpisodeButton() {
  const playback = flowState.playback;
  const isTV = playback && playback.mediaType === 'tv' && playback.season && playback.episode;
  
  // Update both playing and paused state buttons
  const playingBtn = document.querySelector('[data-next-episode-btn]');
  const pausedBtn = document.querySelector('[data-next-episode-btn-paused]');
  
  if (playingBtn) {
    playingBtn.style.display = isTV ? 'block' : 'none';
  }
  if (pausedBtn) {
    pausedBtn.style.display = isTV ? 'block' : 'none';
  }
  
  // console.log('[StreamYou] Next Episode button visibility:', isTV ? 'visible' : 'hidden');
}

function adjustPlayerTime(deltaSeconds) {
  if (!playerState.video || Number.isNaN(deltaSeconds)) return;
  try {
    const newTime = Math.max(0, (playerState.video.currentTime || 0) + deltaSeconds);
    playerState.video.currentTime = newTime;
  } catch (error) {
    console.warn('Unable to adjust playback time', error);
  }
}

function syncPlayerProgress() {
  if (!playerState.video) return;
  const { currentTime = 0, duration = 0 } = playerState.video;
  if (playerState.progressBar) {
    const percent = duration ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
    playerState.progressBar.style.width = `${percent}%`;
  }
  if (playerState.elapsed) {
    playerState.elapsed.textContent = formatTimestamp(currentTime);
  }
  if (playerState.duration) {
    playerState.duration.textContent = duration ? formatTimestamp(duration) : '--:--';
  }
  if (flowState.playback) {
    flowState.playback.currentTime = currentTime;
    if (duration) {
      flowState.playback.duration = duration;
    }
  }
}

function updatePausedPlayerView({ title, overview, quality, host, sizeLabel, elapsed, duration, backdropUrl } = {}) {
  const paused = playerState.paused;
  if (!paused.container) return;

  if (paused.title && title) {
    paused.title.textContent = title;
  }
  if (paused.overview) {
    paused.overview.textContent = overview || 'Press resume to continue watching.';
  }

  if (paused.quality) {
    if (quality) {
      paused.quality.textContent = quality;
      paused.quality.hidden = false;
    } else {
      paused.quality.hidden = true;
    }
  }

  if (paused.host) {
    const hostLabel = host ? normalizeHostLabel(host) : '';
    if (hostLabel) {
      paused.host.textContent = hostLabel;
      paused.host.hidden = false;
    } else {
      paused.host.hidden = true;
    }
  }

  if (paused.size) {
    if (sizeLabel) {
      paused.size.textContent = sizeLabel;
      paused.size.hidden = false;
    } else {
      paused.size.hidden = true;
    }
  }

  if (paused.progressBar) {
    const percent = duration ? Math.min(100, Math.max(0, (elapsed / duration) * 100)) : 0;
    paused.progressBar.style.width = `${percent || 0}%`;
  }

  if (paused.elapsed) {
    paused.elapsed.textContent = formatTimestamp(elapsed || 0);
  }

  if (paused.remaining) {
    if (duration) {
      const remainingSeconds = Math.max(0, duration - (elapsed || 0));
      paused.remaining.textContent = `-${formatTimestamp(remainingSeconds)}`;
    } else {
      paused.remaining.textContent = '--:--';
    }
  }

  if (paused.backdrop && backdropUrl) {
    paused.backdrop.style.backgroundImage = `url('${backdropUrl}')`;
  }
}

async function beginPlaybackSession({ stream, context = {} } = {}) {
  if (!stream || !stream.sourceUrl) {
    showToast('That source is missing a stream link. Pick another option.', 'error');
    return;
  }

  const mediaType = context.mediaType || flowState.selection?.mediaType || 'movie';
  const details = context.details || flowState.selection?.details || null;
  const title = context.title || flowState.selection?.title || details?.title || details?.name || stream.label || 'Selected Title';
  const overview = details?.overview || FALLBACK_OVERVIEW;
  const backdropUrl = buildImageUrl(details?.backdrop_path || details?.poster_path, 'w1280') || FALLBACK_BACKDROP;
  const normalizedHost = normalizeHostLabel(stream.host) || 'Direct Stream';
  const qualityLabel = stream.quality || 'Auto';
  const sizeLabel = stream.sizeLabel || null;
  
  // Extract episode info for TV shows
  const season = context.season;
  const episode = context.episode;
  const episodeTitle = context.episodeTitle;
  
  // Build display title with episode info for TV shows
  let displayTitle = title;
  if (mediaType === 'tv' && season && episode) {
    const episodeInfo = `S${season} · E${episode}`;
    displayTitle = episodeTitle 
      ? `${title} · ${episodeInfo} · ${episodeTitle}`
      : `${title} · ${episodeInfo}`;
  }

  // If the sourceUrl is a magnet link, unlock it with AllDebrid first
  let finalStreamUrl = stream.sourceUrl;
  
  if (finalStreamUrl.startsWith('magnet:') && allDebridClient.isConfigured()) {
    try {
      showToast('Uploading torrent to AllDebrid...', 'info');
      
      // Step 1: Upload the magnet to AllDebrid
      const uploadResult = await allDebridClient.uploadMagnet(finalStreamUrl);
  // console.log('[StreamYou] AllDebrid upload result:', uploadResult);
      
      if (!uploadResult || !uploadResult.magnets || uploadResult.magnets.length === 0) {
        showToast('AllDebrid could not process this torrent. Try another source.', 'error');
        return;
      }

      const magnet = uploadResult.magnets[0];
      const magnetId = magnet.id;
  // console.log('[StreamYou] Magnet ID:', magnetId);

      // Step 2: Wait for the magnet to be ready and get file list
      showToast('Getting torrent files...', 'info');
      const statusResult = await allDebridClient.getMagnetStatus(magnetId);
  // console.log('[StreamYou] AllDebrid status result:', statusResult);
      
      if (!statusResult || !statusResult.magnets) {
        showToast('Could not get torrent status. Try another source.', 'error');
        return;
      }

      const magnetStatus = statusResult.magnets;
      const links = magnetStatus.links || [];
  // console.log('[StreamYou] Available links:', links);
      
      if (links.length === 0) {
        showToast('No files found in this torrent. Try another source.', 'error');
        return;
      }

      // Step 3: Filter for video files only
      const videoExtensions = ['.mp4', '.mkv', '.avi', '.mov', '.m4v', '.webm', '.flv'];
      const videoFiles = links.filter(file => {
        const filename = file.filename || '';
        return videoExtensions.some(ext => filename.toLowerCase().endsWith(ext));
      });
      
  // console.log('[StreamYou] Video files found:', videoFiles.length, videoFiles);
      
      if (videoFiles.length === 0) {
        showToast('No video files found in this torrent. Try another source.', 'error');
        return;
      }
      
      // For TV shows, filter by season/episode pattern (e.g., S01E01)
      let mainFile;
      const season = context.season;
      const episode = context.episode;
      
      if (mediaType === 'tv' && season && episode) {
        const episodePattern = `S${String(season).padStart(2, '0')}E${String(episode).padStart(2, '0')}`;
  // console.log('[StreamYou] Filtering for TV episode pattern:', episodePattern);
        
        const matchingFiles = videoFiles.filter(file => {
          const filename = file.filename || '';
          return filename.includes(episodePattern);
        });
        
  // console.log('[StreamYou] Matching episode files:', matchingFiles.length, matchingFiles);
        
        if (matchingFiles.length > 0) {
          // If multiple matches, take the largest (best quality)
          const sortedMatches = matchingFiles.sort((a, b) => (b.size || 0) - (a.size || 0));
          mainFile = sortedMatches[0];
  // console.log('[StreamYou] Selected episode file:', mainFile);
        } else {
          // No exact match, try alternative patterns (1x01, 01x01, etc.)
          const altPattern1 = `${season}x${String(episode).padStart(2, '0')}`;
          const altPattern2 = `${String(season).padStart(2, '0')}x${String(episode).padStart(2, '0')}`;
          
          const altMatching = videoFiles.filter(file => {
            const filename = file.filename || '';
            return filename.includes(altPattern1) || filename.includes(altPattern2);
          });
          
          if (altMatching.length > 0) {
            mainFile = altMatching.sort((a, b) => (b.size || 0) - (a.size || 0))[0];
  // console.log('[StreamYou] Selected episode file (alt pattern):', mainFile);
          } else {
            showToast(`Episode ${episodePattern} not found in this torrent. Try another source.`, 'warning');
            return;
          }
        }
      } else {
        // For movies or when no episode specified, take the largest video file
        const sortedVideoFiles = videoFiles.sort((a, b) => (b.size || 0) - (a.size || 0));
        mainFile = sortedVideoFiles[0];
  // console.log('[StreamYou] Selected video file (largest):', mainFile);
      }
      
      const fileLink = mainFile.link;
  // console.log('[StreamYou] File link (needs unlock):', fileLink);
      
      if (!fileLink) {
        showToast('Could not get file link from AllDebrid. Try another source.', 'error');
        return;
      }

      // Step 4: Unlock the file link to get the direct stream URL
      showToast('Getting direct stream URL...', 'info');
      const unlockResult = await allDebridClient.unlock(fileLink);
  // console.log('[StreamYou] Unlock result:', unlockResult);
      
      finalStreamUrl = unlockResult.streamUrl || unlockResult.link;
  // console.log('[StreamYou] Final stream URL:', finalStreamUrl);
      
      if (!finalStreamUrl) {
        showToast('Could not get stream URL from AllDebrid. Try another source.', 'error');
        return;
      }
      
      showToast('Torrent unlocked! Starting playback...', 'success');
    } catch (error) {
      console.error('[StreamYou] Failed to unlock magnet with AllDebrid:', error);
      showToast('Failed to unlock torrent. Try another source or check your AllDebrid account.', 'error');
      return;
    }
  }

  flowState.playback = {
    mediaType,
    title: displayTitle,
    overview,
    quality: qualityLabel,
    host: normalizedHost,
    sizeLabel,
    sourceUrl: finalStreamUrl,
    streamId: stream.id,
    backdrop: backdropUrl,
    currentTime: 0,
    duration: null,
    details,
    season,
    episode,
    episodeTitle,
  };

  // Initialize watch tracking data
  let posterPath = buildImageUrl(details?.poster_path, 'w500') || buildImageUrl(details?.backdrop_path, 'w500');
  let seasonPosterPath = null;
  
  // For TV shows, try to get season-specific artwork
  if (mediaType === 'tv' && details?.id && season) {
    try {
  // console.log(`[WATCH SESSION] Fetching season ${season} artwork for show ID ${details.id}`);
      const seasonDetails = await tmdbClient.getSeasonEpisodes(details.id, season, { 
        searchParams: { language: 'en-US' }, 
        ttlMs: 300000 // 5 minute cache
      });
      
      if (seasonDetails?.poster_path) {
        seasonPosterPath = buildImageUrl(seasonDetails.poster_path, 'w500');
  // console.log(`[WATCH SESSION] Using season poster: ${seasonPosterPath}`);
      }
    } catch (error) {
      console.warn('[WATCH SESSION] Could not fetch season artwork:', error);
    }
  }
  
  const watchData = {
    tmdbId: details?.id,
    mediaType,
    title: title, // Store original title (without episode info)
    posterPath: posterPath, // Series artwork fallback
    seasonPosterPath: seasonPosterPath, // Season-specific artwork (priority)
    timestamp: 0,
    duration: null,
    sourceUrl: finalStreamUrl,
    seasonNumber: season,
    episodeNumber: episode,
    episodeName: episodeTitle,
    lastWatched: new Date().toISOString(),
  };
  
  // Store current watch session for progress tracking
  flowState.currentWatchSession = watchData;

  updatePlayerMeta({
    title: displayTitle,
    quality: qualityLabel,
    host: normalizedHost,
    sizeLabel,
  });
  applyPlayerBackdrop(backdropUrl);

  updatePausedPlayerView({
    title: displayTitle,
    overview,
    quality: qualityLabel,
    host: normalizedHost,
    sizeLabel,
    elapsed: 0,
    duration: 0,
    backdropUrl,
  });
  
  // Update Next Episode button visibility
  updateNextEpisodeButton();

  if (playerState.video) {
    try {
      playerState.video.pause();
    } catch (error) {
      console.warn('Unable to pause previous stream', error);
    }
    
    // Clear previous source completely
    playerState.video.innerHTML = ''; // Remove any <source> elements
    playerState.video.removeAttribute('src');
    playerState.video.load();
    
    // Try using a source element for better codec detection
    const source = document.createElement('source');
    source.src = finalStreamUrl;
    source.type = 'video/mp4'; // Most AllDebrid streams are mp4
    playerState.video.appendChild(source);
    
    playerState.video.load();
    playerState.video.currentTime = 0;
    
    // Add error handler to debug playback issues
    playerState.video.onerror = function(e) {
      console.error('[StreamYou] Video playback error:', {
        error: playerState.video.error,
        code: playerState.video.error?.code,
        message: playerState.video.error?.message,
        src: finalStreamUrl,
        networkState: playerState.video.networkState,
        readyState: playerState.video.readyState
      });
    };
    
    // Add loadedmetadata to check video tracks
    playerState.video.onloadedmetadata = function() {
      // console.log('[StreamYou] Video metadata loaded:', {
      //   duration: playerState.video.duration,
      //   videoWidth: playerState.video.videoWidth,
      //   videoHeight: playerState.video.videoHeight,
      //   hasVideo: playerState.video.videoWidth > 0,
      //   hasAudio: true
      // });
      
      // Check if we have video dimensions
      if (playerState.video.videoWidth === 0 || playerState.video.videoHeight === 0) {
        console.error('[StreamYou] No video track detected - this might be an audio-only stream!');
        showToast('This stream appears to be audio-only. Try a different source.', 'error');
      }
    };
    
    // Add loadeddata event to confirm video is ready
    playerState.video.onloadeddata = function() {
  // console.log('[StreamYou] Video data loaded, ready to play');
      
      // Update watch session with duration
      if (flowState.currentWatchSession && playerState.video.duration) {
        flowState.currentWatchSession.duration = playerState.video.duration;
      }
      
      // Check if we need to resume from a specific timestamp
      if (window.flowState.resumeTimestamp && window.flowState.resumeTimestamp > 0) {
        const resumeTime = window.flowState.resumeTimestamp;
  // console.log(`[RESUME] Seeking to timestamp: ${resumeTime}s`);
        
        // Wait a bit for the video to be fully ready, then seek
        setTimeout(() => {
          if (playerState.video && !isNaN(playerState.video.duration) && resumeTime < playerState.video.duration) {
            playerState.video.currentTime = resumeTime;
            showToast(`Resumed from ${formatTime(resumeTime)}`, 'success');
  // console.log(`[RESUME] Successfully resumed at ${resumeTime}s`);
          } else {
  // console.log(`[RESUME] Cannot seek to ${resumeTime}s - video duration: ${playerState.video.duration}s`);
          }
          // Clear the resume timestamp after use
          window.flowState.resumeTimestamp = null;
        }, 500);
      }
    };
    
    // Add progress tracking for watch history
    playerState.video.ontimeupdate = function() {
      if (flowState.currentWatchSession && playerState.video.currentTime) {
        flowState.currentWatchSession.timestamp = playerState.video.currentTime;
        flowState.currentWatchSession.lastWatched = new Date().toISOString();
      }
    };
    
    // Track when user ends/exits streaming
    playerState.video.onended = function() {
  // console.log('[StreamYou] Video playback ended');
      if (flowState.currentWatchSession) {
        handleStreamingExit();
      }
    };
    
    playerState.video.onpause = function() {
  // console.log('[StreamYou] Video paused');
      if (flowState.currentWatchSession && flowState.profile?.id) {
        // Save progress when paused (for resume capability)
        addToWatchHistory(flowState.profile.id, flowState.currentWatchSession);
      }
    };
  }

  setRoute(ROUTES.ACTIVE_PLAYER_DEFAULT);
  syncPlayerProgress();

  if (playerState.video) {
    try {
      await playerState.video.play();
    } catch (error) {
      console.warn('Autoplay rejected', error);
      showToast('Autoplay was blocked. Press Resume to start playback.', 'warning');
    }
  }
}

function applyPlayerBackdrop(backdropUrl) {
  if (playerState.overlay) {
    if (backdropUrl) {
      playerState.overlay.style.setProperty('--sy-player-backdrop', `url('${backdropUrl}')`);
    } else {
      playerState.overlay.style.removeProperty('--sy-player-backdrop');
    }
  }
  if (playerState.paused.backdrop && backdropUrl) {
    playerState.paused.backdrop.style.backgroundImage = `url('${backdropUrl}')`;
  }
}

function showPausedPlayer() {
  if (!flowState.playback) return;
  const currentTime = playerState.video ? playerState.video.currentTime || 0 : flowState.playback.currentTime || 0;
  const duration = playerState.video?.duration || flowState.playback.duration || 0;

  if (playerState.video) {
    try {
      playerState.video.pause();
    } catch (error) {
      console.warn('Unable to pause video', error);
    }
  }

  flowState.playback.currentTime = currentTime;
  if (duration) {
    flowState.playback.duration = duration;
  }
  
  // Update watch session with current progress
  if (flowState.currentWatchSession && flowState.profile?.id) {
    flowState.currentWatchSession.timestamp = currentTime;
    flowState.currentWatchSession.duration = duration;
    addToWatchHistory(flowState.profile.id, flowState.currentWatchSession);
  }

  updatePausedPlayerView({
    title: flowState.playback.title,
    overview: flowState.playback.overview,
    quality: flowState.playback.quality,
    host: flowState.playback.host,
    sizeLabel: flowState.playback.sizeLabel,
    elapsed: currentTime,
    duration,
    backdropUrl: flowState.playback.backdrop,
  });

  setRoute(ROUTES.ACTIVE_PLAYER_PAUSED);
}

async function resumePlaybackSession() {
  if (!flowState.playback) return;
  setRoute(ROUTES.ACTIVE_PLAYER_DEFAULT);

  if (playerState.video) {
    try {
      playerState.video.currentTime = flowState.playback.currentTime || 0;
      await playerState.video.play();
    } catch (error) {
      console.warn('Failed to resume playback', error);
      showToast('Press Play to continue watching.', 'warning');
    }
  }
}

async function restartPlaybackSession() {
  if (!flowState.playback) return;
  flowState.playback.currentTime = 0;
  if (playerState.video) {
    try {
      playerState.video.currentTime = 0;
    } catch (error) {
      console.warn('Unable to reset playback time', error);
    }
  }
  await resumePlaybackSession();
}

function queueNextEpisode() {
  if (!flowState.playback) return;
  showToast('Next episode queue is coming soon.', 'info');
}

function renderSourceOptions() {
  const list = sourceSelectionState.list;
  if (!list) return;

  const streams = sourceSelectionState.streams;
  if (!Array.isArray(streams) || !streams.length) {
    list.innerHTML = '';
    if (sourceSelectionState.empty) {
      sourceSelectionState.empty.hidden = false;
    }
    return;
  }

  const optionMarkup = streams
    .map((stream, index) => {
      const quality = sanitize(stream.quality || 'Auto');
      const hostLabel = sanitize(normalizeHostLabel(stream.host) || 'Direct');
      const sizeLabel = stream.sizeLabel ? sanitize(stream.sizeLabel) : '';
      const typeLabel = stream.typeLabel ? sanitize(stream.typeLabel) : '';
      const bandwidth = stream.bandwidthLabel ? sanitize(stream.bandwidthLabel) : '';
      const pill = stream.isInstant ? '<span class="sy-source-option__pill">Instant</span>' : '';

      const metaParts = [hostLabel];
      if (sizeLabel) metaParts.push(sizeLabel);
      if (bandwidth) metaParts.push(bandwidth);
      if (typeLabel) metaParts.push(typeLabel);

      const metaHtml = metaParts
        .filter(Boolean)
        .map((part) => `<span>${part}</span>`)
        .join('<span>•</span>');

      const description = stream.label ? `<div class="sy-source-option__meta">${sanitize(stream.label)}</div>` : '';

      return `
        <li>
          <button type="button" class="sy-source-option" data-source-index="${index}" role="option" aria-label="${quality} from ${hostLabel}">
            <div class="sy-source-option__line">
              <span class="sy-source-option__quality">${quality}</span>
              ${pill}
            </div>
            <div class="sy-source-option__meta">${metaHtml}</div>
            ${description}
          </button>
        </li>
      `;
    })
    .join('');

  list.innerHTML = optionMarkup;
  if (sourceSelectionState.empty) {
    sourceSelectionState.empty.hidden = true;
  }
}

function handleSourceOptionClick(event) {
  const button = event.target instanceof HTMLElement ? event.target.closest('[data-source-index]') : null;
  if (!button) return;
  const index = Number.parseInt(button.dataset.sourceIndex || '', 10);
  const stream = Number.isNaN(index) ? null : sourceSelectionState.streams[index];
  if (!stream) return;

  const context = sourceSelectionState.context;
  closeSourceModal({ preserveContext: true });

  document.dispatchEvent(
    new CustomEvent('sySourceSelected', {
      detail: {
        stream,
        context,
      },
    }),
  );

  sourceSelectionState.context = null;
}

function handleSourceModalKeydown(event) {
  if (event.key !== 'Escape') return;
  const container = sourceSelectionState.container;
  if (!container || container.hidden) return;
  event.preventDefault();
  closeSourceModal({ reason: 'escape' });
}

function normalizePlaybackStreams(playback, { sourceUrl, title } = {}) {
  if (!playback) return [];

  const streams = Array.isArray(playback.streams) ? playback.streams : [];
  const normalized = streams.map((stream, index) => {
    const sizeBytes = stream.size || stream.filesize || stream.filesizeBytes || playback.filesize || null;
    const streamUrl = stream.link || stream.download || playback.streamUrl || sourceUrl;
    const quality = stream.quality || stream.name || playback.quality || 'Auto';
    const host = stream.host || playback.host || null;
    return {
      id: stream.id || stream.hash || `alldebrid-stream-${index}`,
      quality,
      host,
      sizeBytes,
      sizeLabel: sizeBytes ? formatFileSize(sizeBytes) : null,
      type: stream.type || stream.format || playback.type || 'direct',
      typeLabel: buildStreamTypeLabel(stream.type || stream.format),
      isInstant: stream.instant ?? stream.instantAvailability ?? playback.ready ?? true,
      bandwidthLabel: buildBandwidthLabel(stream.downloadSpeed || stream.bandwidth),
      sourceUrl: streamUrl,
      label: stream.filename || stream.name || playback.filename || (quality && host ? `${quality} • ${host}` : title || 'Unlocked stream'),
    };
  });

  if (!normalized.length && playback.streamUrl) {
    normalized.push({
      id: playback.id || 'alldebrid-stream-primary',
      quality: playback.quality || 'Auto',
      host: playback.host || null,
      sizeBytes: playback.filesize || null,
      sizeLabel: playback.filesize ? formatFileSize(playback.filesize) : null,
      type: playback.type || 'direct',
      typeLabel: buildStreamTypeLabel(playback.type),
      isInstant: playback.ready ?? true,
      bandwidthLabel: buildBandwidthLabel(playback.downloadSpeed || playback.bandwidth),
      sourceUrl: playback.streamUrl,
      label: playback.filename || title || 'Unlocked stream',
    });
  }

  return normalized.filter((item) => item.sourceUrl);
}

function buildFallbackStreams({ sourceUrl, mediaType }) {
  if (!sourceUrl) return [];

  const label = mediaType === 'tv' ? 'Adaptive episode stream' : 'Feature-length playback';
  return [
    {
      id: 'fallback-direct-stream',
      quality: 'Auto',
      host: 'StreamYou',
      sizeBytes: null,
      sizeLabel: null,
      type: 'direct',
      typeLabel: 'Direct',
      isInstant: true,
      bandwidthLabel: null,
      sourceUrl,
      label,
    },
  ];
}

function buildSourceSubtitle({ mediaType, details, streams, season, episode }) {
  const info = [];
  if (mediaType === 'movie' && details?.runtime) {
    info.push(formatRuntime(details.runtime));
  }
  if (mediaType === 'tv') {
    // Show specific episode if provided, otherwise show season count
    if (season && episode) {
      info.push(`S${season} · E${episode}`);
    } else if (details) {
      const seasonLabel = buildSeasonLabel(details);
      if (seasonLabel) {
        info.push(seasonLabel);
      }
    }
  }

  const featured = streams?.find((stream) => (stream.quality || '').toLowerCase().includes('4k')) || streams?.[0];
  if (featured?.host) {
    info.push(`${normalizeHostLabel(featured.host)} recommended`);
  }

  return info.length ? info.join(' • ') : 'Pick a quality and size to start playback.';
}

function formatFileSize(bytes) {
  if (!bytes || Number.isNaN(bytes)) return null;
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value >= 100 ? Math.round(value) : value >= 10 ? value.toFixed(1) : value.toFixed(2)} ${units[unitIndex]}`;
}

function buildStreamTypeLabel(type) {
  if (!type) return null;
  const normalized = String(type).toLowerCase();
  if (normalized.includes('torrent')) return 'Torrent';
  if (normalized.includes('direct')) return 'Direct';
  if (normalized.includes('stream')) return 'Stream';
  if (normalized.includes('download')) return 'Download';
  return type.charAt(0).toUpperCase() + type.slice(1);
}

function buildBandwidthLabel(value) {
  if (!value || Number.isNaN(Number(value))) return null;
  const numeric = Number(value);
  if (numeric <= 0) return null;
  const mbps = numeric / (1024 * 1024);
  if (!Number.isFinite(mbps)) return null;
  return `${mbps.toFixed(mbps >= 10 ? 0 : 1)} MB/s`;
}

function normalizeHostLabel(host) {
  if (!host) return null;
  const cleaned = String(host).replace(/^https?:\/\//i, '').replace(/\/$/, '');
  if (!cleaned) return null;
  return cleaned
    .split('.')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function setRoute(route) {
  // console.log('[StreamYou] setRoute called with:', route);
  // console.log('[StreamYou] flowPages.length:', flowPages.length);
  
  // Handle watch history when navigating away from player
  const isLeavingPlayer = (
    flowState.currentRoute?.includes('active_player') && 
    !route?.includes('active_player')
  );
  
  if (isLeavingPlayer && flowState.currentWatchSession && flowState.profile?.id) {
  // console.log('[StreamYou] Exiting player, saving watch progress');
    handleStreamingExit();
  }
  
  if (!flowPages.length) {
    flowState.previousRoute = flowState.currentRoute;
    flowState.currentRoute = route;
  // console.log('[StreamYou] No flowPages found, just updating state');
    return;
  }

  flowPages.forEach((page) => {
    const shouldShow = page.dataset.route === route;
    page.hidden = !shouldShow;
    if (shouldShow) {
  // console.log('[StreamYou] Showing page:', page.dataset.route);
    }
  });

  // Manage hero rotations based on page
  stopAllHeroRotations(); // Stop all current rotations
  
  // Reset manual mode when navigating to enable auto-rotation
  heroRotationState.manualMode = false;
  
  if (route === ROUTES.ACCOUNT_HOME) {
    startHeroRotation('home');
  } else if (route === ROUTES.TV_SHOWS) {
    startHeroRotation('tv');
  } else if (route === ROUTES.MOVIES) {
    startHeroRotation('movie');
  }

  flowState.previousRoute = flowState.currentRoute;
  flowState.currentRoute = route;
  document.documentElement.setAttribute('data-current-route', route);
  const routeTarget = document.querySelector(`.sy-flow-page[data-route="${route}"]`);
  if (routeTarget) {
  // console.log('[StreamYou] Found route target, scrolling to it');
    routeTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
  // console.log('[StreamYou] No route target found for:', route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function focusInitialFlowSection() {
  if (hasFocusedFlow) return;
  const flowSection = document.getElementById('page-flow-examples');
  if (!flowSection) return;
  hasFocusedFlow = true;
  flowSection.scrollIntoView({ behavior: 'auto', block: 'start' });
}

function updateProfileContext(profile = DEFAULT_PROFILE) {
  document.querySelectorAll('[data-bind="profile-name"]').forEach((element) => {
    element.textContent = profile.name || DEFAULT_PROFILE.name;
  });

  const avatarElement = document.querySelector('[data-bind="profile-avatar"]');
  if (avatarElement && profile.avatar) {
    avatarElement.src = profile.avatar;
    avatarElement.alt = `${profile.name || 'Profile'} avatar`;
  }
}

async function applyFlowHomeHero(item) {
  const scope = document.querySelector('[data-bind-scope="flow-home-hero"]');
  if (!scope || !item) return;

  const title = scope.querySelector('[data-bind="title"]');
  const overview = scope.querySelector('[data-bind="overview"]');
  const badge = scope.querySelector('[data-bind="badge"]');
  const playButton = scope.querySelector('[data-bind="play-button"]');
  const infoButton = scope.querySelector('[data-bind="info-button"]');
  const backdropImage = document.querySelector('[data-route="account_homepage"] .sy-flow-page__media img');

  const formattedTitle = item.title || item.name || 'Featured Title';
  const formattedOverview = item.overview || FALLBACK_OVERVIEW;
  const heroImage = buildImageUrl(item.backdrop_path, 'w780') || FALLBACK_BACKDROP;

  if (title) title.textContent = formattedTitle;
  if (overview) overview.textContent = formattedOverview;
  if (badge) {
    const mediaLabel = item.media_type === 'tv' ? 'Top 10 in TV Today' : 'Top 10 in Movies Today';
    badge.textContent = mediaLabel;
  }
  if (backdropImage) {
    backdropImage.src = heroImage;
    backdropImage.alt = `${formattedTitle} hero backdrop`;
  }

  attachPlaybackMetadata(playButton, item);
  
  // Setup smart TV button if it's a TV show
  await setupHeroTVButton(playButton, item);

  if (playButton) {
    playButton.dataset.tmdbId = item.id;
    playButton.dataset.mediaType = item.media_type || (item.title ? 'movie' : 'tv');
    playButton.dataset.movieTitle = item.title || item.name || 'Featured Title';
  }

  if (infoButton) {
    infoButton.dataset.movieId = item.id;
    infoButton.dataset.mediaType = item.media_type || (item.title ? 'movie' : 'tv');
  }
}

const FLOW_RAIL_MAPPING = {
  trending: 'matched',
  'trending now': 'matched',
  'continue watching': 'continue',
  popular: 'matched',
};

function updateFlowRail(filterKey, dataset = []) {
  if (!filterKey) return;
  const normalizedKey = filterKey.toLowerCase();
  const railId = FLOW_RAIL_MAPPING[normalizedKey];
  if (!railId) {
    return;
  }

  const rail = document.querySelector(`[data-flow-rail="${railId}"]`);
  if (!rail) {
    return;
  }

  const cards = Array.from(rail.querySelectorAll('[data-flow-card]'));
  cards.forEach((card, index) => {
    const item = dataset[index];
    const hasItem = Boolean(item);
    card.disabled = !hasItem;

    if (!hasItem) {
      card.dataset.tmdbId = '';
      card.dataset.mediaType = '';
      card.dataset.title = '';
      card.style.backgroundImage = '';
      const label = card.querySelector('[data-flow-card-label-text]');
      if (label) label.textContent = '';
      const progress = card.querySelector('[data-flow-card-progress]');
      if (progress) progress.style.width = '0%';
      const time = card.querySelector('[data-flow-card-time]');
      if (time) time.textContent = '';
      return;
    }

    const mediaType = item.media_type || (item.title ? 'movie' : 'tv');
    const image = buildImageUrl(item.backdrop_path || item.poster_path, 'w780') || FALLBACK_POSTER;
    card.dataset.tmdbId = item.id;
    card.dataset.mediaType = mediaType;
    card.dataset.title = item.title || item.name || 'Featured Title';
    card.style.backgroundImage = `url('${image}')`;

    // Add or update title overlay
    let titleOverlay = card.querySelector('[data-flow-card-title]');
    if (!titleOverlay) {
      titleOverlay = document.createElement('span');
      titleOverlay.className = 'sy-flow-rail-card__title';
      titleOverlay.dataset.flowCardTitle = '';
      card.appendChild(titleOverlay);
    }
    titleOverlay.textContent = item.title || item.name || 'Untitled';

    const label = card.querySelector('[data-flow-card-label-text]');
    if (label) {
      label.textContent = index === 0 ? 'Recently Added' : mediaType === 'tv' ? 'Series' : 'Film';
    }

    const progress = card.querySelector('[data-flow-card-progress]');
    if (progress) {
      const width = Math.min(96, Math.max(25, Math.round((item.popularity || 12) * 1.4)));
      progress.style.width = `${width}%`;
    }

    const time = card.querySelector('[data-flow-card-time]');
    if (time) {
      if (mediaType === 'tv') {
        const runtime = Array.isArray(item.episode_run_time) ? item.episode_run_time[0] : item.runtime;
        time.textContent = runtime ? `${formatRuntime(runtime)} left` : 'New episode';
      } else {
        time.textContent = item.runtime ? formatRuntime(item.runtime) : (item.release_date ? new Date(item.release_date).getFullYear() : '');
      }
    }
  });
}

function updateContinueWatchingRail() {
  if (!flowState.profile || !flowState.profile.id) {
  // console.log('[CONTINUE WATCHING] No active profile');
    return;
  }
  
  // console.log('[CONTINUE WATCHING] Profile ID:', flowState.profile.id);
  

  
  const allContinueWatchingData = getContinueWatchingForProfile(flowState.profile.id);
  // console.log(`[CONTINUE WATCHING] Raw data from storage:`, allContinueWatchingData);
  // console.log(`[CONTINUE WATCHING] Found ${allContinueWatchingData.length} items total`);
  
  // Helper function to convert watch history to rail format
  const convertToRailData = (items) => items.map(item => {
    // For TV shows, format title as "Show Name S#E#" and use season artwork if available
    let displayTitle = item.title;
    let posterPath = item.posterPath;
    
    if (item.mediaType === 'tv' && item.seasonNumber && item.episodeNumber) {
      displayTitle = `${item.title} S${item.seasonNumber}E${item.episodeNumber}`;
      // Try to use season poster if available, otherwise fall back to series poster
      if (item.seasonPosterPath) {
        posterPath = item.seasonPosterPath;
      }
    }
    
    return {
      id: item.tmdbId,
      title: displayTitle,
      name: displayTitle,
      poster_path: posterPath,
      backdrop_path: posterPath,
      media_type: item.mediaType,
      runtime: item.duration / 60, // Convert seconds to minutes
      // Add watch progress info for resume functionality
      watchProgress: {
        timestamp: item.timestamp,
        duration: item.duration,
        percentage: Math.round((item.timestamp / item.duration) * 100),
        source: item.source,
        sourceUrl: item.sourceUrl,
        seasonNumber: item.seasonNumber,
        episodeNumber: item.episodeNumber,
        episodeName: item.episodeName
      }
    };
  });

  // Update Home page continue watching (both movies and TV shows, up to 20)
  const homeData = convertToRailData(allContinueWatchingData.slice(0, 20));
  // console.log(`[CONTINUE WATCHING] Home: ${homeData.length} items`);
  populateFlowRail('continue', homeData);
  
  // Update TV Shows page continue watching (only TV shows, up to 10)
  const tvOnlyData = allContinueWatchingData.filter(item => item.mediaType === 'tv').slice(0, 10);
  const tvRailData = convertToRailData(tvOnlyData);
  // console.log(`[CONTINUE WATCHING] TV Shows: ${tvRailData.length} items`);
  populateFlowRail('tv-continue', tvRailData);
  
  // Update Movies page continue watching (only movies, up to 10) - for future implementation
  const movieOnlyData = allContinueWatchingData.filter(item => item.mediaType === 'movie').slice(0, 10);
  const movieRailData = convertToRailData(movieOnlyData);
  // console.log(`[CONTINUE WATCHING] Movies: ${movieRailData.length} items`);
  populateFlowRail('movie-continue', movieRailData);
}

async function primeFlowRails() {
  try {
    // Load all rail categories in parallel
    const railConfigs = [
      { keys: ['trending'], endpoint: 'trending/all/day' },
      { keys: ['popular-movies', 'movie-popular'], endpoint: 'movie/popular' },
      { keys: ['popular-tv', 'tv-popular'], endpoint: 'tv/popular' },
      { keys: ['top-rated-movies', 'movie-top-rated'], endpoint: 'movie/top_rated', filters: { with_original_language: 'en', 'primary_release_date.gte': '1980-01-01', 'vote_count.gte': 500, region: 'US' } },
      { keys: ['top-rated-tv', 'tv-top-rated'], endpoint: 'tv/top_rated', filters: { without_genres: [16], with_original_language: 'en', 'vote_count.gte': 1000 } },
      { keys: ['upcoming-movies', 'movie-upcoming'], endpoint: 'movie/upcoming' },

      { keys: ['airing-today', 'tv-airing-today'], endpoint: 'tv/airing_today', filters: { without_genres: [16, 10762], with_original_language: 'en', sort_by: 'first_air_date.desc' } },
      { keys: ['on-the-air', 'tv-on-the-air'], endpoint: 'tv/on_the_air' },
    ];

    const railPromises = railConfigs.map(async ({ keys, endpoint, filters }) => {
      try {
        const data = await fetchTMDBEndpoint(endpoint, filters);
        
        // Try to populate each possible rail key
        for (const key of keys) {
          const rail = document.querySelector(`[data-flow-rail="${key}"]`);
          if (rail) {
  // console.log(`[PRIMEFLOWRAILS] Found rail ${key}, populating with ${data?.length || 0} items`);
            previewDataCache.set(key, data);
            populateFlowRail(key, data);
          } else {
  // console.log(`[PRIMEFLOWRAILS] Rail ${key} not found in DOM`);
          }
        }
        
        return { keys, success: true, count: data?.length || 0 };
      } catch (error) {
        console.warn(`Failed to load ${keys[0]}:`, error);
        return { keys, success: false, error };
      }
    });

    const results = await Promise.allSettled(railPromises);
    const successCount = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
    
    if (successCount > 0) {
  // console.log(`✓ Loaded ${successCount} content rails successfully`);
    }

    // Always load fresh matched content when primeFlowRails is called
  // console.log('[PRIMEFLOWRAILS] Loading fresh home matched content...');
    await loadMatchedToYouRail('home');
    
    // Update continue watching rail
    updateContinueWatchingRail();
  } catch (error) {
    handleIntegrationError(error, {
      onConfig: () => showToast('Configure TMDB credentials to populate content rails.', 'warning'),
      fallbackMessage: 'Unable to hydrate content rails right now.',
    });
  }
}

// Watch History Functions
function loadWatchHistory(profileId = null) {
  try {
    const allHistory = JSON.parse(localStorage.getItem(WATCH_HISTORY_KEY) || '[]');
    if (profileId) {
      return allHistory.filter(item => item.profileId === profileId);
    }
    return allHistory;
  } catch (error) {
    console.error('Failed to load watch history:', error);
    return [];
  }
}

function saveWatchHistory(watchHistory) {
  try {
    localStorage.setItem(WATCH_HISTORY_KEY, JSON.stringify(watchHistory));
    return true;
  } catch (error) {
    console.error('Failed to save watch history:', error);
    return false;
  }
}

function addToWatchHistory(profileId, watchData) {
  try {
  // console.log('[WATCH HISTORY] Adding item for profile:', profileId, watchData);
    
    const { tmdbId, mediaType, timestamp, duration } = watchData;
    
    // Check if minimum watch time has been met (1 minute)
    if (timestamp < MIN_WATCH_TIME) {
  // console.log(`[WATCH HISTORY] Not enough watch time (${timestamp}s < ${MIN_WATCH_TIME}s), not adding to continue watching`);
      return;
    }
    
    // Check if content is considered "watched" (near the end)
    const completionThreshold = mediaType === 'tv' ? TV_COMPLETION_THRESHOLD : MOVIE_COMPLETION_THRESHOLD;
    const remainingTime = duration - timestamp;
    
    if (remainingTime <= completionThreshold) {
  // console.log(`[WATCH HISTORY] Content considered completed (${remainingTime}s remaining), not adding to continue watching`);
      // Remove from history if it exists (user finished watching)
      removeFromWatchHistory(tmdbId, mediaType, profileId, watchData.seasonNumber, watchData.episodeNumber);
      return;
    }
    
    // Get all watch history
    let allHistory = loadWatchHistory();
    
    // Create unique ID for this watch item
    const watchId = mediaType === 'tv' 
      ? `${tmdbId}-${mediaType}-${watchData.seasonNumber || 1}-${watchData.episodeNumber || 1}`
      : `${tmdbId}-${mediaType}`;
    
    // Remove existing entry if it exists
    allHistory = allHistory.filter(item => item.id !== watchId);
    
    // Create new watch history item
    const watchItem = {
      ...watchData,
      id: watchId,
      profileId: profileId,
      watchedAt: new Date().toISOString()
    };
    
    // Add to beginning of array (most recent first)
    allHistory.unshift(watchItem);
    
    // Keep only last MAX_WATCH_HISTORY items per profile
    const profileHistory = allHistory.filter(item => item.profileId === profileId);
    const otherProfilesHistory = allHistory.filter(item => item.profileId !== profileId);
    
    if (profileHistory.length > MAX_WATCH_HISTORY) {
      profileHistory.splice(MAX_WATCH_HISTORY);
    }
    
    // Combine and save
    const finalHistory = [...profileHistory, ...otherProfilesHistory];
    saveWatchHistory(finalHistory);
    
  // console.log(`[WATCH HISTORY] Added item, profile now has ${profileHistory.length} items`);
    
    // Update Continue Watching rail if we're on the right page
    updateContinueWatchingRail();
    
  } catch (error) {
    console.error('Failed to add to watch history:', error);
  }
}

function removeFromWatchHistory(tmdbId, mediaType, profileId, seasonNumber = null, episodeNumber = null) {
  try {
    const watchId = mediaType === 'tv' 
      ? `${tmdbId}-${mediaType}-${seasonNumber || 1}-${episodeNumber || 1}`
      : `${tmdbId}-${mediaType}`;
    
    let allHistory = loadWatchHistory();
    allHistory = allHistory.filter(item => item.id !== watchId);
    saveWatchHistory(allHistory);
    
  // console.log(`[WATCH HISTORY] Removed item: ${watchId}`);
    updateContinueWatchingRail();
  } catch (error) {
    console.error('Failed to remove from watch history:', error);
  }
}

function getContinueWatchingForProfile(profileId) {
  return loadWatchHistory(profileId).slice(0, MAX_WATCH_HISTORY);
}

// TV Show Watch History Analysis Functions
function getTVShowWatchStatus(tmdbId, profileId) {
  const watchHistory = loadWatchHistory(profileId);
  const showHistory = watchHistory.filter(item => 
    item.tmdbId === tmdbId && item.mediaType === 'tv'
  );
  
  if (showHistory.length === 0) {
    return {
      status: 'new',
      nextEpisode: { season: 1, episode: 1 },
      latestWatch: null
    };
  }
  
  // Find the latest watched episode
  const latestWatch = showHistory.reduce((latest, current) => {
    const currentSeasonEp = (current.seasonNumber || 1) * 1000 + (current.episodeNumber || 1);
    const latestSeasonEp = (latest.seasonNumber || 1) * 1000 + (latest.episodeNumber || 1);
    return currentSeasonEp > latestSeasonEp ? current : latest;
  });
  
  // Check if current episode is near completion
  const remainingTime = latestWatch.duration - latestWatch.timestamp;
  const isNearCompletion = remainingTime <= TV_COMPLETION_THRESHOLD;
  
  if (isNearCompletion) {
    return {
      status: 'continue-next',
      nextEpisode: { 
        season: latestWatch.seasonNumber || 1, 
        episode: (latestWatch.episodeNumber || 1) + 1 
      },
      latestWatch: latestWatch
    };
  } else {
    return {
      status: 'continue-current',
      nextEpisode: { 
        season: latestWatch.seasonNumber || 1, 
        episode: latestWatch.episodeNumber || 1 
      },
      latestWatch: latestWatch
    };
  }
}

async function getNextEpisodeForShow(tmdbId, fromSeason, fromEpisode, allSeasons) {
  try {
    // Find current season
    const currentSeason = allSeasons?.find(s => s.season_number === fromSeason);
    if (!currentSeason) {
      return null; // No season data available
    }
    
    // Get season episodes to check if next episode exists in current season
    const seasonData = await tmdbClient.getSeasonEpisodes(tmdbId, fromSeason);
    const episodes = seasonData?.episodes || [];
    
    // Check if there's a next episode in the current season
    const nextEpisodeInSeason = episodes.find(ep => ep.episode_number === fromEpisode + 1);
    if (nextEpisodeInSeason) {
      return {
        season: fromSeason,
        episode: fromEpisode + 1,
        episodeName: nextEpisodeInSeason.name
      };
    }
    
    // Check for next season
    const nextSeason = allSeasons?.find(s => s.season_number === fromSeason + 1);
    if (nextSeason) {
      const nextSeasonData = await tmdbClient.getSeasonEpisodes(tmdbId, nextSeason.season_number);
      const firstEpisode = nextSeasonData?.episodes?.[0];
      if (firstEpisode) {
        return {
          season: nextSeason.season_number,
          episode: 1,
          episodeName: firstEpisode.name
        };
      }
    }
    
    // No next episode found - replay last episode
    return {
      season: fromSeason,
      episode: fromEpisode,
      episodeName: episodes.find(ep => ep.episode_number === fromEpisode)?.name || `Episode ${fromEpisode}`,
      isReplay: true
    };
  } catch (error) {
    console.error('Error getting next episode:', error);
    return null;
  }
}

async function setupTVShowButton(playButton, details) {
  try {
    const watchStatus = getTVShowWatchStatus(details.id, flowState.profile.id);
    const buttonTextElement = playButton.querySelector('.sy-btn__text');
    
    if (!buttonTextElement) return;
    
  // console.log('[TV BUTTON] Watch status for', details.name || details.title, ':', watchStatus);
    
    switch (watchStatus.status) {
      case 'new':
        // Never watched - show "Start" and set to S1E1
        buttonTextElement.textContent = 'Start';
        playButton.dataset.season = 1;
        playButton.dataset.episode = 1;
        playButton.dataset.episodeName = 'Episode 1';
        break;
        
      case 'continue-current':
        // Has progress but not near end - show "Continue" and set resume data
        buttonTextElement.textContent = 'Continue';
        playButton.dataset.season = watchStatus.nextEpisode.season;
        playButton.dataset.episode = watchStatus.nextEpisode.episode;
        playButton.dataset.episodeName = watchStatus.latestWatch.episodeName || `Episode ${watchStatus.nextEpisode.episode}`;
        // Set resume timestamp for continuing from last position
        playButton.dataset.resumeTimestamp = watchStatus.latestWatch.timestamp;
  // console.log('[TV BUTTON] Will resume from timestamp:', watchStatus.latestWatch.timestamp);
        break;
        
      case 'continue-next':
        // Near end of current episode - show "Continue" but set to next episode
        const nextEpisode = await getNextEpisodeForShow(
          details.id, 
          watchStatus.nextEpisode.season, 
          watchStatus.nextEpisode.episode - 1, // subtract 1 since we want next from current
          details.seasons
        );
        
        if (nextEpisode) {
          buttonTextElement.textContent = nextEpisode.isReplay ? 'Replay' : 'Continue';
          playButton.dataset.season = nextEpisode.season;
          playButton.dataset.episode = nextEpisode.episode;
          playButton.dataset.episodeName = nextEpisode.episodeName;
          
          if (nextEpisode.isReplay) {
  // console.log('[TV BUTTON] Series complete - will replay last episode');
          } else {
  // console.log('[TV BUTTON] Will continue to next episode:', `S${nextEpisode.season}E${nextEpisode.episode}`);
          }
        } else {
          // Fallback to current episode
          buttonTextElement.textContent = 'Continue';
          playButton.dataset.season = watchStatus.nextEpisode.season;
          playButton.dataset.episode = watchStatus.nextEpisode.episode - 1;
          playButton.dataset.episodeName = watchStatus.latestWatch.episodeName || `Episode ${watchStatus.nextEpisode.episode - 1}`;
        }
        break;
    }
    
    // console.log('[TV BUTTON] Configured button:', {
    //   text: buttonTextElement.textContent,
    //   season: playButton.dataset.season,
    //   episode: playButton.dataset.episode,
    //   episodeName: playButton.dataset.episodeName
    // });
    
  } catch (error) {
    console.error('[TV BUTTON] Error setting up TV show button:', error);
    // Fallback to default behavior
    const buttonTextElement = playButton.querySelector('.sy-btn__text');
    if (buttonTextElement) {
      buttonTextElement.textContent = 'Start';
      playButton.dataset.season = 1;
      playButton.dataset.episode = 1;
      playButton.dataset.episodeName = 'Episode 1';
    }
  }
}

// Helper function for hero sections to set up TV show buttons
async function setupHeroTVButton(playButton, item) {
  if (!playButton || !item || !flowState.profile?.id) return;
  
  const mediaType = item.media_type || (item.title ? 'movie' : 'tv');
  if (mediaType !== 'tv') return;
  
  try {
    // Get full TV show details including seasons
    const details = await tmdbClient.getDetails('tv', item.id, { appendToResponse: 'seasons' });
    await setupTVShowButton(playButton, details);
  // console.log('[HERO TV] Smart button configured for:', item.name || item.title);
  } catch (error) {
    console.error('[HERO TV] Error setting up hero TV button:', error);
    // Fallback to default "Start" behavior
    const buttonTextElement = playButton.querySelector('.sy-btn__text');
    if (buttonTextElement) {
      buttonTextElement.textContent = 'Start';
      playButton.dataset.season = 1;
      playButton.dataset.episode = 1;
      playButton.dataset.episodeName = 'Episode 1';
    }
  }
}

// Hero Rotation System
async function loadHeroContent() {
  try {
  // console.log('[HERO ROTATION] Loading top 10 content for hero rotation...');
    
    // Load top 10 TV shows in US
    const topTVShows = await tmdbClient.discover('tv', {
      sortBy: 'popularity.desc',
      region: 'US',
      limit: 10
    });
    
    // Load top 10 movies in US  
    const topMovies = await tmdbClient.discover('movie', {
      sortBy: 'popularity.desc',
      region: 'US', 
      limit: 10
    });
    
    heroRotationState.tvContent = topTVShows.slice(0, 10);
    heroRotationState.movieContent = topMovies.slice(0, 10);
    
    // Create alternating TV/Movie array for home page
    heroRotationState.homeContent = [];
    for (let i = 0; i < Math.max(topTVShows.length, topMovies.length); i++) {
      if (i < topTVShows.length) {
        heroRotationState.homeContent.push({...topTVShows[i], media_type: 'tv'});
      }
      if (i < topMovies.length) {
        heroRotationState.homeContent.push({...topMovies[i], media_type: 'movie'});
      }
    }
    
    // console.log('[HERO ROTATION] Loaded content:', {
    //   homeItems: heroRotationState.homeContent.length,
    //   tvItems: heroRotationState.tvContent.length,
    //   movieItems: heroRotationState.movieContent.length
    // });
    
    return true;
  } catch (error) {
    console.error('[HERO ROTATION] Error loading hero content:', error);
    return false;
  }
}

function startHeroRotation(page) {
  // console.log(`[HERO ROTATION] Starting rotation for ${page} page`);
  
  // Don't start rotation if in manual mode
  if (heroRotationState.manualMode) {
  // console.log(`[HERO ROTATION] Skipping auto-rotation (manual mode enabled)`);
    return;
  }
  
  switch (page) {
    case 'home':
      if (heroRotationState.homeTimer) {
        clearInterval(heroRotationState.homeTimer);
      }
      if (heroRotationState.homeContent.length > 0) {
        heroRotationState.homeTimer = setInterval(() => {
          if (!heroRotationState.manualMode) {
            rotateHeroContent('home');
          }
        }, HERO_ROTATION_INTERVAL);
      }
      break;
      
    case 'tv':
      if (heroRotationState.tvTimer) {
        clearInterval(heroRotationState.tvTimer);
      }
      if (heroRotationState.tvContent.length > 0) {
        heroRotationState.tvTimer = setInterval(() => {
          if (!heroRotationState.manualMode) {
            rotateHeroContent('tv');
          }
        }, HERO_ROTATION_INTERVAL);
      }
      break;
      
    case 'movie':
      if (heroRotationState.movieTimer) {
        clearInterval(heroRotationState.movieTimer);
      }
      if (heroRotationState.movieContent.length > 0) {
        heroRotationState.movieTimer = setInterval(() => {
          if (!heroRotationState.manualMode) {
            rotateHeroContent('movie');
          }
        }, HERO_ROTATION_INTERVAL);
      }
      break;
  }
}

function stopHeroRotation(page) {
  // console.log(`[HERO ROTATION] Stopping rotation for ${page} page`);
  
  switch (page) {
    case 'home':
      if (heroRotationState.homeTimer) {
        clearInterval(heroRotationState.homeTimer);
        heroRotationState.homeTimer = null;
      }
      break;
      
    case 'tv':
      if (heroRotationState.tvTimer) {
        clearInterval(heroRotationState.tvTimer);
        heroRotationState.tvTimer = null;
      }
      break;
      
    case 'movie':
      if (heroRotationState.movieTimer) {
        clearInterval(heroRotationState.movieTimer);
        heroRotationState.movieTimer = null;
      }
      break;
  }
}

async function rotateHeroContent(page) {
  try {
    let content, index, scopeSelector;
    
    switch (page) {
      case 'home':
        content = heroRotationState.homeContent;
        heroRotationState.homeIndex = (heroRotationState.homeIndex + 1) % content.length;
        index = heroRotationState.homeIndex;
        scopeSelector = '[data-bind-scope="hero-primary"]';
        break;
        
      case 'tv':
        content = heroRotationState.tvContent;
        heroRotationState.tvIndex = (heroRotationState.tvIndex + 1) % content.length;
        index = heroRotationState.tvIndex;
        scopeSelector = '[data-bind-scope="tv-shows-hero"]';
        break;
        
      case 'movie':
        content = heroRotationState.movieContent;
        heroRotationState.movieIndex = (heroRotationState.movieIndex + 1) % content.length;
        index = heroRotationState.movieIndex;
        scopeSelector = '[data-bind-scope="movies-hero"]';
        break;
        
      default:
        return;
    }
    
    if (!content || content.length === 0) return;
    
    const currentItem = content[index];
    const scope = document.querySelector(scopeSelector);
    
    if (scope && currentItem) {
  // console.log(`[HERO ROTATION] Rotating ${page} hero to item ${index + 1}:`, currentItem.title || currentItem.name);
      
      if (page === 'home') {
        await applyHeroData(scope, currentItem);
        await applyFlowHomeHero(currentItem);
      } else if (page === 'tv') {
        await applyHeroData(scope, currentItem);
        await applyTVShowsHero(currentItem);
      } else if (page === 'movie') {
        await applyHeroData(scope, currentItem);
        await applyMoviesHero(currentItem);
      }
      
      // Update carousel active state
      updateCarouselActiveState(page, index);
    }
  } catch (error) {
    console.error(`[HERO ROTATION] Error rotating ${page} hero:`, error);
  }
}

function stopAllHeroRotations() {
  stopHeroRotation('home');
  stopHeroRotation('tv');
  stopHeroRotation('movie');
}

// Hero Carousel Functions
function createHeroCarousel(page, content) {
  const scopeSelectors = {
    'home': '[data-bind-scope="flow-home-hero"]',
    'tv': '[data-bind-scope="tv-shows-hero"]',
    'movie': '[data-bind-scope="movies-hero"]'
  };
  
  const scope = document.querySelector(scopeSelectors[page]);
  if (!scope || !content || content.length === 0) return;
  
  // Remove existing carousel if present
  const existingCarousel = scope.querySelector('.hero-carousel');
  if (existingCarousel) {
    existingCarousel.remove();
  }
  
  // Create carousel container
  const carousel = document.createElement('div');
  carousel.className = 'hero-carousel';
  carousel.innerHTML = `
    <div class="hero-carousel__track">
      ${content.map((item, index) => `
        <div class="hero-carousel__item ${index === getHeroIndex(page) ? 'active' : ''}" 
             data-hero-index="${index}"
             title="${item.title || item.name || 'Untitled'}">
          <img src="${buildImageUrl(item.backdrop_path || item.poster_path, 'w154') || FALLBACK_POSTER}" 
               alt="${item.title || item.name || 'Untitled'}" />
        </div>
      `).join('')}
    </div>
  `;
  
  // Add event listeners
  carousel.addEventListener('click', (e) => {
    const item = e.target.closest('.hero-carousel__item');
    if (item) {
      const index = parseInt(item.dataset.heroIndex);
      selectHeroItem(page, index);
    }
  });
  
  // Find the actions container and append carousel after it
  const actionsContainer = scope.querySelector('.sy-flow-actions') || scope.querySelector('.sy-hero-card__cta');
  if (actionsContainer) {
    actionsContainer.parentNode.insertBefore(carousel, actionsContainer.nextSibling);
  } else {
    scope.appendChild(carousel);
  }
  
  // console.log(`[HERO CAROUSEL] Created carousel for ${page} with ${content.length} items`);
}

function getHeroIndex(page) {
  switch (page) {
    case 'home': return heroRotationState.homeIndex;
    case 'tv': return heroRotationState.tvIndex;
    case 'movie': return heroRotationState.movieIndex;
    default: return 0;
  }
}

function setHeroIndex(page, index) {
  switch (page) {
    case 'home': 
      heroRotationState.homeIndex = index;
      break;
    case 'tv': 
      heroRotationState.tvIndex = index;
      break;
    case 'movie': 
      heroRotationState.movieIndex = index;
      break;
  }
}

async function selectHeroItem(page, index) {
  // console.log(`[HERO CAROUSEL] Selecting item ${index} for ${page} page`);
  
  // Enable manual mode to stop auto-rotation
  heroRotationState.manualMode = true;
  stopHeroRotation(page);
  
  // Update index
  setHeroIndex(page, index);
  
  // Get content array
  let content;
  switch (page) {
    case 'home': content = heroRotationState.homeContent; break;
    case 'tv': content = heroRotationState.tvContent; break;
    case 'movie': content = heroRotationState.movieContent; break;
    default: return;
  }
  
  if (!content || index >= content.length) return;
  
  const item = content[index];
  const scopeSelectors = {
    'home': '[data-bind-scope="flow-home-hero"]',
    'tv': '[data-bind-scope="tv-shows-hero"]',
    'movie': '[data-bind-scope="movies-hero"]'
  };
  
  const scope = document.querySelector(scopeSelectors[page]);
  
  if (scope && item) {
    // Update hero content
    if (page === 'home') {
      await applyHeroData(scope, item);
      await applyFlowHomeHero(item);
    } else if (page === 'tv') {
      await applyHeroData(scope, item);
      await applyTVShowsHero(item);
    } else if (page === 'movie') {
      await applyHeroData(scope, item);
      await applyMoviesHero(item);
    }
    
    // Update active state in carousel
    updateCarouselActiveState(page, index);
  }
}

function updateCarouselActiveState(page, activeIndex) {
  const scopeSelectors = {
    'home': '[data-bind-scope="flow-home-hero"]',
    'tv': '[data-bind-scope="tv-shows-hero"]',
    'movie': '[data-bind-scope="movies-hero"]'
  };
  
  const scope = document.querySelector(scopeSelectors[page]);
  if (!scope) return;
  
  const carousel = scope.querySelector('.hero-carousel');
  if (!carousel) return;
  
  // Remove active class from all items
  carousel.querySelectorAll('.hero-carousel__item').forEach(item => {
    item.classList.remove('active');
  });
  
  // Add active class to current item
  const activeItem = carousel.querySelector(`[data-hero-index="${activeIndex}"]`);
  if (activeItem) {
    activeItem.classList.add('active');
  }
}

// Map movie genre IDs to TV genre IDs
function mapMovieGenreToTV(movieGenreId) {
  const movieToTVGenreMap = {
    28: 10759,    // Action & Adventure (TV)
    12: 10759,    // Adventure → Action & Adventure (TV) 
    16: 16,       // Animation (same)
    35: 35,       // Comedy (same)
    80: 80,       // Crime (same)
    99: 99,       // Documentary (same)
    18: 18,       // Drama (same)
    10751: 10751, // Family (same)
    14: 10765,    // Fantasy → Sci-Fi & Fantasy (TV)
    36: 36,       // History (same)
    27: 27,       // Horror (same)
    10402: 10402, // Music (same)
    9648: 9648,   // Mystery (same)
    10749: 10749, // Romance (same)
    878: 10765,   // Science Fiction → Sci-Fi & Fantasy (TV)
    53: 53,       // Thriller (same)
    10752: 10768, // War → War & Politics (TV)
    37: 37        // Western (same)
  };
  
  return movieToTVGenreMap[movieGenreId] || movieGenreId;
}

async function loadMatchedToYouRail(pageType = 'home') {
  try {
  // console.log(`[MATCHED] Loading Matched to You rail for ${pageType} page...`);
    
    // Clear any existing cached matched content for fresh results
    const railKey = pageType === 'home' ? 'matched' : pageType === 'tv' ? 'tv-matched' : 'movie-matched';
    previewDataCache.delete(railKey);
  // console.log(`[MATCHED] Cleared cache for ${railKey} rail`);
    
  // console.log('[MATCHED] flowState.profile:', flowState.profile);
  // console.log('[MATCHED] Profile genres:', flowState.profile?.genres);
    
    if (!flowState.profile || !flowState.profile.genres || flowState.profile.genres.length === 0) {
  // console.log('[MATCHED] No profile or genre preferences set, skipping Matched to You');
      return;
    }

    const userGenres = flowState.profile.genres || [];
    // Convert movie genre IDs to TV genre IDs for TV content
    const tvGenres = userGenres.map(mapMovieGenreToTV);
  // console.log('[MATCHED] User genres (movie IDs):', userGenres);
  // console.log('[MATCHED] Converted to TV genres:', tvGenres);
    const birthdate = flowState.profile.birthdate;
    
    // Calculate user's age
    let userAge = null;
    if (birthdate) {
      const today = new Date();
      const birth = new Date(birthdate);
      userAge = today.getFullYear() - birth.getFullYear();
      const monthDiff = today.getMonth() - birth.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        userAge--;
      }
    }

    // Determine appropriate certification based on age
    let certificationFilter = '';
    if (userAge !== null) {
      if (userAge < 13) {
        certificationFilter = 'G|PG|TV-Y|TV-Y7|TV-G|TV-PG';
      } else if (userAge < 17) {
        certificationFilter = 'G|PG|PG-13|TV-Y|TV-Y7|TV-G|TV-PG|TV-14';
      } else {
        certificationFilter = 'PG-13|R|TV-14|TV-MA'; // 17+ gets PG-13 and above
      }
    }

  // console.log(`Loading Matched to You for age ${userAge}, certifications: ${certificationFilter}`);

    // Get content based on page type:
    // - home: 1 TV + 1 movie per genre (10 total)
    // - tv: 2 TV shows per genre (10 total)  
    // - movie: 2 movies per genre (10 total)
    const matchedContent = [];
    const processedIds = new Set();
    
  // console.log(`[MATCHED] Processing for ${pageType} page - genres:`, pageType === 'tv' ? tvGenres : userGenres);
    
    for (let i = 0; i < userGenres.length; i++) {
      const movieGenreId = userGenres[i];
      const tvGenreId = tvGenres[i];
      
      try {
  // console.log(`[MATCHED] Processing genre - Movie ID: ${movieGenreId}, TV ID: ${tvGenreId}`);
        
        if (pageType === 'home') {
          // Home page: 1 TV show + 1 movie per genre
  // console.log(`[MATCHED] Fetching 1 TV + 1 movie for genre ${movieGenreId}`);
          
          // Fetch 1 TV show
          const tvOptions = {
            genres: [tvGenreId],
            without_genres: tvGenres.includes(16) ? [] : [16],
            with_original_language: 'en',
            sortBy: 'popularity.desc'
          };
          const tvShows = await tmdbClient.discover('tv', tvOptions);
  // console.log(`[MATCHED] Found ${tvShows?.length || 0} TV shows for genre ${tvGenreId}`);
          
          // Fetch 1 movie  
          const movieOptions = {
            genres: [movieGenreId],
            without_genres: userGenres.includes(16) ? [] : [16],
            with_original_language: 'en',
            sortBy: 'popularity.desc'
          };
          const movies = await tmdbClient.discover('movie', movieOptions);
  // console.log(`[MATCHED] Found ${movies?.length || 0} movies for genre ${movieGenreId}`);
          
          // Add 1 TV show
          if (tvShows?.length > 0) {
            const tvShow = tvShows.find(show => !processedIds.has(show.id));
            if (tvShow) {
              matchedContent.push({...tvShow, media_type: 'tv'});
              processedIds.add(tvShow.id);
  // console.log(`[MATCHED] HOME: Added TV show "${tvShow.title}" from genre ${tvGenreId}`);
            }
          }
          
          // Add 1 movie
          if (movies?.length > 0) {
            const movie = movies.find(movie => !processedIds.has(movie.id));
            if (movie) {
              matchedContent.push({...movie, media_type: 'movie'});
              processedIds.add(movie.id);
  // console.log(`[MATCHED] HOME: Added movie "${movie.title}" from genre ${movieGenreId}`);
            }
          }
          
        } else if (pageType === 'tv') {
          // TV page: 2 TV shows per genre
  // console.log(`[MATCHED] Fetching 2 TV shows for genre ${tvGenreId}`);
          
          const tvOptions = {
            genres: [tvGenreId],
            without_genres: tvGenres.includes(16) ? [] : [16],
            with_original_language: 'en',
            sortBy: 'popularity.desc'
          };
          const tvShows = await tmdbClient.discover('tv', tvOptions);
  // console.log(`[MATCHED] Found ${tvShows?.length || 0} TV shows for genre ${tvGenreId}`);
          
          // Add 2 TV shows
          let addedCount = 0;
          for (const show of tvShows || []) {
            if (addedCount >= 2) break;
            if (processedIds.has(show.id)) continue;
            
            matchedContent.push({...show, media_type: 'tv'});
            processedIds.add(show.id);
            addedCount++;
  // console.log(`[MATCHED] TV: Added TV show "${show.title}" from genre ${tvGenreId} (${addedCount}/2)`);
          }
  // console.log(`[MATCHED] Added ${addedCount} TV shows from genre ${tvGenreId}`);
          
        } else if (pageType === 'movie') {
          // Movie page: 2 movies per genre
  // console.log(`[MATCHED] Fetching 2 movies for genre ${movieGenreId}`);
          
          const movieOptions = {
            genres: [movieGenreId],
            without_genres: userGenres.includes(16) ? [] : [16],
            with_original_language: 'en',
            sortBy: 'popularity.desc'
          };
          const movies = await tmdbClient.discover('movie', movieOptions);
  // console.log(`[MATCHED] Found ${movies?.length || 0} movies for genre ${movieGenreId}`);
          
          // Add 2 movies
          let addedCount = 0;
          for (const movie of movies || []) {
            if (addedCount >= 2) break;
            if (processedIds.has(movie.id)) continue;
            
            matchedContent.push({...movie, media_type: 'movie'});
            processedIds.add(movie.id);
            addedCount++;
          }
  // console.log(`[MATCHED] Added ${addedCount} movies from genre ${movieGenreId}`);
        }
        
      } catch (error) {
        console.warn(`Failed to fetch content for genre ${movieGenreId}/${tvGenreId}:`, error);
      }
    }

    // Shuffle the content for variety on each load
    const shuffled = matchedContent.sort(() => Math.random() - 0.5);
    
  // console.log('[MATCHED] Total matched content collected:', matchedContent.length);
  // console.log('[MATCHED] Shuffled content for fresh experience');
  // console.log('[MATCHED] About to populate rail with:', shuffled.slice(0, 10));
    
    // Populate different rails based on page type
    if (pageType === 'home') {
      // First clear any existing content
      updateFlowRail('matched', []);
  // console.log(`[MATCHED] Cleared existing 'matched' rail content`);
      
      // Then populate with new content
      populateFlowRail('matched', shuffled.slice(0, 10));
  // console.log(`[MATCHED] Populated 'matched' rail for HOME page with ${shuffled.length} items`);
    } else if (pageType === 'tv') {
      populateFlowRail('tv-matched', shuffled.slice(0, 10));
  // console.log(`[MATCHED] Populated 'tv-matched' rail for TV page with ${shuffled.length} items`);
    } else if (pageType === 'movie') {
      populateFlowRail('movie-matched', shuffled.slice(0, 10));
  // console.log(`[MATCHED] Populated 'movie-matched' rail for MOVIE page with ${shuffled.length} items`);
    }
    
  // console.log(`✓ Loaded ${shuffled.length} matched items for ${userGenres.length} genres`);
  } catch (error) {
    console.error('Failed to load Matched to You:', error);
  }
}

async function fetchTMDBEndpoint(endpoint, filters = {}) {
  // For endpoints that support discovery filters, use the discover endpoint instead
  if (filters && Object.keys(filters).length > 0) {
    // Determine media type from endpoint
    const isTV = endpoint.includes('tv/');
    const mediaType = isTV ? 'tv' : 'movie';
    
    // Use custom sort_by if provided, otherwise map endpoint type to sort_by parameter
    let sortBy = filters.sort_by;
    if (!sortBy) {
      if (endpoint.includes('top_rated')) {
        sortBy = 'vote_average.desc';
      } else if (endpoint.includes('airing_today') || endpoint.includes('on_the_air')) {
        sortBy = 'popularity.desc';
      } else {
        sortBy = 'popularity.desc';
      }
    }
    
    const discoverParams = {
      ...filters,
      sort_by: sortBy,
    };
    
    // Remove sort_by from the original filters object since we've already set it
    delete discoverParams.sort_by;
    discoverParams.sortBy = sortBy;
    
    const data = await tmdbClient.discover(mediaType, discoverParams);
    return data.slice(0, 20); // Get up to 20 items per rail
  }
  
  // Standard endpoint fetch without filters
  const response = await fetch(`https://api.themoviedb.org/3/${endpoint}?api_key=${import.meta.env.VITE_TMDB_API_KEY || ''}&language=en-US&page=1`);
  
  if (!response.ok) {
    throw new Error(`TMDB API error: ${response.status}`);
  }
  
  const data = await response.json();
  return (data.results || []).slice(0, 20); // Get up to 20 items per rail
}

function populateFlowRail(railKey, items = []) {
  // console.log(`[POPULATE] Attempting to populate rail: ${railKey} with ${items.length} items`);
  
  const rail = document.querySelector(`[data-flow-rail="${railKey}"]`);
  if (!rail) {
    console.error(`[POPULATE] Rail element not found for key: ${railKey}`);
    return;
  }
  // console.log(`[POPULATE] Found rail element:`, rail);

  const container = rail.querySelector('[data-rail-container]');
  if (!container) {
    console.error(`[POPULATE] Container not found in rail: ${railKey}`);
    return;
  }
  // console.log(`[POPULATE] Found container:`, container);

  // Clear existing cards
  container.innerHTML = '';
  // console.log(`[POPULATE] Cleared existing content`);

  // Create cards for each item
  items.forEach((item, index) => {
    const card = createFlowRailCard(item, index);
    container.appendChild(card);
  // console.log(`[POPULATE] Added card ${index + 1}: ${item.title || item.name}`);
  });
  
  // console.log(`[POPULATE] Successfully populated ${railKey} with ${items.length} cards`);
}

function createFlowRailCard(item, index) {
  const button = document.createElement('button');
  button.className = 'sy-flow-rail-card';
  button.type = 'button';
  button.role = 'listitem';
  button.dataset.flowCard = '';
  button.dataset.tmdbId = item.id;
  button.dataset.mediaType = item.media_type || (item.first_air_date ? 'tv' : 'movie');

  // Set background image - prefer poster_path, fall back to backdrop_path
  const posterPath = item.poster_path || item.backdrop_path;
  if (posterPath) {
    const imageUrl = buildImageUrl(posterPath, 'w500');
    button.style.backgroundImage = `url(${imageUrl})`;
    button.style.backgroundSize = 'cover';
    button.style.backgroundPosition = 'center';
    button.style.backgroundRepeat = 'no-repeat';
  }

  // Add title overlay - use formatted title from convertToRailData
  const title = item.title || item.name || 'Untitled';
  const titleSpan = document.createElement('span');
  titleSpan.className = 'sy-flow-rail-card__title';
  titleSpan.textContent = title;
  button.appendChild(titleSpan);

  // Add watch progress for continue watching items
  if (item.watchProgress) {
    button.classList.add('sy-flow-rail-card--progress');
    
    // Create progress bar
    const progressBar = document.createElement('span');
    progressBar.className = 'sy-flow-rail-card__progress';
    progressBar.dataset.flowCardProgress = '';
    progressBar.style.width = `${item.watchProgress.percentage}%`;
    button.appendChild(progressBar);
    
    // Create time display
    const timeDisplay = document.createElement('span');
    timeDisplay.className = 'sy-flow-rail-card__time';
    timeDisplay.dataset.flowCardTime = '';
    timeDisplay.textContent = formatTime(item.watchProgress.timestamp);
    button.appendChild(timeDisplay);
  }

  // Add click handler
  button.addEventListener('click', handleFlowCardClick);

  return button;
}

async function handleFlowCardClick(event) {
  const card = event.currentTarget;
  const tmdbId = card.dataset.tmdbId;
  const mediaType = card.dataset.mediaType || 'movie';

  if (!tmdbId) return;

  // Check if this is a continue watching item
  const rail = card.closest('[data-flow-rail]');
  const isFromContinueWatching = rail?.dataset.flowRail === 'continue' || rail?.dataset.flowRail === 'tv-continue';
  
  if (isFromContinueWatching && flowState.profile?.id) {
    // Find the watch progress data for this item
    const continueData = getContinueWatchingForProfile(flowState.profile.id);
    const watchItem = continueData.find(item => 
      item.tmdbId == tmdbId && item.mediaType === mediaType
    );
    
    if (watchItem) {
  // console.log('[FLOW CARD] Continue watching item clicked:', watchItem);
      
      // Show confirmation to resume or start over
      const resumeConfirm = confirm(
        `Resume "${watchItem.title}" from ${formatTime(watchItem.timestamp)}?`
      );
      
      if (resumeConfirm) {
        handleResumePlayback(watchItem);
        return;
      }
    }
  }

  try {
    const details = await tmdbClient.getDetails(mediaType, tmdbId, { appendToResponse: 'credits,content_ratings,release_dates,keywords' });
    await showDetailsPage(mediaType, details);
  } catch (error) {
    handleIntegrationError(error, {
      onConfig: () => showToast('Configure TMDB credentials to browse details.', 'warning'),
      fallbackMessage: 'Unable to load details right now. Try again shortly.',
    });
  }
}

async function showDetailsPage(mediaType, details, { playback } = {}) {
  if (!details?.id) return;

  const route = mediaType === 'tv' ? ROUTES.TV_DETAILS : ROUTES.MOVIE_DETAILS;
  flowState.selection = {
    id: details.id,
    mediaType,
    title: details.title || details.name,
    details,
  };
  
  // Store current show ID for episode playback
  if (mediaType === 'tv') {
    flowState.currentShowId = details.id;
  }

  applyDetailsData(route, mediaType, details, { playback });
  setRoute(route);

  if (mediaType === 'tv') {
    // Store all seasons for selector
    flowState.currentShowSeasons = details.seasons || [];
    
    // Default to Season 1 instead of last aired episode
    const seasonNumber = details.seasons?.find((season) => season.season_number === 1)?.season_number
      ?? details.seasons?.find((season) => season.season_number > 0)?.season_number
      ?? 1;

    try {
      const season = await tmdbClient.getSeasonEpisodes(details.id, seasonNumber, { searchParams: { language: 'en-US' }, ttlMs: 0 });
      applyDetailsEpisodes(route, season?.episodes || [], season, details.seasons);
    } catch (error) {
      console.warn('Failed to load season episodes', error);
      applyDetailsEpisodes(route, [], null, details.seasons);
    }
  } else {
    applyDetailsEpisodes(route, []);
  }
}

function applyDetailsData(route, mediaType, details, { playback } = {}) {
  const container = document.querySelector(`[data-route="${route}"]`);
  if (!container) return;

  const mediaImage = container.querySelector('.sy-flow-page__media img');
  const titleElement = container.querySelector('[data-bind="details-title"]');
  const overviewElement = container.querySelector('[data-bind="details-overview"]');
  const ratingElement = container.querySelector('[data-bind="details-rating"]');
  const qualityElement = container.querySelector('[data-bind="details-quality"]');
  const castElement = container.querySelector('[data-bind="details-cast"]');
  const genresElement = container.querySelector('[data-bind="details-genres"]');
  const tagsElement = container.querySelector('[data-bind="details-tags"]');

  const title = details.title || details.name || 'Featured Title';
  const overview = details.overview || FALLBACK_OVERVIEW;
  const backdropUrl = buildImageUrl(details.backdrop_path || details.poster_path, 'w1280') || FALLBACK_BACKDROP;

  if (mediaImage) {
    mediaImage.src = backdropUrl;
    mediaImage.alt = `${title} key art`;
  }
  if (titleElement) titleElement.textContent = title;
  if (overviewElement) overviewElement.textContent = overview;

  const rating = getContentRating(details, mediaType) || (details.vote_average ? `${(details.vote_average * 10).toFixed(0)}% Match` : undefined);
  if (ratingElement && rating) {
    ratingElement.textContent = rating;
  }

  if (qualityElement) {
    qualityElement.textContent = mediaType === 'movie' ? 'Dolby Vision' : '4K HDR';
  }

  if (route === ROUTES.TV_DETAILS) {
    // Hide season pill since we now have a season dropdown
    const seasonElement = container.querySelector('[data-bind="details-season"]');
    if (seasonElement) {
      seasonElement.style.display = 'none';
    }
  } else {
    const runtimeElement = container.querySelector('[data-bind="details-runtime"]');
    if (runtimeElement) {
      runtimeElement.textContent = details.runtime ? formatRuntime(details.runtime) : 'Feature length';
    }
  }

  if (castElement) {
    const cast = (details.credits?.cast || []).slice(0, 4).map((person) => person?.name).filter(Boolean);
    castElement.innerHTML = `<strong>Cast:</strong> ${cast.length ? cast.join(', ') : 'TBA'}`;
  }

  if (genresElement) {
    const genres = (details.genres || []).map((genre) => genre?.name).filter(Boolean);
    genresElement.innerHTML = `<strong>Genres:</strong> ${genres.length ? genres.join(', ') : 'Unspecified'}`;
  }

  if (tagsElement) {
    const keywords = details.keywords?.results || details.keywords?.keywords || [];
    const tags = keywords.slice(0, 3).map((keyword) => keyword?.name).filter(Boolean);
    const description = tags.length ? tags.join(' · ') : mediaType === 'tv' ? 'Serialized · Suspenseful · Bingeable' : 'Cinematic · Gripping';
    const label = mediaType === 'tv' ? 'This show is:' : 'This movie is:';
    tagsElement.innerHTML = `<strong>${label}</strong> ${description}`;
  }

  const playButton = container.querySelector('[data-bind="details-play"]');
  attachPlaybackMetadata(playButton, details);
  if (playButton) {
    playButton.dataset.tmdbId = details.id;
    playButton.dataset.mediaType = mediaType;
    if (playback?.streamUrl) {
      playButton.dataset.sourceUrl = playback.streamUrl;
    }
    
    // Smart button logic for TV shows
    if (mediaType === 'tv' && flowState.profile?.id) {
      setupTVShowButton(playButton, details);
    }
  }

  const moreButton = container.querySelector('[data-bind="details-more"]');
  if (moreButton) {
    moreButton.dataset.movieId = details.id;
    moreButton.dataset.mediaType = mediaType;
  }
}

function applyDetailsEpisodes(route, episodes = [], season, allSeasons = []) {
  const container = document.querySelector(`[data-route="${route}"]`);
  if (!container) return;

  const list = container.querySelector('[data-bind="details-episodes"]');
  if (!list) return;
  
  // Populate season selector dropdown
  const seasonSelector = container.querySelector('[data-season-selector]');
  if (seasonSelector && allSeasons.length > 0) {
    const regularSeasons = allSeasons.filter(s => s.season_number > 0);
    if (regularSeasons.length > 1) {
      seasonSelector.style.display = 'block';
      seasonSelector.innerHTML = regularSeasons.map(s => 
        `<option value="${s.season_number}" ${s.season_number === season?.season_number ? 'selected' : ''}>
          ${s.name || `Season ${s.season_number}`}
        </option>`
      ).join('');
      
      // Add change handler
      seasonSelector.removeEventListener('change', handleSeasonChange);
      seasonSelector.addEventListener('change', handleSeasonChange);
    } else {
      seasonSelector.style.display = 'none';
    }
  }

  if (!episodes.length) {
    list.innerHTML = '<li class="sy-flow-episode-empty">Episodes coming soon.</li>';
    const heading = container.querySelector('[data-bind="details-episodes-heading"]');
    if (heading) heading.textContent = 'Episodes';
    return;
  }

  const episodeMarkup = episodes.slice(0, 4).map((episode) => {
    const still = buildImageUrl(episode.still_path, 'w400') || FALLBACK_POSTER;
    const title = sanitize(`${episode.episode_number}. ${episode.name || 'Untitled Episode'}`);
    const runtimeLabel = episode.runtime ? formatRuntime(episode.runtime) : '';
    const overview = sanitize(episode.overview || 'Summary coming soon.');
    return `
      <li class="sy-flow-episode-item" 
          data-episode-number="${episode.episode_number}" 
          data-season-number="${season?.season_number || 1}"
          data-episode-name="${sanitize(episode.name || 'Untitled Episode')}"
          style="cursor: pointer;">
        <div class="sy-flow-episode-thumb" style="background-image: url('${still}');"></div>
        <div class="sy-flow-episode-info">
          <div class="sy-flow-episode-title">
            <span>${title}</span>
            <span>${runtimeLabel}</span>
          </div>
          <p>${overview}</p>
        </div>
      </li>
    `;
  });

  list.innerHTML = episodeMarkup.join('');

  // Add click handlers for episodes
  list.querySelectorAll('.sy-flow-episode-item').forEach((episodeItem) => {
    episodeItem.addEventListener('click', () => {
  // console.log('[StreamYou] ========== EPISODE CLICKED ==========');
      
      // Parse as integers immediately
      const episodeNumber = parseInt(episodeItem.dataset.episodeNumber);
      const seasonNumber = parseInt(episodeItem.dataset.seasonNumber);
      const episodeName = episodeItem.dataset.episodeName || '';
      
  // console.log('[StreamYou] Episode number:', episodeNumber, '(type:', typeof episodeNumber, ')');
  // console.log('[StreamYou] Season number:', seasonNumber, '(type:', typeof seasonNumber, ')');
  // console.log('[StreamYou] Episode name:', episodeName);
      
      // Get the current show details from flowState or container
      const playBtn = container.querySelector('[data-bind="details-play"]');
  // console.log('[StreamYou] Play button found:', !!playBtn);
  // console.log('[StreamYou] flowState.currentShowId:', flowState.currentShowId);
  // console.log('[StreamYou] playBtn?.dataset?.tmdbId:', playBtn?.dataset?.tmdbId);
  // console.log('[StreamYou] playBtn?.dataset?.movieId:', playBtn?.dataset?.movieId);
      
      const tmdbId = flowState.currentShowId || playBtn?.dataset?.tmdbId || playBtn?.dataset?.movieId;
      const showTitle = container.querySelector('[data-bind="details-title"]')?.textContent || 'TV Show';
      
  // console.log('[StreamYou] Final tmdbId:', tmdbId);
  // console.log('[StreamYou] Show title:', showTitle);
      
      if (!tmdbId) {
        console.error('[StreamYou] ERROR: No TMDB ID found!');
        showToast('Unable to play episode. Show details not found.', 'error');
        return;
      }

      // Trigger playback with season and episode info
      const playButton = document.createElement('button');
      playButton.dataset.tmdbId = tmdbId;
      playButton.dataset.mediaType = 'tv';
      playButton.dataset.movieTitle = showTitle;
      playButton.dataset.season = seasonNumber;
      playButton.dataset.episode = episodeNumber;
      
      // console.log('[StreamYou] Created play button with data:', {
      //   tmdbId: playButton.dataset.tmdbId,
      //   mediaType: playButton.dataset.mediaType,
      //   movieTitle: playButton.dataset.movieTitle,
      //   season: playButton.dataset.season,
      //   episode: playButton.dataset.episode
      // });
      
      const event = new CustomEvent('play-episode', {
        detail: {
          button: playButton,
          movieId: tmdbId,
          mediaType: 'tv',
          movieTitle: showTitle,
          season: seasonNumber,
          episode: episodeNumber,
          episodeName: episodeName
        }
      });
      
  // console.log('[StreamYou] Calling handlePlayMovie with event:', event);
  // console.log('[StreamYou] Event detail:', event.detail);
      handlePlayMovie(event);
  // console.log('[StreamYou] ========== EPISODE HANDLER COMPLETE ==========');
    });
  });

  const heading = container.querySelector('[data-bind="details-episodes-heading"]');
  if (heading) {
    const seasonLabel = season?.name && season.name !== 'Specials'
      ? season.name
      : typeof season?.season_number === 'number'
        ? `Season ${season.season_number}`
        : null;
    heading.textContent = seasonLabel || 'Episodes';
  }
}

async function handleSeasonChange(event) {
  const seasonNumber = parseInt(event.target.value);
  const showId = flowState.currentShowId;
  
  if (!showId || !seasonNumber) {
    console.error('[StreamYou] Missing show ID or season number');
    return;
  }
  
  // console.log(`[StreamYou] Loading season ${seasonNumber} for show ${showId}`);
  
  try {
    const season = await tmdbClient.getSeasonEpisodes(showId, seasonNumber, { 
      searchParams: { language: 'en-US' }, 
      ttlMs: 0 
    });
    applyDetailsEpisodes(ROUTES.TV_DETAILS, season?.episodes || [], season, flowState.currentShowSeasons);
  } catch (error) {
    console.error('[StreamYou] Failed to load season:', error);
    showToast('Failed to load season episodes', 'error');
  }
}

function formatRuntime(runtimeInMinutes) {
  if (!runtimeInMinutes || Number.isNaN(runtimeInMinutes)) {
    return '';
  }
  const hours = Math.floor(runtimeInMinutes / 60);
  const minutes = runtimeInMinutes % 60;
  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  return `${minutes}m`;
}

function formatTimestamp(seconds) {
  if (seconds == null || Number.isNaN(seconds)) {
    return '00:00';
  }
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remaining = totalSeconds % 60;
  if (hours) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`;
}

function getContentRating(details, mediaType) {
  if (mediaType === 'tv') {
    return details.content_ratings?.results?.find((rating) => rating.iso_3166_1 === 'US')?.rating
      || details.content_ratings?.results?.[0]?.rating
      || null;
  }

  const release = details.release_dates?.results?.find((item) => item.iso_3166_1 === 'US');
  const certification = release?.release_dates?.find((entry) => entry.certification)?.certification;
  return certification || null;
}

function buildSeasonLabel(details) {
  if (!details) return 'Latest Episodes';
  // No longer showing specific episode numbers since we have season dropdown
  if (details.number_of_seasons) {
    const count = details.number_of_seasons;
    return count > 1 ? `${count} Seasons` : 'Limited Series';
  }
  return 'Episodes';
}


async function bootstrap() {
  await Promise.allSettled([hydrateHeroCard(), hydratePreviewCarousel('trending'), primeFlowRails()]);
}

async function hydrateHeroCard() {
  const scope = document.querySelector('[data-bind-scope="hero-primary"]');
  if (!scope) return;

  try {
    // Load top 10 content for rotation if not already loaded
    if (heroRotationState.homeContent.length === 0) {
      const loaded = await loadHeroContent();
      if (!loaded) {
        showToast('Unable to load hero content', 'warning');
        return;
      }
    }
    
    // Start with first item
    const primary = heroRotationState.homeContent[0];
    if (!primary) {
      showToast('No hero content available', 'warning');
      return;
    }
    
    heroRotationState.homeIndex = 0;
    await applyHeroData(scope, primary);
    await applyFlowHomeHero(primary);
    
    // Create carousel
    createHeroCarousel('home', heroRotationState.homeContent);
    
    // Start rotation
    startHeroRotation('home');
    
  // console.log('[HERO ROTATION] Home hero initialized with rotation');
  } catch (error) {
    handleIntegrationError(error, {
      onConfig: () => {
        showToast('Set VITE_TMDB_API_KEY (or VITE_TMDB_ACCESS_TOKEN) to hydrate the hero banner.', 'warning');
      },
    });
  }
}

async function hydrateTVShowsPage() {
  // console.log('[StreamYou] Hydrating TV Shows page...');
  
  // Hydrate TV shows hero
  await hydrateTVShowsHero();
  
  // Hydrate all TV rails
  await Promise.allSettled([
    hydrateTVRail('tv-matched'),
    hydrateTVRail('tv-continue'),
    hydrateTVGenreMix('tv-action-comedy'),
    hydrateTVGenreMix('tv-adult-animation'),
    hydrateTVGenreMix('tv-family-cartoons'),
    hydrateTVGenreMix('tv-sci-fi-fantasy'),
    hydrateTVGenreMix('tv-crime-mystery'),
    hydrateTVGenreMix('tv-foreign'),
    hydrateTVGenreMix('tv-anime'),
    hydrateTVGenreMix('tv-documentaries'),
    hydrateTVGenreMix('tv-history-dramas'),
    hydrateTVGenreMix('tv-history-reality'),
    hydrateTVGenreMix('tv-true-crime'),
    primeFlowRails() // This will handle the standard TMDB endpoint rails
  ]);
  
  // Always load fresh TV matched content after other content loads
  // console.log('[TV SHOWS] Loading fresh TV matched content...');
  await loadMatchedToYouRail('tv');
}

async function hydrateTVShowsHero() {
  const scope = document.querySelector('[data-bind-scope="tv-shows-hero"]');
  if (!scope) return;

  try {
    // Load top 10 content for rotation if not already loaded
    if (heroRotationState.tvContent.length === 0) {
      const loaded = await loadHeroContent();
      if (!loaded) {
        showToast('Unable to load TV hero content', 'warning');
        return;
      }
    }
    
    // Start with first TV show
    const primary = heroRotationState.tvContent[0];
    if (!primary) {
      console.warn('[StreamYou] No TV shows found for hero rotation');
      return;
    }
    
    heroRotationState.tvIndex = 0;
    await applyHeroData(scope, primary);
    await applyTVShowsHero(primary);
    
    // Create carousel
    createHeroCarousel('tv', heroRotationState.tvContent);
    
    // Start rotation
    startHeroRotation('tv');
    
  // console.log('[HERO ROTATION] TV Shows hero initialized with rotation:', primary.name || primary.title);
  } catch (error) {
    console.error('[StreamYou] Error hydrating TV shows hero:', error);
    handleIntegrationError(error, {
      onConfig: () => {
        showToast('Configure TMDB to load TV shows.', 'warning');
      },
    });
  }
}

async function applyTVShowsHero(item) {
  const scope = document.querySelector('[data-bind-scope="tv-shows-hero"]');
  if (!scope || !item) return;

  const title = scope.querySelector('[data-bind="title"]');
  const overview = scope.querySelector('[data-bind="overview"]');
  const badge = scope.querySelector('[data-bind="badge"]');
  const playButton = scope.querySelector('[data-bind="play-button"]');
  const infoButton = scope.querySelector('[data-bind="info-button"]');
  const backdropImage = document.querySelector('[data-route="tv_shows_page"] .sy-flow-page__media img');

  const formattedTitle = item.name || item.title || 'Featured TV Show';
  const formattedOverview = item.overview || 'A must-watch television series.';
  const heroImage = buildImageUrl(item.backdrop_path, 'w780') || 'https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?w=900&h=600&fit=crop';

  if (title) title.textContent = formattedTitle;
  if (overview) overview.textContent = formattedOverview;
  if (badge) {
    badge.textContent = 'Top Rated TV';
  }
  if (backdropImage) {
    backdropImage.src = heroImage;
    backdropImage.alt = `${formattedTitle} hero backdrop`;
  }

  if (playButton) {
    playButton.dataset.tmdbId = item.id;
    playButton.dataset.mediaType = 'tv';
    playButton.dataset.movieTitle = formattedTitle;
    
    // Setup smart TV button
    await setupHeroTVButton(playButton, item);
  }

  if (infoButton) {
    infoButton.dataset.movieId = item.id;
    infoButton.dataset.mediaType = 'tv';
  }
}

async function hydrateTVRail(railId) {
  // console.log(`[TV RAIL] Hydrating rail: ${railId}`);
  const rail = document.querySelector(`[data-flow-rail="${railId}"]`);
  if (!rail) {
  // console.log(`[TV RAIL] Rail element not found for: ${railId}`);
    return;
  }
  
  const container = rail.querySelector('[data-rail-container]');
  if (!container) {
  // console.log(`[TV RAIL] Container not found in rail: ${railId}`);
    return;
  }

  try {
    const profile = flowState.profile;
    const profileGenres = profile?.genres || [];
    
  // console.log(`[TV RAIL] Profile genres for ${railId}:`, profileGenres);
    
    let shows = [];
    
    if (railId === 'tv-matched') {
      // Skip - this rail is handled by loadMatchedToYouRail() which has better age filtering
  // console.log(`[TV RAIL] Skipping tv-matched - handled by loadMatchedToYouRail()`);
      return;
    } else if (railId === 'tv-continue') {
      // Skip tv-continue rail - handled by updateContinueWatchingRail()
  // console.log(`[TV RAIL] Skipping tv-continue - handled by updateContinueWatchingRail()`);
      return;
    }
    
    if (shows.length > 0) {
      populateFlowRail(railId, shows.slice(0, 10));
  // console.log(`[StreamYou] Hydrated rail: ${railId}`, shows.length, 'shows');
    } else {
  // console.log(`[TV RAIL] No shows found for ${railId}`);
    }
  } catch (error) {
    console.error(`[StreamYou] Error hydrating rail ${railId}:`, error);
  }
}

async function hydrateTVGenreMix(railId) {
  const rail = document.querySelector(`[data-flow-rail="${railId}"]`);
  if (!rail) return;
  
  const container = rail.querySelector('[data-rail-container]');
  const genreMix = rail.dataset.tvGenreMix;
  
  if (!container || !genreMix) return;

  try {
    // Parse genre IDs (e.g., "28,35" for Action & Comedy)
    const genreIds = genreMix.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
    
    // Determine rail type
    const isAnimationRail = genreIds.includes(16);
    const isDocumentariesRail = genreIds.includes(99) && railId === 'tv-documentaries';
    const isForeignRail = railId === 'tv-foreign';
    const isAnimeRail = railId === 'tv-anime';
    const isHistoryDramasRail = railId === 'tv-history-dramas';
    const isHistoryRealityRail = railId === 'tv-history-reality';
    const isTrueCrimeRail = railId === 'tv-true-crime';
    
    // Build discover parameters
    const discoverParams = {
      sortBy: 'popularity.desc'
    };
    
    let shows = [];
    
    if (isForeignRail) {
      // Foreign rail: Non-English, non-animated content
      // We'll fetch multiple pages and filter client-side since TMDB doesn't support excluding English directly
      discoverParams.without_genres = [16]; // Exclude animation
      
      // Fetch from different popular non-English language TV markets
      const foreignLanguages = ['ko', 'es', 'ja', 'fr', 'de', 'it', 'pt', 'tr', 'ar', 'hi'];
      const allForeignShows = [];
      
      for (const lang of foreignLanguages.slice(0, 5)) { // Get top 5 languages to avoid too many requests
        try {
          const langShows = await tmdbClient.discover('tv', {
            ...discoverParams,
            with_original_language: lang
          });
          allForeignShows.push(...langShows);
        } catch (err) {
          console.warn(`[StreamYou] Failed to fetch ${lang} shows:`, err);
        }
      }
      
      // Sort by popularity and remove duplicates
      const uniqueShows = Array.from(new Map(allForeignShows.map(s => [s.id, s])).values());
      shows = uniqueShows.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      
    } else if (isAnimeRail) {
      // Anime rail: Japanese animated content
      discoverParams.with_genres = [16]; // Animation only
      discoverParams.with_original_language = 'ja'; // Japanese language
      shows = await tmdbClient.discover('tv', discoverParams);
    } else if (isHistoryDramasRail) {
      // History Dramas: War & Politics (10768) + History genre (36) - English language dramas
      discoverParams.with_genres = [10768]; // War & Politics (TV genre)
      discoverParams.without_genres = [16, 99, 10764]; // Exclude animation, documentaries, reality
      discoverParams.with_original_language = 'en';
      shows = await tmdbClient.discover('tv', discoverParams);
    } else if (isHistoryRealityRail) {
      // History & Reality: Documentary (99) + Reality (10764) - English language reality/documentary shows
      discoverParams.with_genres = [99, 10764]; // Documentary or Reality
      discoverParams.without_genres = [16]; // Exclude animation
      discoverParams.with_original_language = 'en';
      shows = await tmdbClient.discover('tv', discoverParams);
    } else if (isTrueCrimeRail) {
      // True Crime: Explicitly search for specific true crime documentary shows only
      // Some shows need multiple search attempts with different query formats
      const trueCrimeShowSearches = [
        { title: 'Cold Case Files', searches: ['Cold Case Files'] },
        { title: 'Homicide Hunter', searches: ['Homicide Hunter'] },
        { title: 'Snapped', searches: ['Snapped'] },
        { title: 'The Keepers', searches: ['The Keepers'] },
        { title: 'Nightmare Next Door', searches: ['Nightmare Next Door'] },
        { title: 'Unsolved Mysteries', searches: ['Unsolved Mysteries'] },
        { title: '20/20', searches: ['20/20 ABC', 'ABC 20/20', 'twenty twenty ABC'] },
        { title: "Don't F**k With Cats", searches: ["Don't F**k With Cats"] },
        { title: 'Making a Murderer', searches: ['Making a Murderer'] },
        { title: 'A Crime to Remember', searches: ['A Crime to Remember'] },
        { title: 'Forensic Files', searches: ['Forensic Files'] },
        { title: 'The Jinx', searches: ['The Jinx'] },
        { title: 'Murder Chose Me', searches: ['Murder Chose Me'] },
        { title: '48 Hours', searches: ['48 Hours CBS', '48 Hours'] },
        { title: 'Evil Lives Here', searches: ['Evil Lives Here'] },
        { title: 'Murdaugh Murders', searches: ['Murdaugh Murders'] },
        { title: 'Deadly Women', searches: ['Deadly Women'] },
        { title: 'The First 48', searches: ['The First 48'] },
        { title: 'Night Stalker', searches: ['Night Stalker: The Hunt'] },
        { title: 'The Staircase', searches: ['The Staircase'] },
        { title: 'Small Town Murder', searches: ['Small Town Murder'] },
        { title: 'Dateline NBC', searches: ['Dateline NBC', 'Dateline'] },
        { title: 'Killer Kids', searches: ['Killer Kids'] },
        { title: 'On the Case with Paula Zahn', searches: ['On the Case with Paula Zahn'] }
      ];
      
      // Search for each show explicitly using searchMulti and filter for TV shows
      const allShows = [];
      for (const showSearch of trueCrimeShowSearches) {
        let foundShow = null;
        
        // Try each search variation
        for (const searchTerm of showSearch.searches) {
          if (foundShow) break;
          
          try {
            const searchResults = await tmdbClient.searchMulti(searchTerm);
            if (searchResults && searchResults.length > 0) {
              // Filter for TV shows only
              const tvShows = searchResults.filter(result => {
                if (result.media_type !== 'tv') return false;
                
                const resultTitle = (result.title || result.name || '').toLowerCase();
                const searchLower = searchTerm.toLowerCase();
                
                // Exclude obvious wrong matches for 20/20
                if (showSearch.title === '20/20') {
                  if (resultTitle.includes('roaring')) return false;
                  if (resultTitle.includes('twenties') && !resultTitle.includes('20/20')) return false;
                  // Only accept if it has "20" in the title and is from ABC or is specifically "20/20"
                  if (resultTitle.includes('20/20') || resultTitle.includes('20 20')) return true;
                  return false;
                }
                
                return true;
              });
              
              if (tvShows.length > 0) {
                foundShow = tvShows[0];
              }
            }
          } catch (error) {
            console.warn(`Could not find show with search term: ${searchTerm}`, error);
          }
        }
        
        if (foundShow) {
          allShows.push(foundShow);
        }
      }
      
      // Remove duplicates (in case any shows appear under multiple search terms)
      const uniqueShows = Array.from(new Map(allShows.map(s => [s.id, s])).values());
      
      shows = uniqueShows;
    } else if (isDocumentariesRail) {
      // Documentaries: Educational, science, nature, history, biography documentaries
      // Exclude political, social, and adult-themed content
      discoverParams.with_genres = [99]; // Documentary
      discoverParams.without_genres = [16, 10764]; // Exclude animation and reality
      discoverParams.with_original_language = 'en';
      
      // Get a larger set to filter from
      const allDocs = await tmdbClient.discover('tv', discoverParams);
      
      // Filter out adult-rated and politically/socially charged content
      const excludeKeywords = [
        'sex', 'sexual', 'gender', 'lgbtq', 'lgbt', 'trans', 'transgender',
        'feminist', 'feminism', 'politics', 'political', 'trump', 'biden',
        'election', 'conservative', 'liberal', 'abortion', 'racism', 'racist',
        'social justice', 'activism', 'activist', 'protest', 'woke'
      ];
      
      shows = allDocs.filter(show => {
        const title = (show.name || show.title || '').toLowerCase();
        const overview = (show.overview || '').toLowerCase();
        const combined = `${title} ${overview}`;
        
        // Exclude if title or overview contains sensitive keywords
        const hasSensitiveContent = excludeKeywords.some(keyword => 
          combined.includes(keyword.toLowerCase())
        );
        
        if (hasSensitiveContent) return false;
        
        // Prefer shows with educational keywords
        const educationalKeywords = [
          'science', 'nature', 'universe', 'space', 'planet', 'earth',
          'animals', 'wildlife', 'ocean', 'history', 'ancient', 'civilization',
          'engineering', 'technology', 'how', 'made', 'built', 'works',
          'discovery', 'explore', 'journey', 'world', 'life', 'story'
        ];
        
        const hasEducationalContent = educationalKeywords.some(keyword =>
          combined.includes(keyword.toLowerCase())
        );
        
        // Include if it has educational content OR if it's clean and from known educational networks
        return hasEducationalContent || !hasSensitiveContent;
      });
      
    } else if (isAnimationRail) {
      // Animation rails (Adult Animation, Family & Cartoons)
      discoverParams.genres = genreIds;
      shows = await tmdbClient.discover('tv', discoverParams);
    } else {
      // General genre mixes: Exclude animation, English only
      discoverParams.genres = genreIds;
      discoverParams.without_genres = [16]; // Exclude animation
      discoverParams.with_original_language = 'en'; // English only
      shows = await tmdbClient.discover('tv', discoverParams);
    }
    
    if (shows.length > 0) {
      populateFlowRail(railId, shows.slice(0, 10));
  // console.log(`[StreamYou] Hydrated genre mix rail: ${railId}`, genreIds, shows.length, 'shows');
    }
  } catch (error) {
    console.error(`[StreamYou] Error hydrating genre mix ${railId}:`, error);
  }
}

// Movies Page Functions
async function hydrateMoviesPage() {
  // console.log('[MOVIES] === Starting Movies page hydration ===');
  
  // Hydrate movies hero
  await hydrateMoviesHero();
  
  // Hydrate all movie rails
  await Promise.allSettled([
    hydrateMovieRail('movie-matched'),
    hydrateMovieRail('movie-continue'),
    hydrateMovieGenreMix('movie-action'),
    hydrateMovieGenreMix('movie-comedy'),
    hydrateMovieGenreMix('movie-drama'),
    hydrateMovieGenreMix('movie-horror'),
    hydrateMovieGenreMix('movie-sci-fi'),
    hydrateMovieGenreMix('movie-thriller'),
    hydrateMovieGenreMix('movie-romance'),
    hydrateMovieGenreMix('movie-animation'),
    hydrateMovieGenreMix('movie-documentaries'),
    hydrateMovieGenreMix('movie-crime'),
    hydrateMovieGenreMix('movie-mystery'),
    hydrateMovieGenreMix('movie-fantasy'),
    hydrateMovieGenreMix('movie-family'),
    primeFlowRails() // This will handle the standard TMDB endpoint rails
  ]);
  
  // Always load fresh movie matched content after other content loads
  // console.log('[MOVIES] Loading fresh movie matched content...');
  await loadMatchedToYouRail('movie');
}

async function hydrateMoviesHero() {
  const scope = document.querySelector('[data-bind-scope="movies-hero"]');
  if (!scope) return;

  try {
    // Load top 10 content for rotation if not already loaded
    if (heroRotationState.movieContent.length === 0) {
      const loaded = await loadHeroContent();
      if (!loaded) {
        showToast('Unable to load movie hero content', 'warning');
        return;
      }
    }
    
    // Start with first movie
    const primary = heroRotationState.movieContent[0];
    if (!primary) {
      console.warn('[StreamYou] No movies found for hero rotation');
      return;
    }
    
    heroRotationState.movieIndex = 0;
    await applyHeroData(scope, primary);
    await applyMoviesHero(primary);
    
    // Create carousel
    createHeroCarousel('movie', heroRotationState.movieContent);
    
    // Start rotation
    startHeroRotation('movie');
    
  // console.log('[HERO ROTATION] Movies hero initialized with rotation:', primary.name || primary.title);
  } catch (error) {
    console.error('[StreamYou] Error hydrating movies hero:', error);
    handleIntegrationError(error, {
      onConfig: () => {
        showToast('Configure TMDB to load movies.', 'warning');
      },
    });
  }
}

async function applyMoviesHero(item) {
  const scope = document.querySelector('[data-bind-scope="movies-hero"]');
  if (!scope || !item) return;

  const title = scope.querySelector('[data-bind="title"]');
  const overview = scope.querySelector('[data-bind="overview"]');
  const badge = scope.querySelector('[data-bind="badge"]');
  const playButton = scope.querySelector('[data-bind="play-button"]');
  const infoButton = scope.querySelector('[data-bind="info-button"]');
  const backdropImage = document.querySelector('[data-route="movies_page"] .sy-flow-page__media img');

  const formattedTitle = item.name || item.title || 'Featured Movie';
  const formattedOverview = item.overview || 'A must-watch film.';
  const heroImage = buildImageUrl(item.backdrop_path, 'w780') || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=900&h=600&fit=crop';

  if (title) title.textContent = formattedTitle;
  if (overview) overview.textContent = formattedOverview;
  if (badge) {
    badge.textContent = 'Top Rated Movies';
  }
  if (backdropImage) {
    backdropImage.src = heroImage;
    backdropImage.alt = `${formattedTitle} hero backdrop`;
  }

  // Set up movie buttons (no TV-specific logic needed)
  if (playButton && infoButton) {
    playButton.dataset.movieId = item.id;
    playButton.dataset.mediaType = 'movie';
    infoButton.dataset.movieId = item.id;
    infoButton.dataset.mediaType = 'movie';
  }
}

async function hydrateMovieRail(railId) {
  const rail = document.querySelector(`[data-flow-rail="${railId}"]`);
  if (!rail) {
  // console.log(`[MOVIE RAIL] Rail element not found for: ${railId}`);
    return;
  }
  
  const container = rail.querySelector('[data-rail-container]');
  if (!container) {
  // console.log(`[MOVIE RAIL] Container not found in rail: ${railId}`);
    return;
  }

  try {
    const profile = flowState.profile;
    const profileGenres = profile?.genres || [];
    
  // console.log(`[MOVIE RAIL] Profile genres for ${railId}:`, profileGenres);
    
    let movies = [];
    
    if (railId === 'movie-matched') {
      // Skip - this rail is handled by loadMatchedToYouRail() which has better age filtering
  // console.log(`[MOVIE RAIL] Skipping movie-matched - handled by loadMatchedToYouRail()`);
      return;
    } else if (railId === 'movie-continue') {
      // Skip movie-continue rail - handled by updateContinueWatchingRail()
  // console.log(`[MOVIE RAIL] Skipping movie-continue - handled by updateContinueWatchingRail()`);
      return;
    }
    
    if (movies.length > 0) {
      populateFlowRail(railId, movies.slice(0, 10));
  // console.log(`[StreamYou] Hydrated rail: ${railId}`, movies.length, 'movies');
    } else {
  // console.log(`[MOVIE RAIL] No movies found for ${railId}`);
    }
  } catch (error) {
    console.error(`[StreamYou] Error hydrating rail ${railId}:`, error);
  }
}

async function hydrateMovieGenreMix(railId) {
  const rail = document.querySelector(`[data-flow-rail="${railId}"]`);
  if (!rail) return;
  
  const container = rail.querySelector('[data-rail-container]');
  const genreMix = rail.dataset.movieGenreMix;
  
  if (!container || !genreMix) return;

  try {
    // Parse genre IDs (e.g., "28" for Action)
    const genreIds = genreMix.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
    
    // Build discover parameters
    const discoverParams = {
      sortBy: 'popularity.desc',
      genres: genreIds,
      with_original_language: 'en' // English movies
    };
    
    // Handle special cases for documentaries
    if (genreIds.includes(99) && railId === 'movie-documentaries') {
      // For documentaries, remove language restriction and allow international films
      delete discoverParams.with_original_language;
    }
    
    const movies = await tmdbClient.discover('movie', discoverParams);
    
    if (movies.length > 0) {
      populateFlowRail(railId, movies.slice(0, 10));
  // console.log(`[StreamYou] Hydrated genre mix rail: ${railId}`, genreIds, movies.length, 'movies');
    }
  } catch (error) {
    console.error(`[StreamYou] Error hydrating genre mix ${railId}:`, error);
  }
}

// My List functionality
async function hydrateMyListPage() {
  // console.log('[MY LIST] === Starting My List page hydration ===');
  
  try {
    const myListData = getMyListData();
    populateMyListPage(myListData);
    updateMyListStats(myListData);
  } catch (error) {
    console.error('[MY LIST] Error hydrating My List page:', error);
  }
}

function getMyListData() {
  const profileId = flowState.profile?.id || 'default';
  const storageKey = `mylist_${profileId}`;
  
  try {
    const stored = localStorage.getItem(storageKey);
    return stored ? JSON.parse(stored) : { movies: [], shows: [] };
  } catch (error) {
    console.error('[MY LIST] Error loading data:', error);
    return { movies: [], shows: [] };
  }
}

function saveMyListData(data) {
  const profileId = flowState.profile?.id || 'default';
  const storageKey = `mylist_${profileId}`;
  
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  // console.log('[MY LIST] Saved data for profile:', profileId);
  } catch (error) {
    console.error('[MY LIST] Error saving data:', error);
  }
}

function addToMyList(item, type) {
  const myListData = getMyListData();
  const targetArray = type === 'movie' ? myListData.movies : myListData.shows;
  
  // Check if item already exists
  const exists = targetArray.some(existing => existing.id === item.id);
  if (exists) {
    showToast(`${item.title || item.name} is already in your list`, 'info');
    return false;
  }
  
  // Create properly structured list item with all necessary data
  const details = item.details || item;
  
  const listItem = {
    id: item.id || details.id,
    title: item.title || details.title || details.name,
    name: details.name,
    overview: details.overview,
    poster_path: details.poster_path,
    backdrop_path: details.backdrop_path,
    release_date: details.release_date,
    first_air_date: details.first_air_date,
    vote_average: details.vote_average,
    genre_ids: details.genre_ids,
    genres: details.genres,
    content_rating: details.content_rating || item.content_rating,
    certification: details.certification || item.certification,
    addedAt: new Date().toISOString(),
    type: type,
    mediaType: type
  };
  
  targetArray.push(listItem);
  saveMyListData(myListData);
  
  showToast(`Added ${item.title || item.name || details.title || details.name} to My List`, 'success');
  
  // If we're on My List page, refresh it
  if (flowState.currentRoute === ROUTES.MY_LIST) {
    hydrateMyListPage();
  }
  
  return true;
}

function removeFromMyList(itemId, type) {
  const myListData = getMyListData();
  const targetArray = type === 'movie' ? myListData.movies : myListData.shows;
  
  const index = targetArray.findIndex(item => item.id === itemId);
  if (index === -1) {
    console.warn('[MY LIST] Item not found for removal:', itemId);
    return false;
  }
  
  const removedItem = targetArray.splice(index, 1)[0];
  saveMyListData(myListData);
  
  showToast(`Removed ${removedItem.title || removedItem.name} from My List`, 'info');
  
  // If we're on My List page, refresh it
  if (flowState.currentRoute === ROUTES.MY_LIST) {
    hydrateMyListPage();
  }
  
  return true;
}

function populateMyListPage(myListData) {
  const moviesGrid = document.querySelector('[data-movies-grid]');
  const showsGrid = document.querySelector('[data-shows-grid]');
  const moviesEmpty = document.querySelector('[data-movies-empty]');
  const showsEmpty = document.querySelector('[data-shows-empty]');
  
  if (!moviesGrid || !showsGrid) return;
  
  // Populate movies
  if (myListData.movies.length === 0) {
    moviesGrid.innerHTML = '';
    moviesGrid.appendChild(moviesEmpty);
  } else {
    if (moviesEmpty && moviesEmpty.parentNode) moviesEmpty.remove();
    moviesGrid.innerHTML = '';
    myListData.movies.forEach(movie => {
      const movieCard = createMyListCard(movie, 'movie');
      moviesGrid.appendChild(movieCard);
    });
  }
  
  // Populate TV shows
  if (myListData.shows.length === 0) {
    showsGrid.innerHTML = '';
    showsGrid.appendChild(showsEmpty);
  } else {
    if (showsEmpty && showsEmpty.parentNode) showsEmpty.remove();
    showsGrid.innerHTML = '';
    myListData.shows.forEach(show => {
      const showCard = createMyListCard(show, 'tv');
      showsGrid.appendChild(showCard);
    });
  }
}

function createMyListCard(item, type) {
  const card = document.createElement('div');
  card.className = 'sy-my-list-item';
  card.dataset.itemId = item.id;
  card.dataset.itemType = type;
  
  // Use buildImageUrl function with proper fallback handling
  const poster = buildImageUrl(item.poster_path || item.backdrop_path, 'w300') || FALLBACK_POSTER;
  
  const title = item.title || item.name || 'Unknown Title';
  const year = item.release_date 
    ? new Date(item.release_date).getFullYear()
    : item.first_air_date 
      ? new Date(item.first_air_date).getFullYear()
      : 'N/A';
  
  const rating = item.content_rating || item.certification || 'NR';
  const typeLabel = type === 'movie' ? 'Movie' : 'TV Show';
  
  const description = item.overview 
    ? item.overview.length > 120 
      ? item.overview.substring(0, 120) + '...'
      : item.overview
    : 'No description available.';
  
  card.innerHTML = `
    <div class="sy-my-list-item__poster">
      <img src="${poster}" alt="${title} poster" loading="lazy">
    </div>
    <div class="sy-my-list-item__content">
      <div class="sy-my-list-item__header">
        <h3 class="sy-my-list-item__title">${title}</h3>
        <div class="sy-my-list-item__meta">
          <span class="sy-my-list-item__year">${year}</span>
          <span class="sy-my-list-item__rating">${rating}</span>
          <span class="sy-my-list-item__type">${typeLabel}</span>
        </div>
      </div>
      <p class="sy-my-list-item__description">${description}</p>
      <div class="sy-my-list-item__actions">
        <button class="sy-my-list-item__btn sy-my-list-item__btn--primary" data-action="play-item">
          Play
        </button>
        <button class="sy-my-list-item__btn sy-my-list-item__btn--secondary" data-action="view-details">
          Info
        </button>
        <button class="sy-my-list-item__btn sy-my-list-item__btn--remove" data-action="remove-from-list">
          Remove
        </button>
      </div>
    </div>
  `;
  
  // Add event listeners
  card.addEventListener('click', (e) => {
    const action = e.target.dataset.action;
    
    if (action === 'remove-from-list') {
      e.preventDefault();
      removeFromMyList(item.id, type);
    } else if (action === 'view-details') {
      e.preventDefault();
      const detailsRoute = type === 'movie' ? ROUTES.MOVIE_DETAILS : ROUTES.TV_DETAILS;
      flowState.selection = item;
      setRoute(detailsRoute);
    } else if (action === 'play-item') {
      e.preventDefault();
  // console.log('[MY LIST] Playing item:', title);
      showToast(`Playing ${title}...`, 'info');
    } else if (!action && e.target.closest('.sy-my-list-item__actions') === null) {
      const detailsRoute = type === 'movie' ? ROUTES.MOVIE_DETAILS : ROUTES.TV_DETAILS;
      flowState.selection = item;
      setRoute(detailsRoute);
    }
  });
  
  return card;
}

function updateMyListStats(myListData) {
  const totalCount = myListData.movies.length + myListData.shows.length;
  const moviesCount = myListData.movies.length;
  const showsCount = myListData.shows.length;
  
  const countElement = document.querySelector('[data-my-list-count]');
  const moviesCountElement = document.querySelector('[data-movies-count]');
  const showsCountElement = document.querySelector('[data-shows-count]');
  
  if (countElement) {
    countElement.textContent = `${totalCount} ${totalCount === 1 ? 'item' : 'items'}`;
  }
  
  if (moviesCountElement) {
    moviesCountElement.textContent = `${moviesCount} ${moviesCount === 1 ? 'movie' : 'movies'}`;
  }
  
  if (showsCountElement) {
    showsCountElement.textContent = `${showsCount} ${showsCount === 1 ? 'show' : 'shows'}`;
  }
}

async function hydratePreviewCarousel(filterKey) {
  const cards = Array.from(document.querySelectorAll('[data-bind-scope="preview-card"]'));
  if (!cards.length) return;

  let dataset = previewDataCache.get(filterKey);
  if (!dataset) {
    try {
      dataset = await loadPreviewDataset(filterKey);
      previewDataCache.set(filterKey, dataset);
    } catch (error) {
      handleIntegrationError(error, {
        onConfig: () => {
          showToast('Configure TMDB credentials to populate preview rails.', 'warning');
        },
      });
      return;
    }
  }

  cards.forEach((card, index) => {
    const media = dataset[index];
    if (media) {
      applyPreviewCard(card, media, { position: index });
    }
  });

  updateFlowRail(filterKey, dataset);
}

async function loadPreviewDataset(filterKey) {
  const normalizedKey = (filterKey || 'trending').toLowerCase();
  
  // Get current profile genres
  const profile = flowState.profile;
  const profileGenres = profile?.genres || [];
  
  // If profile has genres, use discover with genre filter for "Matched to You"
  if (normalizedKey === 'trending' && profileGenres.length > 0) {
    // Mix of movies and TV shows based on user's genre preferences
    const movies = await tmdbClient.discover('movie', { 
      genres: profileGenres,
      sortBy: 'popularity.desc'
    });
    const tvShows = await tmdbClient.discover('tv', { 
      genres: profileGenres,
      sortBy: 'popularity.desc'
    });
    
    // Interleave movies and TV shows
    const combined = [];
    const maxLength = Math.max(movies.length, tvShows.length);
    for (let i = 0; i < maxLength; i++) {
      if (movies[i]) combined.push(movies[i]);
      if (tvShows[i]) combined.push(tvShows[i]);
    }
    return combined.slice(0, 20);
  }
  
  // Default behavior for other rails
  switch (normalizedKey) {
    case 'continue watching':
      return tmdbClient.getTrending('tv', 'day');
    case 'new for you':
      return profileGenres.length > 0
        ? tmdbClient.discover('movie', { genres: profileGenres, sortBy: 'release_date.desc' })
        : tmdbClient.getPopular('movie');
    case 'trending':
    default:
      return tmdbClient.getTrending('movie', 'day');
  }
}

async function applyHeroData(scope, item) {
  const title = scope.querySelector('[data-bind="title"]');
  const overview = scope.querySelector('[data-bind="overview"]');
  const backdrop = scope.querySelector('[data-bind="backdrop"]');
  const playButton = scope.querySelector('[data-bind="play-button"]');
  const infoButton = scope.querySelector('[data-bind="info-button"]');

  const formattedTitle = item.title || 'Featured Title';
  const formattedOverview = item.overview || FALLBACK_OVERVIEW;
  const heroImage = buildImageUrl(item.backdrop_path, 'w780') || FALLBACK_BACKDROP;

  if (title) title.textContent = formattedTitle;
  if (overview) overview.textContent = formattedOverview;
  if (backdrop) {
    backdrop.src = heroImage;
    backdrop.alt = `${formattedTitle} hero backdrop`;
  }

  attachPlaybackMetadata(playButton, item);
  
  // Setup smart TV button if it's a TV show
  await setupHeroTVButton(playButton, item);

  if (infoButton) {
    infoButton.dataset.movieId = item.id;
    infoButton.dataset.mediaType = item.media_type || 'tv';
  }
}

function applyPreviewCard(card, item, { position = 0 } = {}) {
  const title = card.querySelector('[data-bind="title"]');
  const overview = card.querySelector('[data-bind="overview"]');
  const badge = card.querySelector('[data-bind="badge"]');
  const backdrop = card.querySelector('[data-bind="backdrop"]');
  const meta = card.querySelector('[data-bind="meta"]');
  const progress = card.querySelector('[data-bind="progress"] span');
  const playButton = card.querySelector('[data-bind="play-button"]');

  const formattedTitle = item.title || 'Untitled Program';
  const formattedOverview = item.overview || FALLBACK_OVERVIEW;
  const posterUrl = buildImageUrl(item.backdrop_path || item.poster_path, 'w780') || FALLBACK_POSTER;

  if (title) title.textContent = formattedTitle;
  if (overview) overview.textContent = formattedOverview;
  if (badge) badge.textContent = position === 0 ? 'Trending Now' : `#${position + 1} Today`;
  if (backdrop) {
    backdrop.src = posterUrl;
    backdrop.alt = `${formattedTitle} artwork`;
  }
  if (meta) {
    meta.innerHTML = buildMetaSummary(item);
  }
  if (progress) {
    progress.style.width = `${Math.min(95, Math.max(35, Math.round((item.popularity || 10) * 2))) % 100}%`;
  }

  attachPlaybackMetadata(playButton, item);
}

function attachPlaybackMetadata(button, item) {
  if (!button || !item) return;
  button.dataset.movieId = item.id;
  button.dataset.movieTitle = item.title || item.name || 'Unknown Title';
  button.dataset.mediaType = item.media_type || (item.title ? 'movie' : 'tv');
  if (DEFAULT_STREAM_LINK) {
    button.dataset.sourceUrl = DEFAULT_STREAM_LINK;
  }
}

function buildMetaSummary(item) {
  const parts = [];
  if (item.release_date) {
    parts.push(new Date(item.release_date).getFullYear());
  }
  if (item.vote_average) {
    parts.push(`${(item.vote_average * 10).toFixed(0)}% Match`);
  }
  if (item.media_type === 'tv') {
    parts.push('Series');
  } else {
    parts.push('Film');
  }
  return parts.map((part) => `<span>${part}</span>`).join('<span>•</span>');
}

function initDemoHandlers() {
  const loadingDemo = document.getElementById('demo-loading');
  if (loadingDemo) {
    loadingDemo.addEventListener('click', () => {
      streamYouButtons.setButtonLoading(loadingDemo, true);
      setTimeout(() => streamYouButtons.setButtonLoading(loadingDemo, false), 3000);
    });
  }

  const searchDemo = document.getElementById('demo-search');
  if (searchDemo) {
    searchDemo.addEventListener('click', () => streamYouHeaders.toggleSearch(searchDemo));
  }

  const languageDemo = document.getElementById('demo-language');
  if (languageDemo) {
    languageDemo.addEventListener('click', () => streamYouHeaders.toggleLanguageDropdown(languageDemo));
  }

  const profileDemo = document.getElementById('demo-profile');
  if (profileDemo) {
    profileDemo.addEventListener('click', () => streamYouHeaders.toggleUserDropdown(profileDemo));
  }

  const notificationsDemo = document.getElementById('demo-notifications');
  if (notificationsDemo) {
    notificationsDemo.addEventListener('click', () => streamYouHeaders.toggleNotifications(notificationsDemo));
  }
}

function registerGlobalEventListeners() {
  document.addEventListener('syPlayMovie', handlePlayMovie);
  document.addEventListener('syShowMoreInfo', handleShowMoreInfo);
  document.addEventListener('syRatingChange', (event) => {
    const rating = event.detail?.rating || 'none';
    showToast(`Rating updated: ${rating}`, 'info');
  });
  document.addEventListener('syNavigationChange', (event) => {
    const item = event.detail?.item || 'Unknown';
    showToast(`Navigated to ${item}`, 'info');
  });
  document.addEventListener('syLanguageChange', (event) => {
    const language = event.detail?.languageText || 'language';
    showToast(`Language changed to ${language}`, 'info');
  });
  document.addEventListener('syUserAction', (event) => {
    const action = event.detail?.action || 'unknown';
    showToast(`User action: ${action}`, 'info');
  });
  document.addEventListener('sySearchQuery', handleSearchQuery);
  document.addEventListener('syPreviewFilterChange', (event) => {
    const filter = event.detail?.filter || 'trending';
    hydratePreviewCarousel(filter).catch((error) => {
      console.error('Failed to hydrate preview rail', error);
    });
  });
  document.addEventListener('sySourceSelected', handleSourceSelected);
  document.addEventListener('syPlayerPauseRequested', showPausedPlayer);
  document.addEventListener('syPlayerResumeRequested', () => {
    resumePlaybackSession().catch((error) => {
      console.error('Failed to resume playback session', error);
      showToast('Unable to resume playback right now.', 'error');
    });
  });
  document.addEventListener('syPlayerRestartRequested', () => {
    restartPlaybackSession().catch((error) => {
      console.error('Failed to restart playback session', error);
      showToast('Unable to restart playback.', 'error');
    });
  });
  document.addEventListener('syPlayerNextRequested', queueNextEpisode);
  
  // Navigation event listeners
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    
    const action = target.dataset.action;
    
    if (action === 'nav-home') {
      event.preventDefault();
      setRoute(ROUTES.ACCOUNT_HOME);
      // Always refresh matched content on navigation
  // console.log('[NAV] Loading fresh Home content...');
      Promise.allSettled([
        hydrateHeroCard(), 
        hydratePreviewCarousel('trending'), 
        primeFlowRails(),
        loadMatchedToYouRail('home'), // Always load fresh matched content
        updateContinueWatchingRail() // Refresh continue watching
      ]).catch(console.error);
    } else if (action === 'nav-tv-shows') {
      event.preventDefault();
      setRoute(ROUTES.TV_SHOWS);
  // console.log('[NAV] Loading fresh TV Shows content...');
      Promise.allSettled([
        hydrateTVShowsPage(),
        updateContinueWatchingRail() // Refresh continue watching for TV Shows page
      ]).catch(console.error);
    } else if (action === 'nav-movies') {
      event.preventDefault();
      setRoute(ROUTES.MOVIES);
  // console.log('[NAV] Loading fresh Movies content...');
      Promise.allSettled([
        hydrateMoviesPage(),
        updateContinueWatchingRail() // Refresh continue watching for Movies page
      ]).catch(console.error);
    } else if (action === 'nav-my-list') {
      event.preventDefault();
      setRoute(ROUTES.MY_LIST);
  // console.log('[NAV] Loading My List content...');
      hydrateMyListPage();
    } else if (target.classList.contains('sy-flow-icon-button') && target.getAttribute('aria-label') === 'Search') {
      event.preventDefault();
      setRoute(ROUTES.SEARCH);
  // console.log('[NAV] Loading Search page...');
      hydrateSearchPage();
    } else if (action === 'perform-search') {
      event.preventDefault();
      performSearch();
    } else if (action === 'toggle-filter') {
      event.preventDefault();
      toggleSearchFilter(target);
    } else if (action === 'add-to-list') {
      event.preventDefault();
      
      // Get media data from current selection or button dataset
      let mediaData = flowState.selection;
      
      if (!mediaData) {
        // Try to get data from button's dataset
        const movieId = target.dataset.movieId;
        const tvId = target.dataset.tvId;
        const mediaType = target.dataset.mediaType;
        
        if (movieId && mediaType === 'movie') {
          // For movie details, we should have the movie data
          mediaData = { id: parseInt(movieId), type: 'movie' };
        } else if (tvId && mediaType === 'tv') {
          // For TV details, we should have the TV data  
          mediaData = { id: parseInt(tvId), type: 'tv' };
        }
      }
      
      if (mediaData) {
        const type = target.dataset.mediaType || mediaData.type || mediaData.mediaType || (mediaData.title ? 'movie' : 'tv');
        addToMyList(mediaData, type);
      } else {
        console.warn('[MY LIST] No media data available for add-to-list action');
        showToast('Unable to add to My List - no media selected', 'error');
      }
    }
  });
}

// Handle streaming session end and save watch progress
function handleStreamingExit(mediaData = null, progressData = null) {
  // console.log('[STREAMING] Handling exit:', mediaData, progressData);
  
  if (!flowState.profile || !flowState.profile.id) {
  // console.log('[STREAMING] No active profile for watch history');
    return;
  }
  
  // Use current watch session if no parameters provided
  const currentSession = flowState.currentWatchSession;
  if (!mediaData && currentSession) {
    // Extract data from current watch session
    const watchData = {
      tmdbId: currentSession.tmdbId,
      mediaType: currentSession.mediaType,
      title: currentSession.title,
      posterPath: currentSession.posterPath || buildImageUrl(flowState.playback?.details?.poster_path, 'w500'),
      timestamp: currentSession.timestamp,
      duration: currentSession.duration,
      sourceUrl: currentSession.sourceUrl,
      profileId: flowState.profile.id,
    };
    
    // Add TV show specific data if applicable
    if (currentSession.mediaType === 'tv') {
      watchData.seasonNumber = currentSession.seasonNumber;
      watchData.episodeNumber = currentSession.episodeNumber;
      watchData.episodeName = currentSession.episodeName;
      // Preserve season-specific artwork
      if (currentSession.seasonPosterPath) {
        watchData.seasonPosterPath = currentSession.seasonPosterPath;
      }
    }
    
  // console.log('[STREAMING] Using current session data:', watchData);
    addToWatchHistory(flowState.profile.id, watchData);
    
    // Clear current session
    flowState.currentWatchSession = null;
    return;
  }
  
  if (!mediaData || !progressData) {
  // console.log('[STREAMING] No media data available for watch history');
    return;
  }
  
  const { tmdbId, mediaType, title, posterPath, seasonNumber, episodeNumber, episodeName } = mediaData;
  const { timestamp, duration, source, sourceUrl } = progressData;
  
  // Create watch history entry
  const watchData = {
    tmdbId,
    mediaType,
    title,
    posterPath,
    timestamp,
    duration,
    source,
    sourceUrl,
    profileId: flowState.profile.id,
  };
  
  // Add TV show specific data if applicable
  if (mediaType === 'tv') {
    watchData.seasonNumber = seasonNumber;
    watchData.episodeNumber = episodeNumber;
    watchData.episodeName = episodeName;
  }
  
  // console.log('[STREAMING] Using provided data:', watchData);
  addToWatchHistory(flowState.profile.id, watchData);
}

// Handle resume playback from continue watching
function handleResumePlayback(watchProgressData) {
  // console.log('[RESUME] Starting playback from:', watchProgressData);
  
  const { 
    tmdbId, 
    mediaType, 
    title, 
    timestamp, 
    source, 
    sourceUrl, 
    seasonNumber, 
    episodeNumber 
  } = watchProgressData;
  
  // Store resume timestamp globally so it can be used after source fetching
  window.flowState.resumeTimestamp = timestamp;
  
  // Create a simulated play button with the correct data
  const mockButton = document.createElement('button');
  mockButton.dataset.tmdbId = tmdbId;
  mockButton.dataset.mediaType = mediaType;
  mockButton.dataset.fallbackTitle = title;
  
  if (mediaType === 'tv' && seasonNumber && episodeNumber) {
    mockButton.dataset.season = seasonNumber;
    mockButton.dataset.episode = episodeNumber;
    mockButton.dataset.episodeName = watchProgressData.episodeName || `Episode ${episodeNumber}`;
  }
  
  // console.log(`[RESUME] Fetching fresh sources for ${title} to resume at ${formatTime(timestamp)}`);
  showToast(`Finding sources for ${title}...`, 'info');
  
  // Create a custom event to trigger handlePlayMovie
  const playEvent = new CustomEvent('play-content', {
    detail: {
      button: mockButton,
      tmdbId: tmdbId,
      mediaType: mediaType,
      resumeFrom: timestamp
    }
  });
  
  // Call handlePlayMovie directly with the mock event
  handlePlayMovie(playEvent);
}

function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  } else {
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }
}

async function handlePlayMovie(event) {
  // console.log('[StreamYou] ========== handlePlayMovie CALLED ==========');
  // console.log('[StreamYou] Event:', event);
  // console.log('[StreamYou] Event type:', event.type);
  // console.log('[StreamYou] Event detail:', event.detail);
  
  const detail = event.detail || {};
  // console.log('[StreamYou] Detail object:', detail);
  
  const button = detail.button || event.currentTarget;
  // console.log('[StreamYou] Button element:', button);
  // console.log('[StreamYou] Button dataset:', button?.dataset);
  
  if (!button) {
    console.error('[StreamYou] ERROR: No button found in handlePlayMovie!');
    return;
  }

  const mediaType = detail.mediaType || button.dataset.mediaType || 'movie';
  const fallbackTitle = detail.movieTitle || button.dataset.movieTitle || 'Selected Title';
  const requestedSourceUrl = detail.sourceUrl || button.dataset.sourceUrl || DEFAULT_STREAM_LINK;
  const movieId = detail.movieId || button.dataset.tmdbId;
  
  // Convert season and episode to integers (they come as strings from dataset)
  const season = parseInt(detail.season || button.dataset.season) || undefined;
  const episode = parseInt(detail.episode || button.dataset.episode) || undefined;
  const episodeName = detail.episodeName || button.dataset.episodeName || '';
  
  // Check for resume timestamp from TV show button
  const resumeTimestamp = parseFloat(detail.resumeTimestamp || button.dataset.resumeTimestamp) || null;

  // console.log('[StreamYou] Extracted values:');
  // console.log('  - mediaType:', mediaType);
  // console.log('  - fallbackTitle:', fallbackTitle);
  // console.log('  - movieId:', movieId);
  // console.log('  - season:', season, '(type:', typeof season, ')');
  // console.log('  - episode:', episode, '(type:', typeof episode, ')');
  // console.log('  - episodeName:', episodeName);
  // console.log('  - requestedSourceUrl:', requestedSourceUrl);
  // console.log('  - resumeTimestamp:', resumeTimestamp);
  
  // Set resume timestamp in flowState if provided
  if (resumeTimestamp && resumeTimestamp > 0) {
    window.flowState.resumeTimestamp = resumeTimestamp;
  // console.log(`[StreamYou] Will resume from ${formatTime(resumeTimestamp)}`);
  }

  let tmdbDetails = null;
  let playback = null;
  let playbackErrored = false;

  try {
    streamYouButtons.setButtonLoading(button, true);
  // console.log('[StreamYou] Button loading state set');

    // Fetch TMDB details with external IDs to get IMDb ID
    if (movieId) {
  // console.log('[StreamYou] Fetching TMDB details for:', mediaType, movieId);
      try {
        tmdbDetails = await tmdbClient.getDetails(mediaType, movieId, { 
          appendToResponse: 'external_ids,videos,images' 
        });
  // console.log('[StreamYou] TMDB details received:', tmdbDetails);
  // console.log('[StreamYou] External IDs:', tmdbDetails?.external_ids);
      } catch (error) {
        console.error('[StreamYou] ERROR fetching TMDB details:', error);
        handleIntegrationError(error, {
          fallbackMessage: 'Unable to fetch TMDB details for this title right now.',
        });
      }
    } else {
      console.warn('[StreamYou] WARNING: No movieId provided, skipping TMDB fetch');
    }

    const imdbId = tmdbDetails?.external_ids?.imdb_id || tmdbDetails?.imdb_id;
    const title = tmdbDetails?.title || tmdbDetails?.name || fallbackTitle;
    const year = tmdbDetails?.release_date?.split('-')[0] || tmdbDetails?.first_air_date?.split('-')[0];
    
  // console.log('[StreamYou] Content info:', { tmdbId: movieId, imdbId, title, year, mediaType });
    
    // TMDB scraping is PRIMARY (works for all content including new releases)
    // IMDb/Torrentio is FALLBACK (only if TMDB scraping fails)
  // console.log('[StreamYou] Source fetch strategy: TMDB scraping PRIMARY, IMDb/Torrentio FALLBACK');
    
    try {
      const options = {};
      
      // For TV shows, include season and episode
      if (mediaType === 'tv' && season && episode) {
        options.season = parseInt(season, 10);
        options.episode = parseInt(episode, 10);
  // console.log('[StreamYou] TV show detected, options:', options);
      }
      
      let sources = [];
      
      // PRIMARY: TMDB-based scraping (Kodi-style - works for ALL content)
  // console.log('[StreamYou] PRIMARY: Attempting TMDB scraper (Kodi-style)');
  // console.log('[StreamYou] Scraping for:', { tmdbId: movieId, title, year, mediaType, ...options });
      
      try {
        const { scrapeTorrentsWithTMDB } = await import('./utils/torrent-scraper.js');
        sources = await scrapeTorrentsWithTMDB(movieId, mediaType, {
          title,
          year,
          ...options,
        });
        
  // console.log('[StreamYou] TMDB scraper returned:', sources?.length, 'sources');
      } catch (tmdbError) {
        console.warn('[StreamYou] TMDB scraper failed:', tmdbError);
        sources = [];
      }
      
      // FALLBACK: Use IMDb + Torrentio if TMDB scraping returns no results
      if (sources.length === 0 && imdbId) {
  // console.log('[StreamYou] FALLBACK: TMDB scraping returned no results, trying IMDb/Torrentio');
  // console.log('[StreamYou] Using IMDb ID:', imdbId);
        
        try {
          const type = mediaType === 'tv' ? 'series' : 'movie';
  // console.log('[StreamYou] Calling fetchAllDebridSources with:', { imdbId, type, options });
          sources = await fetchAllDebridSources(imdbId, type, options);
  // console.log('[StreamYou] IMDb/Torrentio returned:', sources?.length, 'sources');
        } catch (imdbError) {
          console.warn('[StreamYou] IMDb/Torrentio fallback failed:', imdbError);
          sources = [];
        }
      } else if (sources.length === 0 && !imdbId) {
        console.warn('[StreamYou] No sources found and no IMDb ID available for fallback');
      }
      
  // console.log('[StreamYou] Final sources count:', sources?.length);
  // console.log('[StreamYou] AllDebrid sources:', sources);
      
      // Sources are already in the correct stream format, use them directly
      playback = { 
        streams: sources,
        ready: true 
      };
    } catch (error) {
      playbackErrored = true;
      console.error('[StreamYou] AllDebrid source fetch failed:', error);
    }
  } catch (error) {
    handleIntegrationError(error, {
      fallbackMessage: 'Playback failed. Check your network logs for details.',
    });
  } finally {
    streamYouButtons.setButtonLoading(button, false);
  }

  const finalTitle = tmdbDetails?.title || tmdbDetails?.name || fallbackTitle || 'Unknown Title';
  // console.log('[StreamYou] Final title:', finalTitle);
  // console.log('[StreamYou] Playback object:', playback);
  
  // If we have AllDebrid sources, use them directly (they're already normalized)
  const allDebridStreams = playback?.streams || [];
  // console.log('[StreamYou] AllDebrid streams count:', allDebridStreams.length);
  // console.log('[StreamYou] AllDebrid streams:', allDebridStreams);
  
  const normalizedStreams = allDebridStreams.length > 0 
    ? allDebridStreams 
    : normalizePlaybackStreams(playback, {
        sourceUrl: requestedSourceUrl,
        title: finalTitle,
      });

  const fallbackStreams = normalizedStreams.length
    ? normalizedStreams
    : buildFallbackStreams({
        sourceUrl: playback?.streamUrl || requestedSourceUrl,
        mediaType,
      });

  // console.log('[StreamYou] Normalized streams length:', normalizedStreams.length);
  // console.log('[StreamYou] Fallback streams length:', fallbackStreams.length);
  // console.log('[StreamYou] Fallback streams:', fallbackStreams);
  // console.log('[StreamYou] playbackErrored:', playbackErrored);
  
  if (!fallbackStreams.length) {
    // Check if content is very new (released within last 7 days)
    const releaseDate = tmdbDetails?.first_air_date || tmdbDetails?.release_date;
    const isNewContent = releaseDate && (new Date() - new Date(releaseDate)) < 7 * 24 * 60 * 60 * 1000;
    
    let message;
    if (isNewContent) {
      message = 'This content is brand new! Torrents may not be available yet. Try again in 24-48 hours.';
    } else if (playbackErrored) {
      message = 'No playable sources unlocked yet. Try again shortly.';
    } else {
      message = 'No torrents found. Try adding IMDb ID to TMDB or use a direct source URL.';
    }
    
    console.error('[StreamYou] ERROR: No fallback streams available!');
    console.error('[StreamYou] Showing warning toast:', message);
    console.error('[StreamYou] Content release date:', releaseDate, '| Is new:', isNewContent);
  // console.log('[StreamYou] ========== handlePlayMovie FAILED - NO STREAMS ==========');
    showToast(message, 'warning');
    return;
  }
  
  // console.log('[StreamYou] Streams validated successfully, proceeding to show source modal');
  // console.log('[StreamYou] ========== handlePlayMovie SUCCESS ==========');

  const subtitle = buildSourceSubtitle({ 
    mediaType, 
    details: tmdbDetails, 
    streams: fallbackStreams,
    season,
    episode
  });

  const opened = openSourceModal({
    title: `Play ${finalTitle}`,
    subtitle,
    streams: fallbackStreams,
    context: {
      mediaType,
      title: finalTitle,
      details: tmdbDetails,
      playback,
      playbackErrored,
      sourceUrl: playback?.streamUrl || requestedSourceUrl || DEFAULT_STREAM_LINK || '',
      season,
      episode,
      episodeTitle: episodeName || tmdbDetails?.name || null,
    },
  });

  if (opened) {
    showToast(`Choose a source for “${finalTitle}”.`, 'info');
  } else {
    showToast('Unable to open source picker.', 'error');
  }
}

function handleSourceSelected(event) {
  const stream = event.detail?.stream;
  const context = event.detail?.context || {};
  if (!stream) return;
  beginPlaybackSession({ stream, context }).catch((error) => {
    console.error('Failed to start playback', error);
    showToast('Unable to start playback. Try another source.', 'error');
  });
}

async function resolveAllDebridLink(sourceUrl) {
  if (!sourceUrl) {
    return null;
  }

  if (!allDebridClient.isConfigured()) {
    throw new IntegrationError('AllDebrid API key missing', {
      code: ERROR_CODES.CONFIG_REQUIRED,
    });
  }

  return allDebridClient.unlock(sourceUrl);
}

async function handleShowMoreInfo(event) {
  const detail = event.detail || {};
  const movieId = detail.movieId;
  const mediaType = detail.button?.dataset.mediaType || 'movie';

  if (!movieId) {
    showToast('No TMDB id found for this title yet.', 'warning');
    return;
  }

  try {
  const info = await tmdbClient.getDetails(mediaType, movieId, { appendToResponse: 'credits,content_ratings,release_dates,keywords' });
    const title = info.title || info.name || 'Unknown Title';
    const tagline = info.tagline || 'Discover more on StreamYou.';
    await showDetailsPage(mediaType, info);
    showToast(`“${title}” · ${tagline}`, 'info');
  } catch (error) {
    handleIntegrationError(error, {
      onConfig: () => showToast('Configure TMDB credentials to load detailed info.', 'warning'),
    });
  }
}

async function handleSearchQuery(event) {
  const { query, resultsContainer } = event.detail || {};
  if (!resultsContainer) return;

  if (!query || query.trim().length < 2) {
    resultsContainer.innerHTML = '';
    return;
  }

  resultsContainer.innerHTML = `<div class="sy-search-result">Searching “${sanitize(query)}”...</div>`;

  try {
    const results = await tmdbClient.searchMulti(query.trim());
    if (!results.length) {
      resultsContainer.innerHTML = '<div class="sy-search-result">No results found.</div>';
      return;
    }

    resultsContainer.innerHTML = results
      .slice(0, 6)
      .map((item) => renderSearchResult(item))
      .join('');
  } catch (error) {
    handleIntegrationError(error, {
      onConfig: () => {
        resultsContainer.innerHTML = '<div class="sy-search-result sy-search-result--error">Add TMDB credentials to enable instant search.</div>';
      },
      fallbackMessage: 'Unable to retrieve search results right now.',
    });
  }
}

function renderSearchResult(item) {
  const title = sanitize(item.title);
  const mediaLabel = item.media_type === 'tv' ? 'TV Series' : 'Film';
  const image = buildImageUrl(item.poster_path || item.backdrop_path, 'w154') || FALLBACK_POSTER;

  return `
    <div class="sy-search-result">
      <img src="${image}" alt="${title} poster" />
      <div>
        <strong>${title}</strong>
        <p>${mediaLabel}</p>
      </div>
    </div>
  `;
}

function handleIntegrationError(error, { onConfig, fallbackMessage } = {}) {
  if (error instanceof IntegrationError) {
    if (error.code === ERROR_CODES.CONFIG_REQUIRED) {
      if (onConfig) {
        onConfig(error);
      }
      return;
    }
  }

  console.error('StreamYou integration error', error);
  if (fallbackMessage) {
    showToast(fallbackMessage, 'error');
  }
}

function sanitize(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ===== SEARCH FUNCTIONALITY =====

let searchState = {
  activeFilters: [],
  lastQuery: '',
  currentResults: []
};

function hydrateSearchPage() {
  // console.log('[SEARCH] Hydrating search page...');
  
  // Clear any existing search results
  clearSearchResults();
  
  // Set up keyboard input system
  setupSearchKeyboard();
  
  // Reset filters
  resetSearchFilters();
  
  // Show welcome message
  showSearchWelcome();
  
  // Update query display
  updateSearchQueryDisplay();
}

function setupSearchKeyboard() {
  const searchInput = document.querySelector('[data-search-input]');
  const queryDisplay = document.querySelector('[data-search-query-display]');
  
  // Initialize search state
  searchState.lastQuery = searchState.lastQuery || '';
  if (searchInput) {
    searchInput.value = searchState.lastQuery;
  }
  if (queryDisplay) {
    queryDisplay.textContent = searchState.lastQuery;
  }
  
  // Keyboard toggle buttons (123 / space)
  const keyboardToggles = document.querySelectorAll('[data-keyboard-toggle]');
  keyboardToggles.forEach(toggle => {
    toggle.addEventListener('click', () => {
      const target = toggle.dataset.keyboardToggle;
      const lettersKeyboard = document.querySelector('[data-keyboard-letters]');
      const numbersKeyboard = document.querySelector('[data-keyboard-numbers]');
      
      if (target === 'numbers') {
        lettersKeyboard.hidden = true;
        numbersKeyboard.hidden = false;
        keyboardToggles.forEach(t => t.classList.remove('active'));
        toggle.classList.add('active');
      } else {
        lettersKeyboard.hidden = false;
        numbersKeyboard.hidden = true;
        keyboardToggles.forEach(t => t.classList.remove('active'));
        toggle.classList.add('active');
      }
    });
  });
  
  // Key buttons
  const keyButtons = document.querySelectorAll('[data-key]');
  keyButtons.forEach(button => {
    button.addEventListener('click', () => {
      const key = button.dataset.key;
      handleKeyboardInput(key);
    });
  });
  
  // Clear button
  const clearButton = document.querySelector('[data-key-clear]');
  if (clearButton) {
    clearButton.addEventListener('click', () => {
      searchState.lastQuery = '';
      if (searchInput) searchInput.value = '';
      if (queryDisplay) queryDisplay.textContent = '';
      clearSearchResults();
      showSearchWelcome();
    });
  }
  
  // Backspace button
  const backspaceButton = document.querySelector('[data-key-backspace]');
  if (backspaceButton) {
    backspaceButton.addEventListener('click', () => {
      handleBackspace();
    });
  }
  
  // Physical keyboard support
  document.addEventListener('keydown', handlePhysicalKeyboard);
  
  // Recommendation buttons
  const recButtons = document.querySelectorAll('[data-search-suggestion]');
  recButtons.forEach(button => {
    button.addEventListener('click', () => {
      const suggestion = button.dataset.searchSuggestion;
      searchState.lastQuery = suggestion;
      if (searchInput) searchInput.value = suggestion;
      updateSearchQueryDisplay();
      performSearch();
    });
  });
}

function handleBackspace() {
  const searchInput = document.querySelector('[data-search-input]');
  const queryDisplay = document.querySelector('[data-search-query-display]');
  
  // Remove last character
  searchState.lastQuery = searchState.lastQuery.slice(0, -1);
  
  if (searchInput) {
    searchInput.value = searchState.lastQuery;
  }
  
  updateSearchQueryDisplay();
  
  if (searchState.lastQuery) {
    performSearchDebounced();
  } else {
    clearSearchResults();
    showSearchWelcome();
  }
}

function handleKeyboardInput(key) {
  const searchInput = document.querySelector('[data-search-input]');
  const queryDisplay = document.querySelector('[data-search-query-display]');
  
  // Add character to query
  searchState.lastQuery = (searchState.lastQuery || '') + key;
  
  if (searchInput) {
    searchInput.value = searchState.lastQuery;
  }
  
  updateSearchQueryDisplay();
  
  // Auto-search after typing
  performSearchDebounced();
}

function handlePhysicalKeyboard(event) {
  // Only handle keyboard when on search page
  const searchPage = document.querySelector('[data-route="search_page"]');
  if (!searchPage || searchPage.hidden) return;
  
  const searchInput = document.querySelector('[data-search-input]');
  const queryDisplay = document.querySelector('[data-search-query-display]');
  
  // Handle letter/number keys
  if (event.key.length === 1 && /[a-z0-9 ]/i.test(event.key)) {
    event.preventDefault();
    searchState.lastQuery = (searchState.lastQuery || '') + event.key.toLowerCase();
    if (searchInput) searchInput.value = searchState.lastQuery;
    updateSearchQueryDisplay();
    performSearchDebounced();
  }
  // Handle backspace
  else if (event.key === 'Backspace') {
    event.preventDefault();
    searchState.lastQuery = searchState.lastQuery.slice(0, -1);
    if (searchInput) searchInput.value = searchState.lastQuery;
    updateSearchQueryDisplay();
    if (searchState.lastQuery) {
      performSearchDebounced();
    } else {
      clearSearchResults();
      showSearchWelcome();
    }
  }
  // Handle enter
  else if (event.key === 'Enter') {
    event.preventDefault();
    if (searchState.lastQuery) {
      performSearch();
    }
  }
}

function updateSearchQueryDisplay() {
  const queryDisplay = document.querySelector('[data-search-query-display]');
  if (queryDisplay) {
    queryDisplay.textContent = searchState.lastQuery || '';
  }
}

// Debounced search
let searchDebounceTimer;
function performSearchDebounced() {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    if (searchState.lastQuery && searchState.lastQuery.length >= 2) {
      performSearch();
    }
  }, 800);
}

function performSearch() {
  const searchInput = document.querySelector('[data-search-input]');
  if (!searchInput) return;
  
  const query = searchInput.value.trim();
  if (!query) {
    showToast('Please enter a search term', 'warning');
    return;
  }
  
  // console.log('[SEARCH] Performing search for:', query);
  // console.log('[SEARCH] Active filters:', searchState.activeFilters);
  
  searchState.lastQuery = query;
  
  // Show loading state
  showSearchLoading();
  
  // Determine which searches to perform based on active filters
  const promises = [];
  
  if (searchState.activeFilters.length === 0) {
    // No filters - search all categories
    promises.push(
      searchMovies(query),
      searchTVShows(query),
      searchPeople(query)
    );
  } else {
    // Only search active filter categories
    if (searchState.activeFilters.includes('movie')) {
      promises.push(searchMovies(query));
    }
    if (searchState.activeFilters.includes('tv')) {
      promises.push(searchTVShows(query));
    }
    if (searchState.activeFilters.includes('person')) {
      promises.push(searchPeople(query));
    }
  }
  
  Promise.allSettled(promises)
    .then(results => {
      let allResults = [];
      
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          allResults = allResults.concat(result.value || []);
        } else {
          console.warn('[SEARCH] Search failed:', result.reason);
        }
      });
      
  // console.log('[SEARCH] Combined results:', allResults);
      searchState.currentResults = allResults;
      displaySearchResults(allResults, query);
    })
    .catch(error => {
      console.error('[SEARCH] Search error:', error);
      showSearchError();
      handleIntegrationError(error, {
        onConfig: () => showToast('Configure TMDB credentials to search content.', 'warning'),
        fallbackMessage: 'Unable to search right now. Try again shortly.',
      });
    });
}

async function searchMovies(query) {
  try {
    const results = await tmdbClient.searchMulti(query);
    return results.filter(item => item.media_type === 'movie');
  } catch (error) {
    console.error('[SEARCH] Movie search failed:', error);
    return [];
  }
}

async function searchTVShows(query) {
  try {
    const results = await tmdbClient.searchMulti(query);
    return results.filter(item => item.media_type === 'tv');
  } catch (error) {
    console.error('[SEARCH] TV search failed:', error);
    return [];
  }
}

async function searchPeople(query) {
  try {
    const results = await tmdbClient.searchMulti(query);
    return results.filter(item => item.media_type === 'person');
  } catch (error) {
    console.error('[SEARCH] Person search failed:', error);
    return [];
  }
}

function toggleSearchFilter(filterButton) {
  const filter = filterButton.dataset.filter;
  // console.log('[SEARCH] Toggling filter:', filter);
  
  if (searchState.activeFilters.includes(filter)) {
    // Remove filter
    searchState.activeFilters = searchState.activeFilters.filter(f => f !== filter);
    filterButton.classList.remove('active');
  } else {
    // Add filter
    searchState.activeFilters.push(filter);
    filterButton.classList.add('active');
  }
  
  // console.log('[SEARCH] Updated filters:', searchState.activeFilters);
  
  // If there's a current search, re-run it with new filters
  if (searchState.lastQuery) {
    performSearch();
  }
}

function resetSearchFilters() {
  searchState.activeFilters = [];
  const filterButtons = document.querySelectorAll('.sy-search-filter');
  filterButtons.forEach(button => {
    button.classList.remove('active');
  });
}

function displaySearchResults(results, query) {
  const resultsContainer = document.querySelector('[data-search-results]');
  const welcomeElement = document.querySelector('[data-search-welcome]');
  const contentElement = document.querySelector('[data-search-content]');
  const noResultsElement = document.querySelector('[data-search-no-results]');
  const gridElement = document.querySelector('[data-search-grid]');
  
  if (!resultsContainer) return;
  
  // Hide all states first
  if (welcomeElement) welcomeElement.hidden = true;
  if (contentElement) contentElement.hidden = true;
  if (noResultsElement) noResultsElement.hidden = true;
  
  if (results.length === 0) {
    // Show no results
    if (noResultsElement) noResultsElement.hidden = false;
    return;
  }
  
  // Show results
  if (contentElement) contentElement.hidden = false;
  
  // Populate grid
  if (gridElement) {
    gridElement.innerHTML = '';
    
    results.forEach(item => {
      const card = createSearchResultCard(item);
      gridElement.appendChild(card);
    });
  }
}

function createSearchResultCard(item) {
  const card = document.createElement('div');
  card.className = `sy-search-result-card ${item.media_type === 'person' ? 'sy-search-result-card--person' : ''}`;
  card.dataset.tmdbId = item.id;
  card.dataset.mediaType = item.media_type;
  
  const poster = item.media_type === 'person' 
    ? buildImageUrl(item.profile_path, 'w300') || FALLBACK_POSTER
    : buildImageUrl(item.poster_path || item.backdrop_path, 'w300') || FALLBACK_POSTER;
  
  const title = item.title || item.name || 'Unknown Title';
  const year = item.release_date 
    ? new Date(item.release_date).getFullYear()
    : item.first_air_date 
      ? new Date(item.first_air_date).getFullYear()
      : item.media_type === 'person' && item.known_for_department 
        ? item.known_for_department
        : 'N/A';
  
  const typeLabel = item.media_type === 'movie' 
    ? 'Movie' 
    : item.media_type === 'tv' 
      ? 'TV Show' 
      : 'Actor';
  
  const rating = item.vote_average 
    ? `★ ${item.vote_average.toFixed(1)}`
    : '';
  
  const overview = item.overview || 
    (item.media_type === 'person' && item.known_for && item.known_for.length > 0 
      ? `Known for: ${item.known_for.slice(0, 3).map(work => work.title || work.name).join(', ')}`
      : '');
  
  card.innerHTML = `
    <div class="sy-search-result-card__poster">
      <img src="${poster}" alt="${title} poster" loading="lazy">
    </div>
    <div class="sy-search-result-card__content">
      <h4 class="sy-search-result-card__title">${title}</h4>
      <div class="sy-search-result-card__meta">
        <span class="sy-search-result-card__year">${year}</span>
        <span class="sy-search-result-card__type">${typeLabel}</span>
        ${rating ? `<span class="sy-search-result-card__rating">${rating}</span>` : ''}
      </div>
      ${overview ? `<p class="sy-search-result-card__overview">${overview}</p>` : ''}
    </div>
  `;
  
  // Add click handler for movies and TV shows
  if (item.media_type !== 'person') {
    card.addEventListener('click', () => {
      handleSearchResultClick(item);
    });
  }
  
  return card;
}

async function handleSearchResultClick(item) {
  try {
  // console.log('[SEARCH] Result clicked:', item);
    const details = await tmdbClient.getDetails(item.media_type, item.id, { appendToResponse: 'credits,content_ratings,release_dates,keywords' });
    await showDetailsPage(item.media_type, details);
  } catch (error) {
    handleIntegrationError(error, {
      onConfig: () => showToast('Configure TMDB credentials to view details.', 'warning'),
      fallbackMessage: 'Unable to load details right now. Try again shortly.',
    });
  }
}

function showSearchWelcome() {
  const welcomeElement = document.querySelector('[data-search-welcome]');
  const contentElement = document.querySelector('[data-search-content]');
  const noResultsElement = document.querySelector('[data-search-no-results]');
  
  if (welcomeElement) welcomeElement.hidden = false;
  if (contentElement) contentElement.hidden = true;
  if (noResultsElement) noResultsElement.hidden = true;
}

function showSearchLoading() {
  const contentElement = document.querySelector('[data-search-content]');
  const gridElement = document.querySelector('[data-search-grid]');
  const welcomeElement = document.querySelector('[data-search-welcome]');
  const noResultsElement = document.querySelector('[data-search-no-results]');
  
  if (contentElement) {
    contentElement.hidden = false;
  }
  if (welcomeElement) {
    welcomeElement.hidden = true;
  }
  if (noResultsElement) {
    noResultsElement.hidden = true;
  }
  
  if (gridElement) {
    gridElement.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: rgba(255, 255, 255, 0.6);">Searching...</div>';
  }
}

function showSearchError() {
  const gridElement = document.querySelector('[data-search-grid]');
  if (gridElement) {
    gridElement.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--error-red);">Search failed. Please try again.</div>';
  }
}

function clearSearchResults() {
  searchState.currentResults = [];
  const gridElement = document.querySelector('[data-search-grid]');
  if (gridElement) {
    gridElement.innerHTML = '';
  }
}

// ===========================
// System Control Handlers
// ===========================

const systemAPI = new SystemAPI();

async function handleLaunchRetroPie() {
  try {
    const isPi = await systemAPI.checkPlatform();
    if (!isPi) {
      showToast('RetroPie launch is only available on Raspberry Pi', 'warning');
      return;
    }
    
    const confirmed = confirm('Launch RetroPie? StreamYou will close and you can return from the RetroPie menu.');
    if (confirmed) {
      showToast('Launching RetroPie...', 'success');
      await systemAPI.launchRetroPie();
    }
  } catch (error) {
    console.error('[SYSTEM] Failed to launch RetroPie:', error);
    showToast('Failed to launch RetroPie', 'error');
  }
}

async function handleLaunchDesktop() {
  try {
    const isPi = await systemAPI.checkPlatform();
    if (!isPi) {
      showToast('Desktop launch is only available on Raspberry Pi', 'warning');
      return;
    }
    
    const confirmed = confirm('Launch Raspbian Desktop? StreamYou will close and you can return from the desktop launcher.');
    if (confirmed) {
      showToast('Launching Desktop...', 'success');
      await systemAPI.launchDesktop();
    }
  } catch (error) {
    console.error('[SYSTEM] Failed to launch desktop:', error);
    showToast('Failed to launch desktop', 'error');
  }
}

async function handleRestartSystem() {
  try {
    const isPi = await systemAPI.checkPlatform();
    if (!isPi) {
      showToast('System restart is only available on Raspberry Pi', 'warning');
      return;
    }
    
    await systemAPI.restart();
  } catch (error) {
    console.error('[SYSTEM] Failed to restart:', error);
    showToast('Failed to restart system', 'error');
  }
}

async function handleShutdownSystem() {
  try {
    const isPi = await systemAPI.checkPlatform();
    if (!isPi) {
      showToast('System shutdown is only available on Raspberry Pi', 'warning');
      return;
    }
    
    await systemAPI.shutdown();
  } catch (error) {
    console.error('[SYSTEM] Failed to shutdown:', error);
    showToast('Failed to shutdown system', 'error');
  }
}

