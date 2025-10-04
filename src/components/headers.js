/**
 * StreamYou Header Component System
 * JavaScript for Netflix-Style Navigation Headers
 */

export class StreamYouHeaders {
  constructor() {
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.initializeComponents();
  }

  /**
   * Setup event listeners for header interactions
   */
  setupEventListeners() {
    document.addEventListener('DOMContentLoaded', () => {
      this.setupNavigationMenu();
      this.setupSearch();
      this.setupNotifications();
      this.setupUserDropdown();
      this.setupLanguageSelector();
      this.setupResponsiveNavigation();
    });

    // Handle window resize for responsive behavior
    window.addEventListener('resize', () => {
      this.handleResize();
    });
  }

  /**
   * Initialize header components
   */
  initializeComponents() {
    this.setupActiveNavigation();
    this.setupHeaderVariants();
  }

  /**
   * Setup navigation menu interactions
   */
  setupNavigationMenu() {
    const navItems = document.querySelectorAll('.sy-header__nav-item');
    
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        // Remove active class from all items
        navItems.forEach(navItem => {
          navItem.classList.remove('sy-header__nav-item--active');
        });
        
        // Add active class to clicked item
        item.classList.add('sy-header__nav-item--active');
        
        // Emit navigation event
        const navigationEvent = new CustomEvent('syNavigationChange', {
          detail: {
            item: item.textContent,
            element: item
          }
        });
        document.dispatchEvent(navigationEvent);
      });
      
      // Keyboard navigation support
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          item.click();
        }
      });
    });
  }

  /**
   * Setup search functionality
   */
  setupSearch() {
    const searchBtns = document.querySelectorAll('.sy-header__search-btn');
    
    searchBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleSearch(btn);
      });
    });
  }

  /**
   * Toggle search overlay/modal
   */
  toggleSearch(button) {
    // Check if search is already open
    const existingSearch = document.querySelector('.sy-search-overlay');
    
    if (existingSearch) {
      this.closeSearch();
      return;
    }
    
    // Create search overlay
    const searchOverlay = this.createSearchOverlay();
    document.body.appendChild(searchOverlay);
    
    // Focus on search input
    const searchInput = searchOverlay.querySelector('.sy-search-input');
    if (searchInput) {
      setTimeout(() => searchInput.focus(), 100);
    }
    
    // Emit search open event
    const searchEvent = new CustomEvent('sySearchOpen', {
      detail: { button, overlay: searchOverlay }
    });
    document.dispatchEvent(searchEvent);
  }

  /**
   * Create search overlay element
   */
  createSearchOverlay() {
    const overlay = document.createElement('div');
    overlay.className = 'sy-search-overlay';
    overlay.innerHTML = `
      <div class="sy-search-container">
        <div class="sy-search-header">
          <input type="text" class="sy-search-input" placeholder="Search movies, TV shows...">
          <button class="sy-search-close" aria-label="Close search">
            <span class="sy-btn__icon">×</span>
          </button>
        </div>
        <div class="sy-search-results" id="sy-search-results">
          <!-- Search results will be populated here -->
        </div>
      </div>
    `;
    
    // Add event listeners to the overlay
    const closeBtn = overlay.querySelector('.sy-search-close');
    const searchInput = overlay.querySelector('.sy-search-input');
    
    closeBtn.addEventListener('click', () => this.closeSearch());
    
    // Close on escape key
    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeSearch();
      }
    });
    
    // Close on overlay click (not container click)
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        this.closeSearch();
      }
    });
    
    // Handle search input
    searchInput.addEventListener('input', (e) => {
      this.handleSearchInput(e.target.value);
    });
    
    return overlay;
  }

  /**
   * Handle search input changes
   */
  handleSearchInput(query) {
    const resultsContainer = document.getElementById('sy-search-results');
    
    if (query.length < 2) {
      resultsContainer.innerHTML = '';
      return;
    }
    
    // Emit search query event
    const searchQueryEvent = new CustomEvent('sySearchQuery', {
      detail: { query, resultsContainer }
    });
    document.dispatchEvent(searchQueryEvent);
  }

  /**
   * Close search overlay
   */
  closeSearch() {
    const searchOverlay = document.querySelector('.sy-search-overlay');
    if (searchOverlay) {
      searchOverlay.remove();
      
      // Emit search close event
      const searchCloseEvent = new CustomEvent('sySearchClose');
      document.dispatchEvent(searchCloseEvent);
    }
  }

  /**
   * Setup notifications functionality
   */
  setupNotifications() {
    const notificationBtns = document.querySelectorAll('.sy-header__notification-btn');
    
    notificationBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleNotifications(btn);
      });
    });
  }

  /**
   * Toggle notifications dropdown
   */
  toggleNotifications(button) {
    const existingDropdown = document.querySelector('.sy-notifications-dropdown');
    
    if (existingDropdown) {
      existingDropdown.remove();
      return;
    }
    
    const dropdown = this.createNotificationsDropdown();
    button.appendChild(dropdown);
    
    // Position dropdown
    this.positionDropdown(dropdown, button);
    
    // Emit notifications event
    const notificationEvent = new CustomEvent('syNotificationsOpen', {
      detail: { button, dropdown }
    });
    document.dispatchEvent(notificationEvent);
  }

  /**
   * Create notifications dropdown
   */
  createNotificationsDropdown() {
    const dropdown = document.createElement('div');
    dropdown.className = 'sy-notifications-dropdown';
    dropdown.innerHTML = `
      <div class="sy-notifications-header">
        <h3>Notifications</h3>
      </div>
      <div class="sy-notifications-list">
        <div class="sy-notification-item">
          <div class="sy-notification-content">
            <p>New episodes available</p>
            <span class="sy-notification-time">2 hours ago</span>
          </div>
        </div>
        <div class="sy-notification-item">
          <div class="sy-notification-content">
            <p>Your watchlist has been updated</p>
            <span class="sy-notification-time">1 day ago</span>
          </div>
        </div>
      </div>
      <div class="sy-notifications-footer">
        <button class="sy-btn sy-btn--ghost sy-btn--small">View All</button>
      </div>
    `;
    
    return dropdown;
  }

  /**
   * Setup user dropdown functionality
   */
  setupUserDropdown() {
    const userSections = document.querySelectorAll('.sy-header__user-section');
    
    userSections.forEach(section => {
      section.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleUserDropdown(section);
      });
    });
  }

  /**
   * Toggle user profile dropdown
   */
  toggleUserDropdown(userSection) {
    const existingDropdown = document.querySelector('.sy-user-dropdown');
    
    if (existingDropdown) {
      existingDropdown.remove();
      return;
    }
    
    const dropdown = this.createUserDropdown();
    userSection.appendChild(dropdown);
    
    // Position dropdown
    this.positionDropdown(dropdown, userSection);
    
    // Emit user dropdown event
    const userDropdownEvent = new CustomEvent('syUserDropdownOpen', {
      detail: { userSection, dropdown }
    });
    document.dispatchEvent(userDropdownEvent);
  }

  /**
   * Create user profile dropdown
   */
  createUserDropdown() {
    const dropdown = document.createElement('div');
    dropdown.className = 'sy-user-dropdown';
    dropdown.innerHTML = `
      <div class="sy-user-dropdown-item">
        <span class="sy-btn__icon">👤</span>
        <span>Manage Profiles</span>
      </div>
      <div class="sy-user-dropdown-item">
        <span class="sy-btn__icon">📊</span>
        <span>Account</span>
      </div>
      <div class="sy-user-dropdown-item">
        <span class="sy-btn__icon">❓</span>
        <span>Help Center</span>
      </div>
      <div class="sy-user-dropdown-divider"></div>
      <div class="sy-user-dropdown-item">
        <span class="sy-btn__icon">🚪</span>
        <span>Sign out of StreamYou</span>
      </div>
    `;
    
    // Add click handlers for dropdown items
    const items = dropdown.querySelectorAll('.sy-user-dropdown-item');
    items.forEach((item, index) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleUserDropdownAction(item, index);
      });
    });
    
    return dropdown;
  }

  /**
   * Handle user dropdown actions
   */
  handleUserDropdownAction(item, index) {
    const actions = ['manage-profiles', 'account', 'help', 'sign-out'];
    const action = actions[index] || 'unknown';
    
    // Emit user action event
    const userActionEvent = new CustomEvent('syUserAction', {
      detail: { action, item }
    });
    document.dispatchEvent(userActionEvent);
    
    // Close dropdown
    const dropdown = document.querySelector('.sy-user-dropdown');
    if (dropdown) {
      dropdown.remove();
    }
  }

  /**
   * Setup language/translate selector
   */
  setupLanguageSelector() {
    const translateBtns = document.querySelectorAll('.sy-header__translate-btn');
    
    translateBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleLanguageDropdown(btn);
      });
    });
  }

  /**
   * Toggle language selection dropdown
   */
  toggleLanguageDropdown(button) {
    const existingDropdown = document.querySelector('.sy-language-dropdown');
    
    if (existingDropdown) {
      existingDropdown.remove();
      return;
    }
    
    const dropdown = this.createLanguageDropdown();
    button.appendChild(dropdown);
    
    // Position dropdown
    this.positionDropdown(dropdown, button);
    
    // Emit language dropdown event
    const languageEvent = new CustomEvent('syLanguageDropdownOpen', {
      detail: { button, dropdown }
    });
    document.dispatchEvent(languageEvent);
  }

  /**
   * Create language selection dropdown
   */
  createLanguageDropdown() {
    const dropdown = document.createElement('div');
    dropdown.className = 'sy-language-dropdown';
    dropdown.innerHTML = `
      <div class="sy-language-item sy-language-item--active" data-lang="en">
        <span class="sy-language-flag">🇺🇸</span>
        <span>English</span>
      </div>
      <div class="sy-language-item" data-lang="es">
        <span class="sy-language-flag">🇪🇸</span>
        <span>Español</span>
      </div>
      <div class="sy-language-item" data-lang="fr">
        <span class="sy-language-flag">🇫🇷</span>
        <span>Français</span>
      </div>
      <div class="sy-language-item" data-lang="de">
        <span class="sy-language-flag">🇩🇪</span>
        <span>Deutsch</span>
      </div>
    `;
    
    // Add click handlers for language items
    const items = dropdown.querySelectorAll('.sy-language-item');
    items.forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectLanguage(item);
      });
    });
    
    return dropdown;
  }

  /**
   * Handle language selection
   */
  selectLanguage(item) {
    const language = item.dataset.lang;
    const languageText = item.textContent.trim();
    
    // Update active state
    const allItems = document.querySelectorAll('.sy-language-item');
    allItems.forEach(langItem => {
      langItem.classList.remove('sy-language-item--active');
    });
    item.classList.add('sy-language-item--active');
    
    // Update translate button text
    const translateText = document.querySelector('.sy-header__translate-text');
    if (translateText) {
      translateText.textContent = languageText;
    }
    
    // Emit language change event
    const languageChangeEvent = new CustomEvent('syLanguageChange', {
      detail: { language, languageText, item }
    });
    document.dispatchEvent(languageChangeEvent);
    
    // Close dropdown
    const dropdown = document.querySelector('.sy-language-dropdown');
    if (dropdown) {
      dropdown.remove();
    }
  }

  /**
   * Position dropdown elements
   */
  positionDropdown(dropdown, trigger) {
    const triggerRect = trigger.getBoundingClientRect();
    const dropdownRect = dropdown.getBoundingClientRect();
    
    // Position below trigger by default
    dropdown.style.position = 'absolute';
    dropdown.style.top = '100%';
    dropdown.style.right = '0';
    dropdown.style.zIndex = '9999';
    
    // Check if dropdown would go off-screen and adjust
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - triggerRect.bottom;
    
    if (dropdownRect.height > spaceBelow && triggerRect.top > dropdownRect.height) {
      dropdown.style.top = 'auto';
      dropdown.style.bottom = '100%';
    }
  }

  /**
   * Setup responsive navigation (mobile hamburger menu)
   */
  setupResponsiveNavigation() {
    // This would handle mobile navigation menu toggle
    // Implementation would depend on specific mobile design requirements
  }

  /**
   * Handle window resize for responsive behavior
   */
  handleResize() {
    // Close any open dropdowns on resize
    const dropdowns = document.querySelectorAll(
      '.sy-notifications-dropdown, .sy-user-dropdown, .sy-language-dropdown'
    );
    
    dropdowns.forEach(dropdown => {
      dropdown.remove();
    });
    
    // Close search overlay on mobile
    if (window.innerWidth <= 768) {
      this.closeSearch();
    }
  }

  /**
   * Setup active navigation state from URL or data
   */
  setupActiveNavigation() {
    // Get current page from URL or data attribute
    const currentPath = window.location.pathname;
    const navItems = document.querySelectorAll('.sy-header__nav-item');
    
    navItems.forEach(item => {
      const itemPath = item.getAttribute('href') || item.dataset.path;
      if (itemPath && currentPath.includes(itemPath)) {
        item.classList.add('sy-header__nav-item--active');
      }
    });
  }

  /**
   * Setup different header variants
   */
  setupHeaderVariants() {
    // Add any variant-specific initialization here
    const landingHeaders = document.querySelectorAll('.sy-header--landing');
    const homeHeaders = document.querySelectorAll('.sy-header--home');
    
    // Landing page specific setup
    landingHeaders.forEach(header => {
      // Add landing-specific functionality
    });
    
    // Home page specific setup
    homeHeaders.forEach(header => {
      // Add home-specific functionality
    });
  }

  /**
   * Utility method to create header programmatically
   */
  createHeader(type = 'home', options = {}) {
    const {
      logoSrc = '/path/to/logo.png',
      logoAlt = 'StreamYou',
      navigation = [],
      showSearch = true,
      showNotifications = true,
      showUser = true,
      userAvatar = '/path/to/avatar.jpg'
    } = options;

    const header = document.createElement('div');
    header.className = `sy-header sy-header--${type}`;
    
    if (type === 'landing') {
      header.innerHTML = this.generateLandingHeaderHTML(options);
    } else {
      header.innerHTML = this.generateHomeHeaderHTML(options);
    }
    
    return header;
  }

  /**
   * Generate landing page header HTML
   */
  generateLandingHeaderHTML(options) {
    return `
      <div class="sy-header__navigation--landing">
        <div class="sy-header__logo--medium">
          <img src="${options.logoSrc}" alt="${options.logoAlt}" class="sy-header__logo-image">
        </div>
        <div class="sy-header__actions--landing">
          <button class="sy-header__translate-btn">
            <div class="sy-header__translate-content">
              <svg class="sy-header__translate-icon" viewBox="0 0 16 16" fill="none">
                <path d="M2 3.33333H10M6 2V3.33333M6.6988 9.66667C5.68055 8.61187 4.85382 7.371 4.27458 6M8.33333 12H13M7.33333 14L10.6667 7.33333L14 14M8.50073 3.33333C7.8554 7.18013 5.37979 10.4063 2 12.086" stroke="white" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span class="sy-header__translate-text">English</span>
            </div>
          </button>
          <button class="sy-btn sy-btn--primary sy-btn--small">
            <span class="sy-btn__text">Sign In</span>
          </button>
        </div>
      </div>
    `;
  }

  /**
   * Generate home page header HTML
   */
  generateHomeHeaderHTML(options) {
    const navItems = options.navigation || [
      { text: 'Home', active: true },
      { text: 'TV Shows' },
      { text: 'Movies' },
      { text: 'New & Popular' },
      { text: 'My List' },
      { text: 'Browse by Genre' }
    ];
    
    const navHTML = navItems.map(item => `
      <a href="#" class="sy-header__nav-item ${item.active ? 'sy-header__nav-item--active' : ''}">${item.text}</a>
    `).join('');
    
    return `
      <div class="sy-header__left-section">
        <div class="sy-header__logo--small">
          <img src="${options.logoSrc}" alt="${options.logoAlt}" class="sy-header__logo-image--small">
        </div>
        <nav class="sy-header__nav-menu">
          ${navHTML}
        </nav>
      </div>
      <div class="sy-header__right-section">
        ${options.showSearch ? `
          <button class="sy-header__search-btn" aria-label="Search">
            <svg class="sy-header__search-icon" viewBox="0 0 21 21" fill="none">
              <circle cx="8.89403" cy="8.69565" r="7.82609" stroke="white" stroke-width="1.73913"/>
              <path d="M19.7628 20L13.8031 13.9663" stroke="white" stroke-width="1.73913"/>
            </svg>
          </button>
        ` : ''}
        ${options.showNotifications ? `
          <button class="sy-header__notification-btn" aria-label="Notifications">
            <svg width="36" height="32" viewBox="0 0 36 32" fill="none">
              <path d="M18.0481 7.48418C18.3886 7.48418 19.1976 7.69952 19.1976 7.69952C21.3894 8.20178 22.9322 10.2206 22.9322 12.5V18.6352L23.3803 19.0854L23.7547 19.4615H12.2453L12.6197 19.0854L13.0678 18.6352V12.5C13.0678 10.2207 14.6106 8.20178 16.8024 7.69952C16.8024 7.69952 17.6698 7.48418 17.9519 7.48418M18 4C17.1538 4 16.5068 4.6499 16.5068 5.5V6.19995C13.6695 6.8501 11.5294 9.45 11.5294 12.5V18L9.53846 20V21H26.4615V20L24.4706 18V12.5C24.4706 9.45 22.3304 6.8501 19.4932 6.19995V5.5C19.4932 4.6499 18.8463 4 18 4ZM19.9909 22H16.009C16.009 23.1 16.9049 24 18 24C19.0951 24 19.9909 23.1 19.9909 22Z" fill="white"/>
            </svg>
          </button>
        ` : ''}
        ${options.showUser ? `
          <div class="sy-header__user-section">
            <div class="sy-header__avatar">
              <img src="${options.userAvatar}" alt="User Avatar" class="sy-header__avatar-image">
            </div>
            <svg class="sy-header__dropdown-arrow" viewBox="0 0 10 6" fill="none">
              <path fill-rule="evenodd" clip-rule="evenodd" d="M0 0.5L5 5.5L10 0.5H0Z" fill="white"/>
            </svg>
          </div>
        ` : ''}
      </div>
    `;
  }
}

// Initialize the StreamYou header system
export const streamYouHeaders = new StreamYouHeaders();