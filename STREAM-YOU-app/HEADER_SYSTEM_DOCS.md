# StreamYou Header Component System Documentation

## Overview

The StreamYou Header Component System provides a comprehensive set of Netflix-style navigation headers designed for streaming applications. The system includes multiple header variants, interactive features, and responsive design patterns.

## Component Files

- **CSS**: `/src/components/headers.css` - Complete styling system
- **JavaScript**: `/src/components/headers.js` - Interactive functionality
- **Integration**: Included in `index.html` with examples

## Header Variants

### 1. Landing Page Header (`sy-header--landing`)

Used on landing and authentication pages.

**Features:**
- Logo (medium size)
- Language/translate selector
- Sign-in button
- Clean, minimal design

**HTML Structure:**
```html
<div class="sy-header sy-header--landing">
  <div class="sy-header__navigation--landing">
    <div class="sy-header__logo--medium">
      <img src="logo.png" alt="StreamYou" class="sy-header__logo-image">
    </div>
    <div class="sy-header__actions--landing">
      <button class="sy-header__translate-btn">
        <div class="sy-header__translate-content">
          <svg class="sy-header__translate-icon">...</svg>
          <span class="sy-header__translate-text">English</span>
        </div>
      </button>
      <button class="sy-btn sy-btn--primary sy-btn--small">
        <span class="sy-btn__text">Sign In</span>
      </button>
    </div>
  </div>
</div>
```

### 2. Home Page Header (`sy-header--home`)

Main navigation header for authenticated users.

**Features:**
- Small logo
- Navigation menu
- Search functionality
- Notifications
- User profile dropdown

**HTML Structure:**
```html
<div class="sy-header sy-header--home">
  <div class="sy-header__left-section">
    <div class="sy-header__logo--small">
      <img src="small-logo.png" alt="StreamYou" class="sy-header__logo-image--small">
    </div>
    <nav class="sy-header__nav-menu">
      <a href="#" class="sy-header__nav-item sy-header__nav-item--active">Home</a>
      <a href="#" class="sy-header__nav-item">TV Shows</a>
      <a href="#" class="sy-header__nav-item">Movies</a>
      <a href="#" class="sy-header__nav-item">New & Popular</a>
      <a href="#" class="sy-header__nav-item">My List</a>
      <a href="#" class="sy-header__nav-item">Browse by Genre</a>
    </nav>
  </div>
  <div class="sy-header__right-section">
    <button class="sy-header__search-btn" aria-label="Search">...</button>
    <button class="sy-header__notification-btn" aria-label="Notifications">...</button>
    <div class="sy-header__user-section">...</div>
  </div>
</div>
```

### 3. Content Headers (`sy-header--content`)

Used for content-specific pages (movies, shows, profiles).

**Variants:**
- `sy-header--movie`: Movie detail pages
- `sy-header--tv`: TV show pages  
- `sy-header--profile`: Profile management

**HTML Structure:**
```html
<div class="sy-header sy-header--content sy-header--movie">
  <div class="sy-header__content-block">
    <div class="sy-header__content-icon">
      <svg>...</svg>
    </div>
    <div class="sy-header__content-text">
      <h2>Page Title</h2>
      <p>Page description</p>
    </div>
  </div>
</div>
```

## Interactive Features

### Search Functionality

**Trigger:** `.sy-header__search-btn`
**Method:** `streamYouHeaders.toggleSearch(button)`

Opens a full-screen search overlay with:
- Search input field
- Close button (X)
- Results container
- Escape key support
- Click-outside-to-close

**Events:**
- `sySearchOpen`: When search overlay opens
- `sySearchQuery`: When user types (debounced)
- `sySearchClose`: When search closes

### Navigation Menu

**Elements:** `.sy-header__nav-item`
**Method:** Automatic click handling

Features:
- Active state management
- Keyboard navigation (Enter/Space)
- Custom navigation events

**Events:**
- `syNavigationChange`: When navigation item is clicked

### Language/Translate Selector

**Trigger:** `.sy-header__translate-btn`
**Method:** `streamYouHeaders.toggleLanguageDropdown(button)`

Features:
- Dropdown with flag icons
- Active language indicator
- Language change handling

**Events:**
- `syLanguageDropdownOpen`: When dropdown opens
- `syLanguageChange`: When language is selected

### Notifications

**Trigger:** `.sy-header__notification-btn`
**Method:** `streamYouHeaders.toggleNotifications(button)`

Features:
- Dropdown with notification list
- Notification timestamps
- View all button

**Events:**
- `syNotificationsOpen`: When notifications open

### User Profile Dropdown

**Trigger:** `.sy-header__user-section`
**Method:** `streamYouHeaders.toggleUserDropdown(section)`

Features:
- Profile management options
- Account settings
- Sign out functionality

**Events:**
- `syUserDropdownOpen`: When dropdown opens
- `syUserAction`: When dropdown item is clicked

## JavaScript API

### Initialization

```javascript
// Automatic initialization
const streamYouHeaders = new StreamYouHeaders();

// Manual methods available:
streamYouHeaders.toggleSearch(button);
streamYouHeaders.toggleLanguageDropdown(button);
streamYouHeaders.toggleNotifications(button);
streamYouHeaders.toggleUserDropdown(section);
```

### Programmatic Header Creation

```javascript
// Create header programmatically
const header = streamYouHeaders.createHeader('home', {
  logoSrc: '/path/to/logo.png',
  logoAlt: 'StreamYou',
  navigation: [
    { text: 'Home', active: true },
    { text: 'Movies' },
    { text: 'TV Shows' }
  ],
  showSearch: true,
  showNotifications: true,
  showUser: true,
  userAvatar: '/path/to/avatar.jpg'
});

document.body.appendChild(header);
```

### Event Handling

```javascript
// Listen for header events
document.addEventListener('syNavigationChange', function(e) {
  console.log('Navigation:', e.detail.item);
});

document.addEventListener('sySearchQuery', function(e) {
  const query = e.detail.query;
  const resultsContainer = e.detail.resultsContainer;
  // Handle search and populate results
});

document.addEventListener('syLanguageChange', function(e) {
  const language = e.detail.language;
  const languageText = e.detail.languageText;
  // Handle language change
});

document.addEventListener('syUserAction', function(e) {
  const action = e.detail.action;
  // Handle user actions: 'manage-profiles', 'account', 'help', 'sign-out'
});
```

## CSS Custom Properties

The header system uses CSS custom properties for consistent theming:

```css
:root {
  --sy-header-bg: rgba(0, 0, 0, 0.9);
  --sy-header-height: 80px;
  --sy-header-padding: 32px;
  --sy-header-transition: all 0.3s ease;
  
  /* Navigation */
  --sy-nav-item-padding: 16px 20px;
  --sy-nav-item-font-size: 16px;
  --sy-nav-item-active-color: #fff;
  
  /* Dropdowns */
  --sy-dropdown-bg: #1a1a1a;
  --sy-dropdown-border: #333;
  --sy-dropdown-shadow: 0 4px 12px rgba(0, 0, 0, 0.6);
}
```

## Responsive Design

### Breakpoints

- **Desktop**: 1200px+
- **Tablet**: 768px - 1199px
- **Mobile**: 320px - 767px

### Responsive Features

1. **Mobile Navigation**: Collapsed menu on small screens
2. **Logo Scaling**: Different logo sizes per breakpoint
3. **Touch-Friendly**: Larger touch targets on mobile
4. **Adaptive Spacing**: Adjusted padding and margins

## Accessibility Features

### ARIA Support
- `aria-label` on icon buttons
- `role="navigation"` on nav elements
- `aria-expanded` for dropdown states

### Keyboard Navigation
- Tab navigation through all interactive elements
- Enter/Space activation for buttons
- Escape key to close overlays/dropdowns

### Screen Reader Support
- Semantic HTML structure
- Descriptive labels
- Focus management

## Integration with Button System

The header system integrates seamlessly with the StreamYou Button System:

```html
<!-- Landing page sign-in button -->
<button class="sy-btn sy-btn--primary sy-btn--small">
  <span class="sy-btn__text">Sign In</span>
</button>

<!-- Search and notification buttons use icon variants -->
<button class="sy-btn sy-btn--icon" aria-label="Search">
  <span class="sy-btn__icon">🔍</span>
</button>
```

## Best Practices

### Usage Guidelines

1. **Single Header Per Page**: Only use one primary header
2. **Consistent Branding**: Use approved logo variations
3. **Active States**: Always indicate current page/section
4. **Responsive Testing**: Test on multiple screen sizes

### Performance Considerations

1. **Image Optimization**: Use optimized logo images
2. **CSS Loading**: Load header CSS early in document head
3. **JavaScript Initialization**: Initialize after DOM ready
4. **Event Delegation**: System uses efficient event delegation

### Customization

```css
/* Custom header background */
.sy-header--custom {
  background: linear-gradient(180deg, rgba(0,0,0,0.8) 0%, transparent 100%);
}

/* Custom navigation styling */
.sy-header--custom .sy-header__nav-item {
  color: #gold;
}

.sy-header--custom .sy-header__nav-item--active {
  color: #white;
  background: rgba(255,215,0,0.2);
}
```

## Troubleshooting

### Common Issues

1. **Dropdowns Not Positioning**: Check CSS z-index and position values
2. **Search Overlay Not Showing**: Verify JavaScript initialization
3. **Mobile Menu Not Working**: Check responsive CSS breakpoints
4. **Events Not Firing**: Ensure proper event listener setup

### Debug Mode

```javascript
// Enable debug logging
streamYouHeaders.debug = true;

// Check if components are initialized
console.log('Headers initialized:', !!window.streamYouHeaders);
```

## Browser Support

- **Chrome/Edge**: 90+
- **Firefox**: 88+
- **Safari**: 14+
- **Mobile Safari**: 14+
- **Chrome Mobile**: 90+

## Version History

- **v1.0.0**: Initial release with basic header variants
- **v1.1.0**: Added search functionality and dropdowns
- **v1.2.0**: Enhanced responsive design and accessibility
- **Current**: Integrated with StreamYou Button System

---

*This documentation covers the complete StreamYou Header Component System. For additional support or feature requests, please refer to the project repository.*