/**
 * Netflix-Style Video Player JavaScript Module
 * Comprehensive interactive video player with full control functionality
 */

class StreamYouVideoPlayer {
  constructor(container, options = {}) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.options = {
      // Video source and metadata
      source: options.source || '',
      poster: options.poster || '',
      title: options.title || 'Video Title',
      episode: options.episode || 'E1',
      episodeName: options.episodeName || 'Episode 1',
      showTitle: options.showTitle || 'Show Title',
      
      // Player configuration
      autoplay: options.autoplay || false,
      controls: options.controls !== false,
      volume: options.volume || 0.8,
      playbackRate: options.playbackRate || 1,
      
      // UI options
      showProgressPreview: options.showProgressPreview !== false,
      showVolumeSlider: options.showVolumeSlider !== false,
      showEpisodeList: options.showEpisodeList !== false,
      showSubtitles: options.showSubtitles !== false,
      showPlaybackSpeed: options.showPlaybackSpeed !== false,
      
      // Episode data
      episodes: options.episodes || [],
      subtitles: options.subtitles || [],
      
      // Callbacks
      onPlay: options.onPlay || (() => {}),
      onPause: options.onPause || (() => {}),
      onVolumeChange: options.onVolumeChange || (() => {}),
      onProgressChange: options.onProgressChange || (() => {}),
      onEpisodeChange: options.onEpisodeChange || (() => {}),
      onSubtitleChange: options.onSubtitleChange || (() => {})
    };
    
    this.state = {
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      volume: this.options.volume,
      isMuted: false,
      playbackRate: this.options.playbackRate,
      currentEpisode: 0,
      currentSubtitle: null,
      showingControls: true,
      isFullscreen: false,
      bufferedRanges: [],
      isVolumeSliderVisible: false,
      isEpisodeListVisible: false,
      isSubtitlesMenuVisible: false,
      isSpeedMenuVisible: false
    };
    
    this.elements = {};
    this.controlsTimeout = null;
    this.progressUpdateInterval = null;
    
    this.init();
  }
  
  init() {
    this.createVideoElement();
    this.createUI();
    this.bindEvents();
    this.updateUI();
  }
  
  createVideoElement() {
    this.video = document.createElement('video');
    this.video.src = this.options.source;
    this.video.poster = this.options.poster;
    this.video.volume = this.options.volume;
    this.video.playbackRate = this.options.playbackRate;
    
    if (this.options.autoplay) {
      this.video.autoplay = true;
      this.video.muted = true; // Required for autoplay in most browsers
    }
    
    // Hide default controls
    this.video.controls = false;
    this.video.style.width = '100%';
    this.video.style.height = 'auto';
  }
  
  createUI() {
    this.container.innerHTML = `
      <div class="video-player">
        <div class="video-player__video-container">
          <!-- Video element will be inserted here -->
        </div>
        
        <div class="video-player__controls">
          <div class="video-progress">
            <div class="video-progress__item" data-state="default">
              <div class="video-progress__line">
                <div class="video-progress__track">
                  <div class="video-progress__filled"></div>
                  <div class="video-progress__buffered"></div>
                </div>
                <div class="video-progress__handle"></div>
              </div>
              <div class="video-progress__time">0:00</div>
            </div>
          </div>
          
          <div class="player-controls__buttons">
            <div class="player-controls__left">
              <button class="control-button control-button--play" data-action="play">
                <svg width="34" height="43" viewBox="0 0 34 43" fill="none">
                  <path d="M30.5561 19.4165C32.1467 20.4272 32.1292 22.7546 30.5237 23.7413L3.88516 40.1123C2.18613 41.1565 9.82345e-07 39.934 9.33288e-07 37.9398L1.1418e-07 4.64164C6.47011e-08 2.63021 2.21994 1.41063 3.91761 2.4894L30.5561 19.4165Z" fill="white"/>
                </svg>
              </button>
              
              <button class="control-button" data-action="rewind10">
                <svg width="52" height="52" viewBox="0 0 52 52">
                  <path d="M20.0644 35.8091V26.152L17.2505 27.0331V25.0118L22.3018 23.5607V35.8091H20.0644Z" fill="white"/>
                  <path d="M30.8162 36.0682C29.867 36.0682 29.0364 35.8148 28.3245 35.3081C27.6126 34.7898 27.0588 34.0642 26.6633 33.1314C26.2791 32.187 26.087 31.0756 26.087 29.7972C26.087 28.5303 26.2791 27.4246 26.6633 26.4802C27.0588 25.5358 27.6126 24.8103 28.3245 24.3035C29.0364 23.7852 29.867 23.5261 30.8162 23.5261C31.7655 23.5261 32.596 23.7852 33.308 24.3035C34.0199 24.8103 34.568 25.5358 34.9522 26.4802C35.3477 27.4246 35.5455 28.5303 35.5455 29.7972C35.5455 31.0756 35.3477 32.187 34.9522 33.1314C34.568 34.0642 34.0199 34.7898 33.308 35.3081C32.596 35.8148 31.7655 36.0682 30.8162 36.0682ZM30.8162 34.0297C31.5621 34.0297 32.1553 33.6554 32.596 32.9068C33.0481 32.1582 33.2741 31.1216 33.2741 29.7972C33.2741 28.4727 33.0481 27.4362 32.596 26.6876C32.1553 25.9389 31.5621 25.5646 30.8162 25.5646C30.0704 25.5646 29.4715 25.9389 29.0195 26.6876C28.5787 27.4362 28.3584 28.4727 28.3584 29.7972C28.3584 31.1216 28.5787 32.1582 29.0195 32.9068C29.4715 33.6554 30.0704 34.0297 30.8162 34.0297Z" fill="white"/>
                </svg>
              </button>
              
              <button class="control-button" data-action="forward10">
                <svg width="52" height="52" viewBox="0 0 52 52">
                  <path d="M20.0644 35.8091V26.152L17.2505 27.0331V25.0118L22.3018 23.5607V35.8091H20.0644Z" fill="white"/>
                  <path d="M30.8162 36.0682C29.867 36.0682 29.0364 35.8148 28.3245 35.3081C27.6126 34.7898 27.0588 34.0642 26.6633 33.1314C26.2791 32.187 26.087 31.0756 26.087 29.7972C26.087 28.5303 26.2791 27.4246 26.6633 26.4802C27.0588 25.5358 27.6126 24.8103 28.3245 24.3035C29.0364 23.7852 29.867 23.5261 30.8162 23.5261C31.7655 23.5261 32.596 23.7852 33.308 24.3035C34.0199 24.8103 34.568 25.5358 34.9522 26.4802C35.3477 27.4246 35.5455 28.5303 35.5455 29.7972C35.5455 31.0756 35.3477 32.187 34.9522 33.1314C34.568 34.0642 34.0199 34.7898 33.308 35.3081C32.596 35.8148 31.7655 36.0682 30.8162 36.0682ZM30.8162 34.0297C31.5621 34.0297 32.1553 33.6554 32.596 32.9068C33.0481 32.1582 33.2741 31.1216 33.2741 29.7972C33.2741 28.4727 33.0481 27.4362 32.596 26.6876C32.1553 25.9389 31.5621 25.5646 30.8162 25.5646C30.0704 25.5646 29.4715 25.9389 29.0195 26.6876C28.5787 27.4362 28.3584 28.4727 28.3584 29.7972C28.3584 31.1216 28.5787 32.1582 29.0195 32.9068C29.4715 33.6554 30.0704 34.0297 30.8162 34.0297Z" fill="white"/>
                </svg>
              </button>
              
              <button class="control-button" data-action="volume">
                <svg width="42" height="46" viewBox="0 0 42 46">
                  <path d="M28.9324 0.388253C28.4963 0.199577 28.018 0.129996 27.5462 0.186611C27.0744 0.243226 26.6261 0.42401 26.247 0.710511L13.4104 10.8616H3.60834C2.8961 10.8616 2.21304 11.1446 1.70941 11.6482C1.20579 12.1518 0.922852 12.8349 0.922852 13.5471V29.66C0.922852 30.3723 1.20579 31.0553 1.70941 31.5589C2.21304 32.0626 2.8961 32.3455 3.60834 32.3455H13.4104L26.1127 42.4966C26.5852 42.8757 27.1719 43.0839 27.7777 43.0874C28.1788 43.0941 28.5754 43.0018 28.9324 42.8189C29.3894 42.6012 29.7756 42.2589 30.0464 41.8312C30.3173 41.4036 30.4617 40.9081 30.4632 40.402V2.80519C30.4617 2.29901 30.3173 1.80355 30.0464 1.37592C29.7756 0.948288 29.3894 0.605908 28.9324 0.388253ZM25.0922 34.8161L16.0153 27.5653C15.5428 27.1863 14.956 26.978 14.3503 26.9745H6.29382V16.2326H14.3503C14.956 16.2291 15.5428 16.0209 16.0153 15.6418L25.0922 8.39099V34.8161Z" fill="white"/>
                </svg>
              </button>
            </div>
            
            <div class="player-controls__center">
              <div class="player-controls__title-group">
                <span class="player-controls__title">${this.options.showTitle}</span>
                <span class="player-controls__episode">${this.options.episode}</span>
              </div>
              <span class="player-controls__episode-name">${this.options.episodeName}</span>
            </div>
            
            <div class="player-controls__right">
              <div class="player-controls__group">
                <button class="control-button" data-action="next-episode">
                  <svg width="52" height="52" viewBox="0 0 52 52">
                    <path d="M12 12.543C12 12.1138 12.4695 11.85 12.8359 12.0732L35.3301 25.7949C35.6842 26.0112 35.6804 26.5262 35.3232 26.7373L12.8291 40.0088C12.4626 40.2246 12.0002 39.9605 12 39.5352V12.543Z" stroke="white" stroke-width="4"/>
                    <line x1="44" y1="10" x2="44" y2="42" stroke="white" stroke-width="4"/>
                  </svg>
                </button>
                
                <button class="control-button" data-action="episodes">
                  <svg width="52" height="52" viewBox="0 0 52 52">
                    <rect x="3.79688" y="24" width="30" height="19" rx="2" stroke="white" stroke-width="4"/>
                    <path d="M11 18.5814L36.8643 18.5231C37.9793 18.5206 38.8811 19.4304 38.8687 20.5453L38.7128 34.5814" stroke="white" stroke-width="4"/>
                    <path d="M18.7969 11.1244L44.6612 11.0661C45.7762 11.0636 46.6779 11.9734 46.6656 13.0883L46.5097 27.1244" stroke="white" stroke-width="4"/>
                  </svg>
                </button>
              </div>
              
              <div class="player-controls__group">
                <button class="control-button" data-action="subtitles">
                  <svg width="42" height="39" viewBox="0 0 42 39">
                    <path d="M38.1463 2H3.85366C2.82991 2 2 2.82991 2 3.85366V27.0244C2 28.0481 2.82991 28.878 3.85366 28.878H20.4478C20.8081 28.878 21.1606 28.9831 21.4622 29.1803L32.6903 36.5217C32.8444 36.6224 33.0488 36.5119 33.0488 36.3278V28.878H38.1463C39.1701 28.878 40 28.0481 40 27.0244V3.85366C40 2.82991 39.1701 2 38.1463 2Z" stroke="white" stroke-width="3.70732"/>
                    <line x1="8" y1="11" x2="17" y2="11" stroke="white" stroke-width="4"/>
                    <line x1="25" y1="19" x2="34" y2="19" stroke="white" stroke-width="4"/>
                    <path d="M21 11H33.5" stroke="white" stroke-width="4"/>
                    <path d="M8 19H20.5" stroke="white" stroke-width="4"/>
                  </svg>
                </button>
                
                <button class="control-button" data-action="speed">
                  <svg width="49" height="43" viewBox="0 0 49 43">
                    <path d="M39.5058 41.2653C42.876 38.2488 45.2589 34.2866 46.3435 29.8956C47.4281 25.5045 47.1642 20.8885 45.5861 16.6497C44.008 12.4109 41.1891 8.74616 37.497 6.13348C33.8049 3.52079 29.4111 2.0815 24.8887 2.00336C20.3664 1.92522 15.9255 3.21186 12.1453 5.69544C8.36517 8.17901 5.42129 11.7442 3.69771 15.926C1.97413 20.1077 1.55087 24.7118 2.48316 29.1377C3.41545 33.5636 5.65999 37.6058 8.92398 40.7369" stroke="white" stroke-width="4"/>
                    <circle cx="24" cy="26" r="6" fill="white"/>
                    <line x1="33.4142" y1="16.4142" x2="25.4142" y2="24.4142" stroke="white" stroke-width="4"/>
                  </svg>
                </button>
                
                <button class="control-button" data-action="fullscreen">
                  <svg width="49" height="43" viewBox="0 0 49 43">
                    <path d="M4.41039 16.3948L4.41107 8.39728C4.41116 7.29278 5.30656 6.39745 6.41107 6.39745L18.9121 6.39745" stroke="white" stroke-width="4"/>
                    <path d="M44.5901 25.6933L44.5889 33.6908C44.5887 34.7953 43.6933 35.6906 42.5888 35.6905L30.0877 35.6897" stroke="white" stroke-width="4"/>
                    <path d="M4.4099 24.6933L4.41111 32.6908C4.41128 33.7953 5.30674 34.6906 6.41124 34.6905L18.9123 34.6897" stroke="white" stroke-width="4"/>
                    <path d="M44.5901 16.3951L44.5889 8.39757C44.5887 7.29307 43.6933 6.3978 42.5888 6.39787L30.0877 6.39869" stroke="white" stroke-width="4"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Volume Slider Overlay -->
        <div class="volume-slider" style="display: none;">
          <div class="volume-slider__item">
            <div class="volume-slider__track">
              <div class="volume-slider__background"></div>
              <div class="volume-slider__filled"></div>
              <div class="volume-slider__handle"></div>
            </div>
            <button class="volume-button" data-action="mute">
              <!-- Volume icon will be dynamically updated -->
            </button>
          </div>
        </div>
        
        <!-- Episode List Overlay -->
        <div class="episode-list" style="display: none;">
          <div class="episode-list__header">
            <h3 class="episode-list__show-title">${this.options.showTitle}</h3>
          </div>
          <div class="episode-list__items">
            <!-- Episodes will be dynamically populated -->
          </div>
        </div>
        
        <!-- Subtitles Menu Overlay -->
        <div class="subtitles-menu" style="display: none;">
          <div class="subtitles-menu__column">
            <div class="subtitles-menu__header">
              <h4 class="subtitles-menu__title">Audio</h4>
            </div>
            <div class="subtitles-menu__content">
              <div class="subtitles-menu__items">
                <!-- Audio tracks will be populated -->
              </div>
            </div>
          </div>
          <div class="subtitles-menu__column">
            <div class="subtitles-menu__header">
              <h4 class="subtitles-menu__title">Subtitles</h4>
            </div>
            <div class="subtitles-menu__content">
              <div class="subtitles-menu__items">
                <!-- Subtitle tracks will be populated -->
              </div>
            </div>
          </div>
          <div class="subtitles-menu__fade"></div>
        </div>
        
        <!-- Playback Speed Overlay -->
        <div class="playback-speed" style="display: none;">
          <div class="playback-speed__header">
            <h3 class="playback-speed__title">Playback Speed</h3>
          </div>
          <div class="playback-speed__content">
            <div class="playback-speed__track-container">
              <div class="playback-speed__track"></div>
              <div class="playback-speed__option" data-speed="0.5" style="left: 0px;"></div>
              <div class="playback-speed__option" data-speed="0.75" style="left: 186px;"></div>
              <div class="playback-speed__option playback-speed__option--active" data-speed="1" style="left: 347px;"></div>
              <div class="playback-speed__option" data-speed="1.25" style="left: 550px;"></div>
              <div class="playback-speed__option" data-speed="1.5" style="left: 728px;"></div>
            </div>
            <div class="playback-speed__labels">
              <div class="playback-speed__label-group">
                <span class="playback-speed__label">0.5x</span>
                <span class="playback-speed__label">0.75x</span>
              </div>
              <span class="playback-speed__label playback-speed__label--active">1x (Normal)</span>
              <div class="playback-speed__label-group">
                <span class="playback-speed__label">1.25x</span>
                <span class="playback-speed__label">1.5x</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Next Episode Preview -->
        <div class="next-episode" style="display: none;">
          <div class="next-episode__header">
            <h3 class="next-episode__title">Next Episode</h3>
          </div>
          <div class="next-episode__content">
            <div class="next-episode__thumbnail">
              <div class="next-episode__play-button">
                <svg width="38" height="42" viewBox="0 0 38 42">
                  <path d="M36.8259 19.5925C38.2022 20.3621 38.1882 22.3472 36.8012 23.0973L2.95141 41.4038C1.61884 42.1245 1.17851e-06 41.1596 1.13616e-06 39.6446L9.53168e-08 2.40982C5.26199e-08 0.882402 1.64298 -0.0812725 2.97612 0.664202L36.8259 19.5925Z" fill="white" fill-opacity="0.5"/>
                </svg>
              </div>
            </div>
            <div class="next-episode__info">
              <div class="next-episode__episode-title">
                <span class="next-episode__episode-number">2</span>
                <span class="next-episode__episode-name">Episode 2</span>
              </div>
              <p class="next-episode__description">
                With the promise of money, a poor kid from Fukuoka joins a sumo training stable, but his cocky attitude doesn't score him any points.
              </p>
            </div>
          </div>
        </div>
      </div>
    `;
    
    // Insert video element
    const videoContainer = this.container.querySelector('.video-player__video-container');
    videoContainer.appendChild(this.video);
    
    // Cache UI elements
    this.elements = {
      videoContainer: videoContainer,
      controls: this.container.querySelector('.video-player__controls'),
      progressBar: this.container.querySelector('.video-progress__filled'),
      bufferedBar: this.container.querySelector('.video-progress__buffered'),
      progressHandle: this.container.querySelector('.video-progress__handle'),
      timeDisplay: this.container.querySelector('.video-progress__time'),
      playButton: this.container.querySelector('[data-action="play"]'),
      volumeButton: this.container.querySelector('[data-action="volume"]'),
      volumeSlider: this.container.querySelector('.volume-slider'),
      episodeList: this.container.querySelector('.episode-list'),
      subtitlesMenu: this.container.querySelector('.subtitles-menu'),
      speedMenu: this.container.querySelector('.playback-speed'),
      nextEpisode: this.container.querySelector('.next-episode')
    };
  }
  
  bindEvents() {
    // Video events
    this.video.addEventListener('loadedmetadata', () => {
      this.state.duration = this.video.duration;
      this.updateUI();
    });
    
    this.video.addEventListener('timeupdate', () => {
      this.state.currentTime = this.video.currentTime;
      this.updateProgress();
    });
    
    this.video.addEventListener('progress', () => {
      this.updateBuffered();
    });
    
    this.video.addEventListener('play', () => {
      this.state.isPlaying = true;
      this.updatePlayButton();
      this.options.onPlay(this.state);
    });
    
    this.video.addEventListener('pause', () => {
      this.state.isPlaying = false;
      this.updatePlayButton();
      this.options.onPause(this.state);
    });
    
    this.video.addEventListener('volumechange', () => {
      this.state.volume = this.video.volume;
      this.state.isMuted = this.video.muted;
      this.updateVolumeUI();
      this.options.onVolumeChange(this.state);
    });
    
    this.video.addEventListener('ended', () => {
      this.handleVideoEnded();
    });
    
    // Control button events
    this.container.addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (action) {
        this.handleControlAction(action, e);
      }
    });
    
    // Progress bar interaction
    const progressLine = this.container.querySelector('.video-progress__line');
    progressLine.addEventListener('click', (e) => {
      this.handleProgressClick(e);
    });
    
    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      if (this.container.contains(document.activeElement) || e.target === this.video) {
        this.handleKeyboard(e);
      }
    });
    
    // Fullscreen change
    document.addEventListener('fullscreenchange', () => {
      this.state.isFullscreen = !!document.fullscreenElement;
      this.updateUI();
    });
    
    // Mouse activity for auto-hide controls
    this.container.addEventListener('mousemove', () => {
      this.showControls();
      this.startControlsTimeout();
    });
    
    this.container.addEventListener('mouseleave', () => {
      this.hideControlsDelayed();
    });
  }
  
  handleControlAction(action, event) {
    switch (action) {
      case 'play':
        this.togglePlay();
        break;
      case 'rewind10':
        this.rewind(10);
        break;
      case 'forward10':
        this.forward(10);
        break;
      case 'volume':
        this.toggleVolumeSlider();
        break;
      case 'mute':
        this.toggleMute();
        break;
      case 'next-episode':
        this.nextEpisode();
        break;
      case 'episodes':
        this.toggleEpisodeList();
        break;
      case 'subtitles':
        this.toggleSubtitlesMenu();
        break;
      case 'speed':
        this.toggleSpeedMenu();
        break;
      case 'fullscreen':
        this.toggleFullscreen();
        break;
    }
  }
  
  togglePlay() {
    if (this.state.isPlaying) {
      this.video.pause();
    } else {
      this.video.play();
    }
  }
  
  rewind(seconds) {
    this.video.currentTime = Math.max(0, this.video.currentTime - seconds);
  }
  
  forward(seconds) {
    this.video.currentTime = Math.min(this.state.duration, this.video.currentTime + seconds);
  }
  
  toggleMute() {
    this.video.muted = !this.video.muted;
  }
  
  setVolume(volume) {
    this.video.volume = Math.max(0, Math.min(1, volume));
  }
  
  setPlaybackRate(rate) {
    this.video.playbackRate = rate;
    this.state.playbackRate = rate;
    this.updateSpeedUI();
  }
  
  toggleFullscreen() {
    if (this.state.isFullscreen) {
      document.exitFullscreen();
    } else {
      this.container.requestFullscreen();
    }
  }
  
  toggleVolumeSlider() {
    this.state.isVolumeSliderVisible = !this.state.isVolumeSliderVisible;
    this.elements.volumeSlider.style.display = this.state.isVolumeSliderVisible ? 'flex' : 'none';
    this.hideOtherMenus(['volume']);
  }
  
  toggleEpisodeList() {
    this.state.isEpisodeListVisible = !this.state.isEpisodeListVisible;
    this.elements.episodeList.style.display = this.state.isEpisodeListVisible ? 'block' : 'none';
    this.hideOtherMenus(['episodes']);
  }
  
  toggleSubtitlesMenu() {
    this.state.isSubtitlesMenuVisible = !this.state.isSubtitlesMenuVisible;
    this.elements.subtitlesMenu.style.display = this.state.isSubtitlesMenuVisible ? 'flex' : 'none';
    this.hideOtherMenus(['subtitles']);
  }
  
  toggleSpeedMenu() {
    this.state.isSpeedMenuVisible = !this.state.isSpeedMenuVisible;
    this.elements.speedMenu.style.display = this.state.isSpeedMenuVisible ? 'block' : 'none';
    this.hideOtherMenus(['speed']);
  }
  
  hideOtherMenus(except = []) {
    const menus = {
      volume: this.elements.volumeSlider,
      episodes: this.elements.episodeList,
      subtitles: this.elements.subtitlesMenu,
      speed: this.elements.speedMenu
    };
    
    Object.keys(menus).forEach(key => {
      if (!except.includes(key)) {
        menus[key].style.display = 'none';
        this.state[`is${key.charAt(0).toUpperCase() + key.slice(1)}${key === 'episodes' ? 'ListVisible' : key === 'subtitles' ? 'MenuVisible' : key === 'speed' ? 'MenuVisible' : 'SliderVisible'}`] = false;
      }
    });
  }
  
  nextEpisode() {
    if (this.options.episodes.length > this.state.currentEpisode + 1) {
      this.state.currentEpisode++;
      this.loadEpisode(this.state.currentEpisode);
      this.options.onEpisodeChange(this.state.currentEpisode, this.options.episodes[this.state.currentEpisode]);
    }
  }
  
  loadEpisode(episodeIndex) {
    const episode = this.options.episodes[episodeIndex];
    if (episode) {
      this.video.src = episode.source;
      this.video.poster = episode.poster;
      this.updateEpisodeInfo(episode);
    }
  }
  
  handleProgressClick(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    const newTime = percentage * this.state.duration;
    this.video.currentTime = newTime;
  }
  
  handleKeyboard(e) {
    switch (e.code) {
      case 'Space':
        e.preventDefault();
        this.togglePlay();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        this.rewind(10);
        break;
      case 'ArrowRight':
        e.preventDefault();
        this.forward(10);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.setVolume(this.video.volume + 0.1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        this.setVolume(this.video.volume - 0.1);
        break;
      case 'KeyM':
        e.preventDefault();
        this.toggleMute();
        break;
      case 'KeyF':
        e.preventDefault();
        this.toggleFullscreen();
        break;
    }
  }
  
  updateUI() {
    this.updateProgress();
    this.updatePlayButton();
    this.updateVolumeUI();
    this.updateTimeDisplay();
  }
  
  updateProgress() {
    if (this.state.duration > 0) {
      const percentage = (this.state.currentTime / this.state.duration) * 100;
      this.elements.progressBar.style.width = `${percentage}%`;
      this.elements.progressHandle.style.left = `${percentage}%`;
    }
    this.options.onProgressChange(this.state);
  }
  
  updateBuffered() {
    if (this.video.buffered.length > 0 && this.state.duration > 0) {
      const bufferedEnd = this.video.buffered.end(this.video.buffered.length - 1);
      const percentage = (bufferedEnd / this.state.duration) * 100;
      this.elements.bufferedBar.style.width = `${percentage}%`;
    }
  }
  
  updatePlayButton() {
    const playButton = this.elements.playButton;
    const svg = playButton.querySelector('svg');
    
    if (this.state.isPlaying) {
      // Update to pause icon
      svg.innerHTML = `
        <rect x="14" y="4" width="6" height="35" fill="white"/>
        <rect x="26" y="4" width="6" height="35" fill="white"/>
      `;
    } else {
      // Update to play icon
      svg.innerHTML = `
        <path d="M30.5561 19.4165C32.1467 20.4272 32.1292 22.7546 30.5237 23.7413L3.88516 40.1123C2.18613 41.1565 9.82345e-07 39.934 9.33288e-07 37.9398L1.1418e-07 4.64164C6.47011e-08 2.63021 2.21994 1.41063 3.91761 2.4894L30.5561 19.4165Z" fill="white"/>
      `;
    }
  }
  
  updateVolumeUI() {
    const volumeFilled = this.container.querySelector('.volume-slider__filled');
    const volumeHandle = this.container.querySelector('.volume-slider__handle');
    
    if (volumeFilled && volumeHandle) {
      const percentage = this.video.muted ? 0 : this.state.volume * 100;
      volumeFilled.style.height = `${percentage * 0.8}px`; // 80px max height
      volumeHandle.style.bottom = `${percentage * 0.98}px`; // 98px max bottom
    }
    
    // Update volume button icon based on volume level
    this.updateVolumeIcon();
  }
  
  updateVolumeIcon() {
    const volumeButton = this.elements.volumeButton;
    const svg = volumeButton.querySelector('svg');
    
    if (this.video.muted || this.video.volume === 0) {
      // Muted icon
      svg.innerHTML = `
        <path d="M28.9324 0.388253C28.4963 0.199577 28.018 0.129996 27.5462 0.186611C27.0744 0.243226 26.6261 0.42401 26.247 0.710511L13.4104 10.8616H3.60834C2.8961 10.8616 2.21304 11.1446 1.70941 11.6482C1.20579 12.1518 0.922852 12.8349 0.922852 13.5471V29.66C0.922852 30.3723 1.20579 31.0553 1.70941 31.5589C2.21304 32.0626 2.8961 32.3455 3.60834 32.3455H13.4104L26.1127 42.4966C26.5852 42.8757 27.1719 43.0839 27.7777 43.0874C28.1788 43.0941 28.5754 43.0018 28.9324 42.8189C29.3894 42.6012 29.7756 42.2589 30.0464 41.8312C30.3173 41.4036 30.4617 40.9081 30.4632 40.402V2.80519C30.4617 2.29901 30.3173 1.80355 30.0464 1.37592C29.7756 0.948288 29.3894 0.605908 28.9324 0.388253ZM25.0922 34.8161L16.0153 27.5653C15.5428 27.1863 14.956 26.978 14.3503 26.9745H6.29382V16.2326H14.3503C14.956 16.2291 15.5428 16.0209 16.0153 15.6418L25.0922 8.39099V34.8161Z" fill="white"/>
        <line x1="35" y1="10" x2="45" y2="25" stroke="white" stroke-width="3"/>
        <line x1="45" y1="10" x2="35" y2="25" stroke="white" stroke-width="3"/>
      `;
    } else {
      // Volume icon with sound waves based on volume level
      const soundWaves = this.video.volume > 0.5 ? 3 : this.video.volume > 0.2 ? 2 : 1;
      svg.innerHTML = this.getVolumeIconPath(soundWaves);
    }
  }
  
  getVolumeIconPath(waves) {
    const baseSpeaker = `<path d="M28.9324 0.388253C28.4963 0.199577 28.018 0.129996 27.5462 0.186611C27.0744 0.243226 26.6261 0.42401 26.247 0.710511L13.4104 10.8616H3.60834C2.8961 10.8616 2.21304 11.1446 1.70941 11.6482C1.20579 12.1518 0.922852 12.8349 0.922852 13.5471V29.66C0.922852 30.3723 1.20579 31.0553 1.70941 31.5589C2.21304 32.0626 2.8961 32.3455 3.60834 32.3455H13.4104L26.1127 42.4966C26.5852 42.8757 27.1719 43.0839 27.7777 43.0874C28.1788 43.0941 28.5754 43.0018 28.9324 42.8189C29.3894 42.6012 29.7756 42.2589 30.0464 41.8312C30.3173 41.4036 30.4617 40.9081 30.4632 40.402V2.80519C30.4617 2.29901 30.3173 1.80355 30.0464 1.37592C29.7756 0.948288 29.3894 0.605908 28.9324 0.388253ZM25.0922 34.8161L16.0153 27.5653C15.5428 27.1863 14.956 26.978 14.3503 26.9745H6.29382V16.2326H14.3503C14.956 16.2291 15.5428 16.0209 16.0153 15.6418L25.0922 8.39099V34.8161Z" fill="white"/>`;
    
    const wavesPaths = [
      `<path d="M35 18C35 15 37 13 40 16C42 18 42 24 40 26C37 29 35 27 35 24" stroke="white" stroke-width="2" fill="none"/>`,
      `<path d="M35 15C35 12 37 10 42 14C45 17 45 27 42 30C37 34 35 32 35 27" stroke="white" stroke-width="2" fill="none"/>`,
      `<path d="M35 12C35 8 37 6 45 12C49 16 49 30 45 34C37 40 35 38 35 32" stroke="white" stroke-width="2" fill="none"/>`
    ];
    
    let result = baseSpeaker;
    for (let i = 0; i < waves; i++) {
      result += wavesPaths[i];
    }
    
    return result;
  }
  
  updateTimeDisplay() {
    const current = this.formatTime(this.state.currentTime);
    const duration = this.formatTime(this.state.duration);
    this.elements.timeDisplay.textContent = `${current} / ${duration}`;
  }
  
  updateSpeedUI() {
    const speedOptions = this.container.querySelectorAll('.playback-speed__option');
    const speedLabels = this.container.querySelectorAll('.playback-speed__label');
    
    speedOptions.forEach(option => {
      const speed = parseFloat(option.dataset.speed);
      if (speed === this.state.playbackRate) {
        option.classList.add('playback-speed__option--active');
      } else {
        option.classList.remove('playback-speed__option--active');
      }
    });
    
    speedLabels.forEach(label => {
      label.classList.remove('playback-speed__label--active');
      if (label.textContent.includes(`${this.state.playbackRate}x`)) {
        label.classList.add('playback-speed__label--active');
      }
    });
  }
  
  updateEpisodeInfo(episode) {
    const titleElement = this.container.querySelector('.player-controls__title');
    const episodeElement = this.container.querySelector('.player-controls__episode');
    const episodeNameElement = this.container.querySelector('.player-controls__episode-name');
    
    if (titleElement) titleElement.textContent = episode.showTitle || this.options.showTitle;
    if (episodeElement) episodeElement.textContent = episode.episode || `E${this.state.currentEpisode + 1}`;
    if (episodeNameElement) episodeNameElement.textContent = episode.title || `Episode ${this.state.currentEpisode + 1}`;
  }
  
  showControls() {
    this.state.showingControls = true;
    this.elements.controls.style.opacity = '1';
    this.elements.controls.style.transform = 'translateY(0)';
  }
  
  hideControls() {
    if (this.state.isPlaying) {
      this.state.showingControls = false;
      this.elements.controls.style.opacity = '0';
      this.elements.controls.style.transform = 'translateY(20px)';
    }
  }
  
  startControlsTimeout() {
    if (this.controlsTimeout) {
      clearTimeout(this.controlsTimeout);
    }
    this.controlsTimeout = setTimeout(() => {
      this.hideControls();
    }, 3000);
  }
  
  hideControlsDelayed() {
    if (this.controlsTimeout) {
      clearTimeout(this.controlsTimeout);
    }
    this.controlsTimeout = setTimeout(() => {
      this.hideControls();
    }, 1000);
  }
  
  handleVideoEnded() {
    this.state.isPlaying = false;
    this.updatePlayButton();
    
    // Auto-play next episode if available
    if (this.options.episodes.length > this.state.currentEpisode + 1) {
      // Show next episode preview
      this.showNextEpisodePreview();
    }
  }
  
  showNextEpisodePreview() {
    const nextEpisode = this.options.episodes[this.state.currentEpisode + 1];
    if (nextEpisode && this.elements.nextEpisode) {
      // Update next episode info
      const episodeNumber = this.elements.nextEpisode.querySelector('.next-episode__episode-number');
      const episodeName = this.elements.nextEpisode.querySelector('.next-episode__episode-name');
      const description = this.elements.nextEpisode.querySelector('.next-episode__description');
      
      if (episodeNumber) episodeNumber.textContent = nextEpisode.episode || (this.state.currentEpisode + 2);
      if (episodeName) episodeName.textContent = nextEpisode.title || `Episode ${this.state.currentEpisode + 2}`;
      if (description) description.textContent = nextEpisode.description || '';
      
      this.elements.nextEpisode.style.display = 'block';
      
      // Auto-hide after 10 seconds
      setTimeout(() => {
        this.elements.nextEpisode.style.display = 'none';
      }, 10000);
    }
  }
  
  formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }
  
  // Public API methods
  play() {
    return this.video.play();
  }
  
  pause() {
    this.video.pause();
  }
  
  seekTo(time) {
    this.video.currentTime = time;
  }
  
  getCurrentTime() {
    return this.video.currentTime;
  }
  
  getDuration() {
    return this.video.duration;
  }
  
  getVolume() {
    return this.video.volume;
  }
  
  isMuted() {
    return this.video.muted;
  }
  
  getPlaybackRate() {
    return this.video.playbackRate;
  }
  
  isPlaying() {
    return !this.video.paused && !this.video.ended && this.video.readyState > 2;
  }
  
  destroy() {
    // Clean up event listeners and intervals
    if (this.progressUpdateInterval) {
      clearInterval(this.progressUpdateInterval);
    }
    if (this.controlsTimeout) {
      clearTimeout(this.controlsTimeout);
    }
    
    // Remove video element
    if (this.video && this.video.parentNode) {
      this.video.parentNode.removeChild(this.video);
    }
    
    // Clear container
    this.container.innerHTML = '';
  }
}

// Utility functions for video player integration
const VideoPlayerUtils = {
  // Create player with common Netflix-style options
  createNetflixPlayer(container, options = {}) {
    return new StreamYouVideoPlayer(container, {
      showProgressPreview: true,
      showVolumeSlider: true,
      showEpisodeList: true,
      showSubtitles: true,
      showPlaybackSpeed: true,
      ...options
    });
  },
  
  // Batch create multiple players
  createMultiplePlayers(containers, options = {}) {
    const players = [];
    containers.forEach((container, index) => {
      const playerOptions = Array.isArray(options) ? options[index] : options;
      players.push(new StreamYouVideoPlayer(container, playerOptions));
    });
    return players;
  },
  
  // Format time for display
  formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  },
  
  // Generate episode data structure
  generateEpisodeData(showTitle, episodeCount) {
    const episodes = [];
    for (let i = 1; i <= episodeCount; i++) {
      episodes.push({
        episode: `E${i}`,
        title: `Episode ${i}`,
        showTitle: showTitle,
        description: `Description for episode ${i} of ${showTitle}.`,
        source: `https://example.com/episodes/${showTitle.toLowerCase().replace(' ', '-')}/episode-${i}.mp4`,
        poster: `https://example.com/posters/${showTitle.toLowerCase().replace(' ', '-')}/episode-${i}.jpg`,
        duration: 2700 + (Math.random() * 900) // 45-60 minutes
      });
    }
    return episodes;
  }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { StreamYouVideoPlayer, VideoPlayerUtils };
} else if (typeof window !== 'undefined') {
  window.StreamYouVideoPlayer = StreamYouVideoPlayer;
  window.VideoPlayerUtils = VideoPlayerUtils;
}