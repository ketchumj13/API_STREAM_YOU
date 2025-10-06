# StreamYou Button Component System
**Netflix-Style Design Standards Integration**

## Overview

This comprehensive button component system provides a complete set of Netflix-style UI components for the StreamYou platform. The system includes all button types, sizes, states, and interactive behaviors needed for a modern streaming interface.

## Features

### ✅ Complete Button Types
- **Primary Buttons**: Sign-in, CTA buttons (Green theme)
- **Play Buttons**: White circular and rectangular play buttons
- **Secondary Actions**: Gray overlay buttons for secondary actions
- **Ghost Buttons**: Transparent overlay buttons
- **Outline Buttons**: Border-only buttons
- **Icon Buttons**: Circular icon-only buttons
- **Video Player Controls**: Specialized video interface buttons

### ✅ Multiple Sizes
- **Small**: 32px height, 14px font, compact spacing
- **Medium**: 42px height, 16px font, standard spacing
- **Large**: 40px height, 16px font, extended width (314px min)
- **Extra Large**: 56px height, 24px font, hero section buttons

### ✅ Interactive States
- **Default**: Base appearance
- **Hover**: Enhanced visual feedback
- **Active**: Click/press state
- **Disabled**: Non-interactive state
- **Loading**: Animated spinner overlay
- **Focus**: Keyboard navigation support

### ✅ Accessibility Features
- ARIA labels for screen readers
- Keyboard navigation support
- High contrast mode compatibility
- Focus management
- Reduced motion support

### ✅ Component Integration
- Works seamlessly with existing Icons & Labels system
- Consistent Netflix Sans typography
- Responsive design patterns
- CSS custom properties for theming

## File Structure

```
src/components/
├── buttons.css          # Complete CSS component system
├── buttons.js           # Interactive behaviors and utilities
```

## Installation & Setup

### 1. Include CSS and JavaScript

Add to your HTML `<head>`:
```html
<!-- Netflix Sans Font -->
<link href="https://fonts.googleapis.com/css2?family=Netflix+Sans:ital,wght@0,100;0,300;0,400;0,500;0,700;0,900;1,100;1,300;1,400;1,500;1,700;1,900&display=swap" rel="stylesheet" />

<!-- Button System CSS -->
<link rel="stylesheet" href="./src/components/buttons.css" />
```

Add before closing `</body>`:
```html
<!-- Button System JavaScript -->
<script src="./src/components/buttons.js"></script>
```

### 2. Basic Button Structure

All buttons follow this structure:
```html
<button class="sy-btn [variant] [size] [modifiers]">
  <span class="sy-btn__icon">🎬</span>  <!-- Optional -->
  <span class="sy-btn__text">Button Text</span>  <!-- Optional -->
</button>
```

## Usage Examples

### Primary Actions

#### Sign In Button (Large)
```html
<button class="sy-btn sy-btn--primary sy-btn--large">
  <span class="sy-btn__text">Sign In</span>
</button>
```

#### Play Button (Medium with Icon)
```html
<button class="sy-btn sy-btn--primary-white sy-btn--medium" data-action="play-movie">
  <span class="sy-btn__icon">▶️</span>
  <span class="sy-btn__text">Play</span>
</button>
```

#### More Info Button (Secondary)
```html
<button class="sy-btn sy-btn--secondary sy-btn--medium" data-action="more-info">
  <span class="sy-btn__icon">ℹ️</span>
  <span class="sy-btn__text">More Info</span>
</button>
```

### Button Groups

#### Hero Section Actions
```html
<div class="sy-btn-group--actions">
  <button class="sy-btn sy-btn--primary-white sy-btn--xl" data-action="play-movie">
    <span class="sy-btn__icon">▶️</span>
    <span class="sy-btn__text">Play</span>
  </button>
  <button class="sy-btn sy-btn--ghost sy-btn--xl" data-action="more-info">
    <span class="sy-btn__icon">ℹ️</span>
    <span class="sy-btn__text">More Info</span>
  </button>
</div>
```

#### Video Player Controls
```html
<div class="sy-btn-group--video">
  <button class="sy-btn sy-btn--icon-video" data-action="play" aria-label="Play video">
    <span class="sy-btn__icon">▶️</span>
  </button>
  <button class="sy-btn sy-btn--icon-video" data-action="volume" aria-label="Toggle volume">
    <span class="sy-btn__icon">🔊</span>
  </button>
  <button class="sy-btn sy-btn--icon-video" data-action="fullscreen" aria-label="Toggle fullscreen">
    <span class="sy-btn__icon">⛶</span>
  </button>
</div>
```

#### Movie Preview Actions
```html
<div class="sy-btn-group--preview">
  <button class="sy-btn sy-btn--play-circle" data-action="play-movie">
    <span class="sy-btn__icon">▶️</span>
  </button>
  <button class="sy-btn sy-btn--icon" data-action="add-to-list">
    <span class="sy-btn__icon">+</span>
  </button>
  <div class="sy-btn-group--rating" data-rating="none">
    <button class="sy-btn sy-btn--icon" data-action="thumbs-up">
      <span class="sy-btn__icon">👍</span>
    </button>
    <button class="sy-btn sy-btn--icon" data-action="thumbs-down">
      <span class="sy-btn__icon">👎</span>
    </button>
  </div>
</div>
```

### Form Elements

#### Input Field
```html
<div class="sy-field-container">
  <input type="email" class="sy-input-field" placeholder="Email address" />
</div>
```

#### Checkbox
```html
<label class="sy-checkbox">
  <input type="checkbox" />
  <span>Remember me</span>
</label>
```

### Special Components

#### Maturity Rating Badge
```html
<div class="sy-badge--rating">TV-MA</div>
```

#### Video Quality Badge
```html
<div class="sy-badge--quality">4K</div>
```

## CSS Classes Reference

### Base Classes
- `.sy-btn` - Base button class (required)

### Variants
- `.sy-btn--primary` - Green primary button
- `.sy-btn--primary-white` - White primary button (play buttons)
- `.sy-btn--secondary` - Gray secondary button
- `.sy-btn--ghost` - Transparent overlay button
- `.sy-btn--outline` - Border-only button

### Sizes
- `.sy-btn--small` - 32px height, compact
- `.sy-btn--medium` - 42px height, standard
- `.sy-btn--large` - 40px height, wide (314px min)
- `.sy-btn--xl` - 56px height, extra large

### Icon Buttons
- `.sy-btn--icon` - Circular icon button (40px)
- `.sy-btn--icon-lg` - Large circular icon button (52px)
- `.sy-btn--icon-video` - Video player icon button
- `.sy-btn--play-circle` - White circular play button

### Button Groups
- `.sy-btn-group--actions` - Hero action group (Play + More Info)
- `.sy-btn-group--video` - Video player controls
- `.sy-btn-group--preview` - Movie preview actions
- `.sy-btn-group--rating` - Thumbs up/down rating group

### States
- `.sy-btn--loading` - Shows spinner animation
- `.sy-btn--pulse` - Pulse animation for attention
- `:disabled` - Disabled state (50% opacity)
- `:hover` - Hover effects
- `:active` - Active/pressed state
- `:focus-visible` - Keyboard focus outline

### Utilities
- `.sy-btn--full-width` - 100% width button
- `.sy-btn--no-min-width` - Remove minimum width
- `.sy-btn--rounded` - Extra rounded corners
- `.sy-btn--square` - Square corners (no border-radius)

## JavaScript API

### Event System

The button system emits custom events for integration:

```javascript
// Play movie event
document.addEventListener('syPlayMovie', function(e) {
  console.log('Movie ID:', e.detail.movieId);
  console.log('Movie Title:', e.detail.movieTitle);
});

// More info event
document.addEventListener('syShowMoreInfo', function(e) {
  console.log('Movie ID:', e.detail.movieId);
});

// Rating change event
document.addEventListener('syRatingChange', function(e) {
  console.log('New rating:', e.detail.rating); // 'up', 'down', or 'none'
});

// Video control events
document.addEventListener('syVideoToggle', function(e) {
  console.log('Video state:', e.detail.state); // 'playing' or 'paused'
});

document.addEventListener('syVolumeToggle', function(e) {
  console.log('Volume state:', e.detail.state); // 'muted' or 'unmuted'
});
```

### Programmatic Button Creation

```javascript
// Create button programmatically
const button = streamYouButtons.createButton({
  variant: 'primary',
  size: 'medium',
  text: 'Custom Button',
  icon: '🎬',
  action: 'custom-action'
});

document.body.appendChild(button);
```

### Loading State Management

```javascript
// Show loading state
streamYouButtons.setButtonLoading(buttonElement, true);

// Hide loading state
streamYouButtons.setButtonLoading(buttonElement, false);
```

### Form Validation

The system automatically validates form fields with these types:
- Email validation with regex pattern
- Password minimum length (8 characters)
- Required field validation
- Custom error message display

## Data Attributes

### Action Identifiers
- `data-action="play-movie"` - Play movie action
- `data-action="more-info"` - Show more info
- `data-action="thumbs-up"` - Like action
- `data-action="thumbs-down"` - Dislike action
- `data-action="play"` - Video play/pause
- `data-action="volume"` - Volume toggle
- `data-action="fullscreen"` - Fullscreen toggle

### Movie Context
- `data-movie-id="123"` - Movie identifier
- `data-movie-title="Movie Name"` - Movie title for display

### State Management
- `data-state="playing"` - Current state (playing/paused/muted/unmuted)
- `data-rating="up"` - Current rating (up/down/none)

## Responsive Behavior

### Mobile Adaptations (≤768px)
- Large buttons reduce to 280px min-width
- Extra large buttons scale down font size
- Action groups stack vertically
- Video controls reduce spacing

### Small Mobile (≤480px)
- Large buttons become full-width
- Preview groups spread across full width
- Optimized touch targets

## Accessibility Features

### Keyboard Navigation
- **Tab**: Navigate between buttons
- **Arrow Keys**: Navigate within button groups
- **Space/Enter**: Activate buttons
- **Home/End**: Jump to first/last in group

### Screen Readers
- Automatic ARIA labels for icon-only buttons
- Semantic button roles
- State announcements for toggles
- Form validation error announcements

### Visual Accessibility
- High contrast mode support
- Focus indicators for keyboard navigation
- Reduced motion support for animations
- Sufficient color contrast ratios

## Customization

### CSS Custom Properties
```css
:root {
  --sy-primary-green: #2ED876;
  --sy-primary-green-hover: #1F8F4E;
  --sy-white: #FFFFFF;
  --sy-black: #000000;
  --sy-dark-bg: #232323;
  --sy-font-family: 'Netflix Sans', sans-serif;
  /* ... and more */
}
```

### Theme Overrides
```css
/* Custom theme example */
.my-theme {
  --sy-primary-green: #ff6b6b;
  --sy-primary-green-hover: #ee5a5a;
}
```

## Integration with Existing Systems

### Icons & Labels Compatibility
The button system is designed to work seamlessly with your existing Icons & Labels system:

- Shares Netflix Sans typography
- Uses consistent spacing scales
- Compatible with existing color schemes
- Follows established component patterns

### CSS Architecture
- Uses BEM-like naming convention (`sy-btn--variant`)
- Scoped with `sy-` prefix to avoid conflicts
- Modular CSS structure for easy maintenance
- CSS custom properties for consistent theming

## Best Practices

### Button Usage Guidelines

1. **Primary Actions**: Use green primary buttons sparingly for main CTAs
2. **Play Buttons**: Always use white primary for play actions
3. **Secondary Actions**: Use gray secondary for supporting actions
4. **Icon Buttons**: Include aria-labels for accessibility
5. **Button Groups**: Maintain consistent spacing and alignment

### Performance Considerations

1. **CSS Loading**: Include button CSS in critical path
2. **JavaScript Initialization**: System auto-initializes on DOMContentLoaded
3. **Event Delegation**: Uses efficient event delegation patterns
4. **Animation Performance**: Hardware-accelerated transforms

### Accessibility Compliance

1. **WCAG 2.1 AA**: Meets accessibility guidelines
2. **Color Contrast**: 4.5:1 ratio minimum
3. **Touch Targets**: 44px minimum for mobile
4. **Focus Management**: Clear focus indicators

## Browser Support

- **Modern Browsers**: Chrome 80+, Firefox 75+, Safari 13+, Edge 80+
- **CSS Features**: CSS Grid, Flexbox, Custom Properties
- **JavaScript**: ES6+ features used
- **Fallbacks**: Graceful degradation for older browsers

## Migration Guide

### From Existing Buttons

1. Replace existing button classes with `sy-btn` system
2. Update event handlers to use custom events
3. Add data attributes for enhanced functionality
4. Test accessibility with screen readers

### Example Migration
```html
<!-- Before -->
<button class="old-play-btn">Play</button>

<!-- After -->
<button class="sy-btn sy-btn--primary-white sy-btn--medium" data-action="play-movie">
  <span class="sy-btn__icon">▶️</span>
  <span class="sy-btn__text">Play</span>
</button>
```

## Troubleshooting

### Common Issues

1. **Buttons not styled**: Ensure CSS is loaded and classes are correct
2. **JavaScript not working**: Check console for errors, ensure JS is loaded
3. **Accessibility issues**: Verify aria-labels and keyboard navigation
4. **Mobile rendering**: Test responsive breakpoints

### Debug Mode

Add this to enable debug logging:
```javascript
// Enable debug mode
streamYouButtons.debug = true;
```

## Contributing

When extending the button system:

1. Follow existing naming conventions
2. Maintain accessibility standards
3. Test across all supported browsers
4. Update documentation for new features
5. Ensure responsive behavior

## Changelog

### v1.0.0 - Initial Release
- Complete Netflix-style button system
- 5 button variants with multiple sizes
- Interactive JavaScript behaviors
- Comprehensive accessibility features
- Responsive design patterns
- Integration with existing Icons & Labels system

---

**Built for StreamYou Platform**  
*Netflix-Style Design Standards Compliant*