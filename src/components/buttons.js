/**
 * StreamYou Button Component System
 * JavaScript Utilities and Event Handlers
 * Netflix-Style Interactive Behaviors
 */

export class StreamYouButtons {
  constructor() {
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.initializeComponents();
  }

  /**
   * Setup global event listeners for button interactions
   */
  setupEventListeners() {
    document.addEventListener('DOMContentLoaded', () => {
      this.setupButtonAnimations();
      this.setupFormValidation();
      this.setupVideoPlayerButtons();
      this.setupThumbsRating();
      this.setupPlayButtons();
    });
  }

  /**
   * Initialize button components and their behaviors
   */
  initializeComponents() {
    // Setup ripple effects for buttons
    this.setupRippleEffect();
    
    // Setup button groups
    this.setupButtonGroups();
    
    // Setup accessibility features
    this.setupAccessibility();
  }

  /**
   * Add ripple effect to buttons on click
   */
  setupRippleEffect() {
    document.addEventListener('click', (e) => {
      const button = e.target.closest('.sy-btn');
      if (!button) return;

      const ripple = document.createElement('span');
      ripple.classList.add('sy-ripple');
      
      const rect = button.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = x + 'px';
      ripple.style.top = y + 'px';
      
      button.appendChild(ripple);
      
      setTimeout(() => {
        if (ripple.parentNode) {
          ripple.parentNode.removeChild(ripple);
        }
      }, 300);
    });
  }

  /**
   * Setup button animations and hover effects
   */
  setupButtonAnimations() {
    const buttons = document.querySelectorAll('.sy-btn');
    
    buttons.forEach(button => {
      // Add hover animation classes
      button.addEventListener('mouseenter', () => {
        button.classList.add('sy-btn--hovered');
      });
      
      button.addEventListener('mouseleave', () => {
        button.classList.remove('sy-btn--hovered');
      });
      
      // Add active state animation
      button.addEventListener('mousedown', () => {
        button.classList.add('sy-btn--active');
      });
      
      button.addEventListener('mouseup', () => {
        button.classList.remove('sy-btn--active');
      });
      
      button.addEventListener('mouseleave', () => {
        button.classList.remove('sy-btn--active');
      });
    });
  }

  /**
   * Setup form validation for input fields
   */
  setupFormValidation() {
    const inputFields = document.querySelectorAll('.sy-input-field');
    
    inputFields.forEach(input => {
      input.addEventListener('blur', () => {
        this.validateField(input);
      });
      
      input.addEventListener('input', () => {
        this.clearFieldError(input);
      });
    });
  }

  /**
   * Validate individual form field
   */
  validateField(field) {
    const value = field.value.trim();
    const fieldType = field.type;
    let isValid = true;
    let errorMessage = '';

    // Email validation
    if (fieldType === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!value) {
        isValid = false;
        errorMessage = 'Email is required';
      } else if (!emailRegex.test(value)) {
        isValid = false;
        errorMessage = 'Please enter a valid email address';
      }
    }

    // Password validation
    if (fieldType === 'password') {
      if (!value) {
        isValid = false;
        errorMessage = 'Password is required';
      } else if (value.length < 8) {
        isValid = false;
        errorMessage = 'Password must be at least 8 characters';
      }
    }

    this.setFieldValidation(field, isValid, errorMessage);
    return isValid;
  }

  /**
   * Set field validation state
   */
  setFieldValidation(field, isValid, errorMessage) {
    const fieldContainer = field.closest('.sy-field-container') || field.parentElement;
    
    // Remove existing error states
    field.classList.remove('sy-field--error');
    const existingError = fieldContainer.querySelector('.sy-field-error');
    if (existingError) {
      existingError.remove();
    }

    if (!isValid) {
      field.classList.add('sy-field--error');
      
      const errorElement = document.createElement('div');
      errorElement.className = 'sy-field-error';
      errorElement.textContent = errorMessage;
      fieldContainer.appendChild(errorElement);
    }
  }

  /**
   * Clear field error state
   */
  clearFieldError(field) {
    field.classList.remove('sy-field--error');
    const fieldContainer = field.closest('.sy-field-container') || field.parentElement;
    const errorElement = fieldContainer.querySelector('.sy-field-error');
    if (errorElement) {
      errorElement.remove();
    }
  }

  /**
   * Setup video player button interactions
   */
  setupVideoPlayerButtons() {
    // Play/Pause toggle
    const playButtons = document.querySelectorAll('[data-action="play"], [data-action="pause"]');
    playButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.preventDefault();
        this.togglePlayPause(button);
      });
    });

    // Volume controls
    const volumeButtons = document.querySelectorAll('[data-action="volume"]');
    volumeButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleVolume(button);
      });
    });

    // Fullscreen toggle
    const fullscreenButtons = document.querySelectorAll('[data-action="fullscreen"]');
    fullscreenButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleFullscreen();
      });
    });
  }

  /**
   * Toggle play/pause state
   */
  togglePlayPause(button) {
    const isPlaying = button.dataset.state === 'playing';
    const newState = isPlaying ? 'paused' : 'playing';
    
    button.dataset.state = newState;
    button.dataset.action = isPlaying ? 'play' : 'pause';
    
    // Update button icon and text if needed
    this.updateButtonContent(button, newState);
    
    // Emit custom event for video player integration
    const event = new CustomEvent('syVideoToggle', {
      detail: { state: newState, button }
    });
    document.dispatchEvent(event);
  }

  /**
   * Toggle volume/mute state
   */
  toggleVolume(button) {
    const isMuted = button.dataset.state === 'muted';
    const newState = isMuted ? 'unmuted' : 'muted';
    
    button.dataset.state = newState;
    this.updateButtonContent(button, newState);
    
    // Emit custom event for video player integration
    const event = new CustomEvent('syVolumeToggle', {
      detail: { state: newState, button }
    });
    document.dispatchEvent(event);
  }

  /**
   * Toggle fullscreen mode
   */
  toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen();
    }
  }

  /**
   * Setup thumbs rating system
   */
  setupThumbsRating() {
    const thumbsGroups = document.querySelectorAll('.sy-btn-group--rating');
    
    thumbsGroups.forEach(group => {
      const thumbsUp = group.querySelector('[data-action="thumbs-up"]');
      const thumbsDown = group.querySelector('[data-action="thumbs-down"]');
      
      if (thumbsUp) {
        thumbsUp.addEventListener('click', (e) => {
          e.preventDefault();
          this.handleThumbsRating(group, 'up');
        });
      }
      
      if (thumbsDown) {
        thumbsDown.addEventListener('click', (e) => {
          e.preventDefault();
          this.handleThumbsRating(group, 'down');
        });
      }
    });
  }

  /**
   * Handle thumbs rating interaction
   */
  handleThumbsRating(group, rating) {
    const currentRating = group.dataset.rating;
    const newRating = currentRating === rating ? 'none' : rating;
    
    // Update group state
    group.dataset.rating = newRating;
    
    // Update button states
    const thumbsUp = group.querySelector('[data-action="thumbs-up"]');
    const thumbsDown = group.querySelector('[data-action="thumbs-down"]');
    
    if (thumbsUp) {
      thumbsUp.classList.toggle('sy-btn--active', newRating === 'up');
    }
    
    if (thumbsDown) {
      thumbsDown.classList.toggle('sy-btn--active', newRating === 'down');
    }
    
    // Emit custom event for analytics/API integration
    const event = new CustomEvent('syRatingChange', {
      detail: { rating: newRating, group }
    });
    document.dispatchEvent(event);
  }

  /**
   * Setup play button interactions
   */
  setupPlayButtons() {
    const playButtons = document.querySelectorAll('[data-action="play-movie"]');
    
    playButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.preventDefault();
        this.handlePlayMovie(button);
      });
    });

    // More info buttons
    const moreInfoButtons = document.querySelectorAll('[data-action="more-info"]');
    
    moreInfoButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.preventDefault();
        this.handleMoreInfo(button);
      });
    });
  }

  /**
   * Handle play movie action
   */
  handlePlayMovie(button) {
    const movieId = button.dataset.movieId;
    const movieTitle = button.dataset.movieTitle;
    const mediaType = button.dataset.mediaType || 'movie';
    const sourceUrl = button.dataset.sourceUrl || button.dataset.streamSource;
    const profileId = button.dataset.profileId;
    const autoplay = button.dataset.autoplay === 'true';
    
    // Show loading state
    this.setButtonLoading(button, true);
    
    // Emit custom event for movie playback
    const event = new CustomEvent('syPlayMovie', {
      detail: { movieId, movieTitle, mediaType, sourceUrl, autoplay, profileId, button }
    });
    document.dispatchEvent(event);
  }

  /**
   * Handle more info action
   */
  handleMoreInfo(button) {
    const movieId = button.dataset.movieId;
    
    // Emit custom event for showing more info
    const event = new CustomEvent('syShowMoreInfo', {
      detail: { movieId, button }
    });
    document.dispatchEvent(event);
  }

  /**
   * Set button loading state
   */
  setButtonLoading(button, isLoading) {
    if (isLoading) {
      button.classList.add('sy-btn--loading');
      button.disabled = true;
    } else {
      button.classList.remove('sy-btn--loading');
      button.disabled = false;
    }
  }

  /**
   * Update button content based on state
   */
  updateButtonContent(button, state) {
    const iconElement = button.querySelector('.sy-btn__icon');
    const textElement = button.querySelector('.sy-btn__text');
    
    // Define state-based content
    const stateContent = {
      playing: { icon: '⏸️', text: 'Pause' },
      paused: { icon: '▶️', text: 'Play' },
      muted: { icon: '🔇', text: 'Unmute' },
      unmuted: { icon: '🔊', text: 'Mute' }
    };
    
    const content = stateContent[state];
    if (content) {
      if (iconElement) iconElement.textContent = content.icon;
      if (textElement) textElement.textContent = content.text;
    }
  }

  /**
   * Setup button groups behavior
   */
  setupButtonGroups() {
    // Handle exclusive selection in button groups
    const exclusiveGroups = document.querySelectorAll('[data-group-type="exclusive"]');
    
    exclusiveGroups.forEach(group => {
      const buttons = group.querySelectorAll('.sy-btn');
      
      buttons.forEach(button => {
        button.addEventListener('click', () => {
          // Remove active state from all buttons in group
          buttons.forEach(btn => btn.classList.remove('sy-btn--active'));
          // Add active state to clicked button
          button.classList.add('sy-btn--active');
        });
      });
    });
  }

  /**
   * Setup accessibility features
   */
  setupAccessibility() {
    // Add ARIA labels to icon-only buttons
    const iconButtons = document.querySelectorAll('.sy-btn--icon');
    
    iconButtons.forEach(button => {
      if (!button.getAttribute('aria-label') && !button.querySelector('.sy-btn__text')) {
        const action = button.dataset.action;
        if (action) {
          button.setAttribute('aria-label', this.getAriaLabel(action));
        }
      }
    });

    // Setup keyboard navigation
    this.setupKeyboardNavigation();
  }

  /**
   * Get appropriate ARIA label for button action
   */
  getAriaLabel(action) {
    const labels = {
      'play': 'Play video',
      'pause': 'Pause video',
      'volume': 'Toggle volume',
      'fullscreen': 'Toggle fullscreen',
      'thumbs-up': 'Like this content',
      'thumbs-down': 'Dislike this content',
      'more-info': 'Show more information',
      'add-to-list': 'Add to my list',
      'remove-from-list': 'Remove from my list'
    };
    
    return labels[action] || `${action} button`;
  }

  /**
   * Setup keyboard navigation for button groups
   */
  setupKeyboardNavigation() {
    const buttonGroups = document.querySelectorAll('[class*="sy-btn-group"]');
    
    buttonGroups.forEach(group => {
      const buttons = group.querySelectorAll('.sy-btn');
      
      buttons.forEach((button, index) => {
        button.addEventListener('keydown', (e) => {
          let targetIndex = index;
          
          switch(e.key) {
            case 'ArrowLeft':
              targetIndex = index > 0 ? index - 1 : buttons.length - 1;
              e.preventDefault();
              break;
            case 'ArrowRight':
              targetIndex = index < buttons.length - 1 ? index + 1 : 0;
              e.preventDefault();
              break;
            case 'Home':
              targetIndex = 0;
              e.preventDefault();
              break;
            case 'End':
              targetIndex = buttons.length - 1;
              e.preventDefault();
              break;
          }
          
          if (targetIndex !== index) {
            buttons[targetIndex].focus();
          }
        });
      });
    });
  }

  /**
   * Utility method to create button programmatically
   */
  createButton(options = {}) {
    const {
      type = 'button',
      variant = 'primary',
      size = 'medium',
      text = '',
      icon = null,
      action = null,
      disabled = false,
      className = ''
    } = options;

    const button = document.createElement('button');
    button.type = type;
    button.className = `sy-btn sy-btn--${variant} sy-btn--${size} ${className}`.trim();
    
    if (disabled) button.disabled = true;
    if (action) button.dataset.action = action;
    
    let content = '';
    if (icon) {
      content += `<span class="sy-btn__icon">${icon}</span>`;
    }
    if (text) {
      content += `<span class="sy-btn__text">${text}</span>`;
    }
    
    button.innerHTML = content;
    
    return button;
  }
}

// Initialize the StreamYou button system
export const streamYouButtons = new StreamYouButtons();

// Add utility CSS for JavaScript interactions
const additionalStyles = `
<style>
.sy-ripple {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.6);
  transform: scale(0);
  animation: sy-ripple-animation 0.3s ease-out;
  pointer-events: none;
}

@keyframes sy-ripple-animation {
  to {
    transform: scale(2);
    opacity: 0;
  }
}

.sy-btn--hovered {
  transform: translateY(-1px);
}

.sy-btn--active {
  transform: scale(0.98);
}

.sy-field--error {
  border-color: var(--sy-error-red) !important;
}

.sy-field-error {
  color: var(--sy-error-red);
  font-size: 14px;
  margin-top: 4px;
  font-family: var(--sy-font-family);
}

.sy-btn--active.sy-btn--icon {
  background: var(--sy-primary-green);
  color: var(--sy-dark-bg);
  border-color: var(--sy-primary-green);
}

/* Focus management for keyboard navigation */
.sy-btn:focus-visible {
  z-index: 1;
}

/* High contrast mode enhancements */
@media (prefers-contrast: high) {
  .sy-ripple {
    background: rgba(0, 0, 0, 0.8);
  }
}
</style>
`;

// Inject additional styles
if (typeof document !== 'undefined') {
  document.head.insertAdjacentHTML('beforeend', additionalStyles);
}