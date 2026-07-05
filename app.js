/* ==========================================================================
   AETHERWEATHER LOGIC — PREMIUM INTERACTIVE IMPLEMENTATION
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // App State
  const state = {
    lat: null,
    lon: null,
    cityName: 'London',
    countryName: 'United Kingdom',
    unit: 'celsius', // 'celsius' or 'fahrenheit'
    weatherData: null,
    aqiData: null,
    recentSearches: JSON.parse(localStorage.getItem('aether_recent_searches')) || [
      { name: 'London', country: 'United Kingdom', lat: 51.5085, lon: -0.1257 },
      { name: 'Tokyo', country: 'Japan', lat: 35.6895, lon: 139.6917 },
      { name: 'New York', country: 'United States', lat: 40.7128, lon: -74.006 }
    ],
    searchTimeout: null,
    currentTheme: 'clear-day',
    chartInstance: null
  };

  // DOM Elements
  const dom = {
    loader: document.getElementById('app-loader'),
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    geoBtn: document.getElementById('geo-btn'),
    suggestionsDropdown: document.getElementById('suggestions-dropdown'),
    unitToggleBtn: document.getElementById('unit-toggle-btn'),
    unitC: document.getElementById('unit-c'),
    unitF: document.getElementById('unit-f'),
    recentChips: document.getElementById('recent-chips'),
    recentContainer: document.getElementById('recent-searches-container'),
    errorBanner: document.getElementById('error-banner'),
    errorMessage: document.getElementById('error-message'),
    closeErrorBtn: document.getElementById('close-error-btn'),
    
    // Current Weather
    weatherLocation: document.getElementById('weather-location'),
    weatherDate: document.getElementById('weather-date'),
    weatherConditionBadge: document.getElementById('weather-condition-badge'),
    weatherTemp: document.getElementById('weather-temp'),
    weatherFeelsLike: document.getElementById('weather-feels-like'),
    weatherLargeIcon: document.getElementById('weather-large-icon'),
    weatherHigh: document.getElementById('weather-high'),
    weatherLow: document.getElementById('weather-low'),
    weatherDescription: document.getElementById('weather-description'),

    // AQI Card
    aqiStatusBadge: document.getElementById('aqi-status-badge'),
    aqiValue: document.getElementById('aqi-value'),
    aqiPm25: document.getElementById('aqi-pm25'),
    aqiPm10: document.getElementById('aqi-pm10'),
    aqiNo2: document.getElementById('aqi-no2'),
    aqiO3: document.getElementById('aqi-o3'),
    barPm25: document.getElementById('bar-pm25'),
    barPm10: document.getElementById('bar-pm10'),
    barNo2: document.getElementById('bar-no2'),
    barO3: document.getElementById('bar-o3'),

    // Highlight Dials
    windNeedle: document.getElementById('wind-needle'),
    windSpeed: document.getElementById('wind-speed'),
    windSpeedUnit: document.getElementById('wind-speed-unit'),
    windDirectionText: document.getElementById('wind-direction-text'),
    humidityRing: document.getElementById('humidity-ring'),
    humidityValue: document.getElementById('humidity-value'),
    humidityDescriptor: document.getElementById('humidity-descriptor'),
    uvValue: document.getElementById('uv-value'),
    uvLevel: document.getElementById('uv-level'),
    uvThumb: document.getElementById('uv-thumb'),
    uvRecommendation: document.getElementById('uv-recommendation'),
    sunArcProgress: document.getElementById('sun-arc-progress'),
    sunArcDot: document.getElementById('sun-arc-dot'),
    sunriseTime: document.getElementById('sunrise-time'),
    sunsetTime: document.getElementById('sunset-time'),
    pressureValue: document.getElementById('pressure-value'),
    pressureDescriptor: document.getElementById('pressure-descriptor'),
    visibilityValue: document.getElementById('visibility-value'),
    visibilityUnit: document.getElementById('visibility-unit'),
    visibilityDescriptor: document.getElementById('visibility-descriptor'),

    // Lists
    hourlyScrollContainer: document.getElementById('hourly-scroll-container'),
    weeklyForecastList: document.getElementById('weekly-forecast-list'),
    
    // Canvas Background
    canvas: document.getElementById('weather-canvas')
  };

  /* ==========================================================================
     WEATHER CODE MAPPER (WMO CODES)
     ========================================================================== */
  const weatherCodeMap = {
    0: { text: 'Clear Sky', icon: 'sun', theme: 'clear-day', nightTheme: 'clear-night', description: 'Mainly sunny and clear conditions.' },
    1: { text: 'Mainly Clear', icon: 'cloud-sun', theme: 'clear-day', nightTheme: 'clear-night', description: 'A few clouds drifting by.' },
    2: { text: 'Partly Cloudy', icon: 'cloud-sun', theme: 'cloudy', nightTheme: 'cloudy', description: 'Mix of sun and clouds.' },
    3: { text: 'Overcast', icon: 'cloud', theme: 'cloudy', nightTheme: 'cloudy', description: 'Grey, overcast skies.' },
    45: { text: 'Foggy', icon: 'cloud-fog', theme: 'cloudy', nightTheme: 'cloudy', description: 'Visibility reduced due to fog.' },
    48: { text: 'Depositing Rime Fog', icon: 'cloud-fog', theme: 'cloudy', nightTheme: 'cloudy', description: 'Icy fog conditions.' },
    51: { text: 'Light Drizzle', icon: 'cloud-drizzle', theme: 'rainy', nightTheme: 'rainy', description: 'Light, steady drizzle.' },
    53: { text: 'Moderate Drizzle', icon: 'cloud-drizzle', theme: 'rainy', nightTheme: 'rainy', description: 'Steady drizzle falling.' },
    55: { text: 'Dense Drizzle', icon: 'cloud-drizzle', theme: 'rainy', nightTheme: 'rainy', description: 'Thick drizzle limiting visibility.' },
    56: { text: 'Light Freezing Drizzle', icon: 'cloud-snow', theme: 'snowy', nightTheme: 'snowy', description: 'Very cold, icy drizzle.' },
    57: { text: 'Dense Freezing Drizzle', icon: 'cloud-snow', theme: 'snowy', nightTheme: 'snowy', description: 'Dense freezing drizzle.' },
    61: { text: 'Light Rain', icon: 'cloud-rain', theme: 'rainy', nightTheme: 'rainy', description: 'Soft, light rain showers.' },
    63: { text: 'Moderate Rain', icon: 'cloud-rain', theme: 'rainy', nightTheme: 'rainy', description: 'Regular steady rainfall.' },
    65: { text: 'Heavy Rain', icon: 'cloud-rain', theme: 'rainy', nightTheme: 'rainy', description: 'Heavy pouring rainfall.' },
    66: { text: 'Light Freezing Rain', icon: 'cloud-snow', theme: 'snowy', nightTheme: 'snowy', description: 'Icy cold freezing rain.' },
    67: { text: 'Heavy Freezing Rain', icon: 'cloud-snow', theme: 'snowy', nightTheme: 'snowy', description: 'Dangerous freezing downpour.' },
    71: { text: 'Light Snow', icon: 'snowflake', theme: 'snowy', nightTheme: 'snowy', description: 'Light snow flurries.' },
    73: { text: 'Moderate Snow', icon: 'snowflake', theme: 'snowy', nightTheme: 'snowy', description: 'Steady snow accumulation.' },
    75: { text: 'Heavy Snow', icon: 'snowflake', theme: 'snowy', nightTheme: 'snowy', description: 'Heavy snow storm conditions.' },
    77: { text: 'Snow Grains', icon: 'snowflake', theme: 'snowy', nightTheme: 'snowy', description: 'Tiny icy snow grains.' },
    80: { text: 'Light Rain Showers', icon: 'cloud-rain', theme: 'rainy', nightTheme: 'rainy', description: 'Scattered rain showers.' },
    81: { text: 'Moderate Rain Showers', icon: 'cloud-rain', theme: 'rainy', nightTheme: 'rainy', description: 'Passing rain showers.' },
    82: { text: 'Violent Rain Showers', icon: 'cloud-rain', theme: 'rainy', nightTheme: 'rainy', description: 'Violent rain showers.' },
    85: { text: 'Light Snow Showers', icon: 'cloud-snow', theme: 'snowy', nightTheme: 'snowy', description: 'Sudden light snow showers.' },
    86: { text: 'Heavy Snow Showers', icon: 'cloud-snow', theme: 'snowy', nightTheme: 'snowy', description: 'Sudden heavy snow showers.' },
    95: { text: 'Thunderstorm', icon: 'cloud-lightning', theme: 'storm', nightTheme: 'storm', description: 'Active thunderstorm present.' },
    96: { text: 'Thunderstorm with Hail', icon: 'cloud-lightning', theme: 'storm', nightTheme: 'storm', description: 'Storm active with heavy hail.' },
    99: { text: 'Heavy Thunderstorm with Hail', icon: 'cloud-lightning', theme: 'storm', nightTheme: 'storm', description: 'Violent thunderstorm with hail.' }
  };

  function getWeatherDetails(code, isDay) {
    const defaultData = { text: 'Unknown', icon: 'cloud', theme: 'cloudy', nightTheme: 'cloudy', description: 'Weather info unavailable.' };
    const mapped = weatherCodeMap[code] || defaultData;
    
    // Choose theme based on day/night status
    const currentTheme = isDay === 0 && mapped.nightTheme ? mapped.nightTheme : mapped.theme;
    
    // Adjust icons for night if applicable
    let iconName = mapped.icon;
    if (isDay === 0) {
      if (iconName === 'sun') iconName = 'moon';
      if (iconName === 'cloud-sun') iconName = 'cloud-moon';
    }
    
    return {
      text: mapped.text,
      icon: iconName,
      theme: currentTheme,
      description: mapped.description
    };
  }

  /* ==========================================================================
     CANVAS PARTICLE ENGINE
     ========================================================================== */
  const canvasEngine = {
    ctx: dom.canvas.getContext('2d'),
    particles: [],
    animationId: null,
    theme: 'clear-day',
    
    init() {
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.loop();
    },
    
    resize() {
      dom.canvas.width = window.innerWidth;
      dom.canvas.height = window.innerHeight;
    },
    
    setTheme(theme) {
      if (this.theme === theme) return;
      this.theme = theme;
      this.particles = []; // Clear existing particle states
      
      // Spawn initial particles based on weather types
      let spawnCount = 0;
      if (theme === 'clear-day') spawnCount = 20;
      else if (theme === 'clear-night') spawnCount = 80;
      else if (theme === 'cloudy') spawnCount = 5;
      else if (theme === 'rainy') spawnCount = 100;
      else if (theme === 'snowy') spawnCount = 60;
      else if (theme === 'storm') spawnCount = 120;
      
      for (let i = 0; i < spawnCount; i++) {
        this.particles.push(this.createParticle(true));
      }
    },
    
    createParticle(randomY = false) {
      const w = dom.canvas.width;
      const h = dom.canvas.height;
      const yVal = randomY ? Math.random() * h : -20;
      
      switch (this.theme) {
        case 'clear-day': // Warm sunbeam specs
          return {
            x: Math.random() * w,
            y: yVal,
            r: Math.random() * 2 + 1,
            speedY: Math.random() * 0.4 + 0.1,
            speedX: Math.random() * 0.4 - 0.2,
            opacity: Math.random() * 0.3 + 0.1,
            pulse: Math.random() * 0.02
          };
          
        case 'clear-night': // Twinkling starry elements
          return {
            x: Math.random() * w,
            y: Math.random() * h,
            r: Math.random() * 1.5 + 0.5,
            opacity: Math.random() * 0.8 + 0.2,
            twinkleSpeed: Math.random() * 0.03 + 0.005,
            phase: Math.random() * Math.PI
          };
          
        case 'cloudy': // Drifting vector mist spheres
          return {
            x: Math.random() * (w + 400) - 200,
            y: Math.random() * h * 0.6,
            r: Math.random() * 120 + 80,
            speedX: Math.random() * 0.2 + 0.05,
            opacity: Math.random() * 0.06 + 0.02
          };
          
        case 'rainy': // Falling rain drops
        case 'storm':
          return {
            x: Math.random() * w,
            y: yVal,
            length: Math.random() * 15 + 10,
            speedY: Math.random() * 8 + 12,
            speedX: -2 - Math.random() * 2, // Falling at an angle
            width: Math.random() * 1 + 0.5,
            opacity: Math.random() * 0.25 + 0.15,
            splash: false,
            splashR: 0,
            splashMaxR: Math.random() * 8 + 4
          };
          
        case 'snowy': // Drifting snowflakes
          return {
            x: Math.random() * w,
            y: yVal,
            r: Math.random() * 3 + 1,
            speedY: Math.random() * 1 + 0.5,
            speedX: Math.random() * 1 - 0.5,
            swing: Math.random() * 0.02,
            swingRange: Math.random() * 20 + 10,
            swingPhase: Math.random() * Math.PI,
            opacity: Math.random() * 0.6 + 0.2
          };
          
        default:
          return {};
      }
    },
    
    updateAndDraw() {
      const ctx = this.ctx;
      const w = dom.canvas.width;
      const h = dom.canvas.height;
      
      ctx.clearRect(0, 0, w, h);
      
      // Additional storm lightning effect
      if (this.theme === 'storm' && Math.random() < 0.004) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillRect(0, 0, w, h);
      }
      
      for (let i = 0; i < this.particles.length; i++) {
        let p = this.particles[i];
        
        switch (this.theme) {
          case 'clear-day':
            p.y += p.speedY;
            p.x += p.speedX;
            p.opacity += Math.sin(Date.now() * p.pulse) * 0.005;
            p.opacity = Math.max(0.05, Math.min(0.4, p.opacity));
            
            ctx.fillStyle = `rgba(255, 223, 130, ${p.opacity})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            
            if (p.y > h || p.x < 0 || p.x > w) {
              this.particles[i] = this.createParticle(false);
            }
            break;
            
          case 'clear-night':
            p.phase += p.twinkleSpeed;
            const currentOpacity = Math.max(0.1, Math.min(1.0, p.opacity * Math.abs(Math.sin(p.phase))));
            ctx.fillStyle = `rgba(255, 255, 255, ${currentOpacity})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            break;
            
          case 'cloudy':
            p.x += p.speedX;
            ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            
            if (p.x - p.r > w) {
              p.x = -p.r;
              p.y = Math.random() * h * 0.6;
            }
            break;
            
          case 'rainy':
          case 'storm':
            if (p.splash) {
              p.splashR += 0.5;
              ctx.strokeStyle = `rgba(174, 219, 240, ${1 - p.splashR / p.splashMaxR})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.ellipse(p.x, p.y, p.splashR, p.splashR * 0.4, 0, 0, Math.PI * 2);
              ctx.stroke();
              
              if (p.splashR >= p.splashMaxR) {
                this.particles[i] = this.createParticle(false);
              }
            } else {
              p.y += p.speedY;
              p.x += p.speedX;
              
              ctx.strokeStyle = `rgba(156, 187, 212, ${p.opacity})`;
              ctx.lineWidth = p.width;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p.x + p.speedX * 0.5, p.y + p.length);
              ctx.stroke();
              
              // Bottom boundary collision for splash representation
              const groundOffset = h - 20;
              if (p.y >= groundOffset + Math.random() * 20) {
                p.splash = true;
                p.y = groundOffset + Math.random() * 20;
              }
              if (p.x < -10) {
                this.particles[i] = this.createParticle(false);
              }
            }
            break;
            
          case 'snowy':
            p.swingPhase += p.swing;
            p.y += p.speedY;
            p.x += p.speedX + Math.sin(p.swingPhase) * 0.4;
            
            ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            
            if (p.y > h || p.x < -10 || p.x > w + 10) {
              this.particles[i] = this.createParticle(false);
            }
            break;
        }
      }
    },
    
    loop() {
      this.updateAndDraw();
      this.animationId = requestAnimationFrame(() => this.loop());
    }
  };

  /* ==========================================================================
     API CLIENT ACTIONS
     ========================================================================== */

  // Debounced Auto-complete suggestion listener
  dom.searchInput.addEventListener('input', (e) => {
    const value = e.target.value.trim();
    if (value.length > 0) {
      dom.clearSearchBtn.classList.remove('hidden');
    } else {
      dom.clearSearchBtn.classList.add('hidden');
    }

    clearTimeout(state.searchTimeout);
    if (value.length < 2) {
      dom.suggestionsDropdown.classList.add('hidden');
      return;
    }

    state.searchTimeout = setTimeout(() => {
      fetchCitySuggestions(value);
    }, 450);
  });

  // Handle direct Enter submission on search field
  dom.searchInput.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
      const value = dom.searchInput.value.trim();
      if (value.length < 2) return;
      
      clearTimeout(state.searchTimeout);
      dom.suggestionsDropdown.classList.add('hidden');
      
      try {
        dom.loader.classList.remove('hidden');
        const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(value)}&count=1&language=en&format=json`);
        if (!res.ok) throw new Error('Geocoding error');
        const data = await res.json();
        
        if (data.results && data.results.length > 0) {
          const city = data.results[0];
          state.cityName = city.name;
          state.countryName = city.country || '';
          state.lat = city.latitude;
          state.lon = city.longitude;
          dom.searchInput.value = '';
          dom.clearSearchBtn.classList.add('hidden');
          
          saveRecentSearch(city.name, city.country, city.latitude, city.longitude);
          await loadDashboardData();
        } else {
          showError(`No locations found matching "${value}"`);
        }
      } catch (err) {
        showError('Geocoding search failed. Please try again.');
      } finally {
        dom.loader.classList.add('hidden');
      }
    }
  });

  dom.clearSearchBtn.addEventListener('click', () => {
    dom.searchInput.value = '';
    dom.clearSearchBtn.classList.add('hidden');
    dom.suggestionsDropdown.classList.add('hidden');
    dom.searchInput.focus();
  });

  // Closes suggestion popup when clicking outside
  document.addEventListener('click', (e) => {
    if (!dom.searchInput.contains(e.target) && !dom.suggestionsDropdown.contains(e.target)) {
      dom.suggestionsDropdown.classList.add('hidden');
    }
  });

  async function fetchCitySuggestions(query) {
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`);
      if (!res.ok) throw new Error('Geocoding error');
      const data = await res.json();
      
      if (!data.results || data.results.length === 0) {
        dom.suggestionsDropdown.classList.add('hidden');
        return;
      }
      
      renderSuggestions(data.results);
    } catch (err) {
      console.warn('Unable to get autocompletes', err);
    }
  }

  function renderSuggestions(results) {
    dom.suggestionsDropdown.innerHTML = '';
    results.forEach(city => {
      const item = document.createElement('div');
      item.className = 'suggestion-item';
      
      const details = `${city.admin1 ? city.admin1 + ', ' : ''}${city.country || ''}`;
      item.innerHTML = `
        <i data-lucide="map-pin"></i>
        <div class="suggestion-info">
          <div class="suggestion-name">${city.name}</div>
          <div class="suggestion-country">${details}</div>
        </div>
      `;
      
      item.addEventListener('click', () => {
        state.cityName = city.name;
        state.countryName = city.country || '';
        state.lat = city.latitude;
        state.lon = city.longitude;
        dom.suggestionsDropdown.classList.add('hidden');
        dom.searchInput.value = '';
        dom.clearSearchBtn.classList.add('hidden');
        
        // Cache this query
        saveRecentSearch(city.name, city.country, city.latitude, city.longitude);
        loadDashboardData();
      });
      
      dom.suggestionsDropdown.appendChild(item);
    });
    
    dom.suggestionsDropdown.classList.remove('hidden');
    lucide.createIcons();
  }

  function saveRecentSearch(name, country, lat, lon) {
    // Filter duplicates
    state.recentSearches = state.recentSearches.filter(
      item => !(item.name.toLowerCase() === name.toLowerCase() && item.country.toLowerCase() === country.toLowerCase())
    );
    
    // Add to top and slice to keep top 5
    state.recentSearches.unshift({ name, country, lat, lon });
    state.recentSearches = state.recentSearches.slice(0, 5);
    
    localStorage.setItem('aether_recent_searches', JSON.stringify(state.recentSearches));
    renderRecentSearches();
  }

  function renderRecentSearches() {
    dom.recentChips.innerHTML = '';
    if (state.recentSearches.length === 0) {
      dom.recentContainer.classList.add('hidden');
      return;
    }
    
    state.recentSearches.forEach(search => {
      const chip = document.createElement('div');
      chip.className = 'chip';
      chip.innerHTML = `
        <i data-lucide="clock"></i>
        <span>${search.name}</span>
      `;
      
      chip.addEventListener('click', () => {
        state.cityName = search.name;
        state.countryName = search.country;
        state.lat = search.lat;
        state.lon = search.lon;
        loadDashboardData();
      });
      dom.recentChips.appendChild(chip);
    });
    
    dom.recentContainer.classList.remove('hidden');
    lucide.createIcons();
  }

  /* ==========================================================================
     GEOLOCATION TRIGGERS
     ========================================================================== */
  dom.geoBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showError('Geolocation is not supported by your browser.');
      return;
    }
    
    dom.loader.classList.remove('hidden');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        state.lat = pos.coords.latitude;
        state.lon = pos.coords.longitude;
        
        // Reverse geocode to find city names
        await reverseGeocode(state.lat, state.lon);
        loadDashboardData();
      },
      (err) => {
        dom.loader.classList.add('hidden');
        let msg = 'Failed to locate you.';
        if (err.code === 1) msg = 'Location access denied. Please search manually.';
        else if (err.code === 2) msg = 'Location unavailable. Please check connectivity.';
        showError(msg);
      },
      { timeout: 8000 }
    );
  });

  async function reverseGeocode(lat, lon) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=en`);
      if (!res.ok) throw new Error('OSM Reverse lookup failed');
      const data = await res.json();
      
      const city = data.address.city || data.address.town || data.address.village || data.address.suburb || 'My Location';
      const country = data.address.country || '';
      
      state.cityName = city;
      state.countryName = country;
      
      saveRecentSearch(city, country, lat, lon);
    } catch (err) {
      console.warn('Failed to reverse locate, falling back to label default', err);
      state.cityName = 'Current Location';
      state.countryName = '';
    }
  }

  /* ==========================================================================
     LOAD WEATHER AND AIR QUALITY DATA
     ========================================================================== */
  async function loadDashboardData() {
    dom.loader.classList.remove('hidden');
    dom.errorBanner.classList.add('hidden');
    
    try {
      await Promise.all([
        fetchWeatherForecast(),
        fetchAirQuality()
      ]);
      
      renderDashboard();
    } catch (err) {
      console.error(err);
      showError('Unable to update weather details. Please try again later.');
    } finally {
      dom.loader.classList.add('hidden');
    }
  }

  async function fetchWeatherForecast() {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${state.lat}&longitude=${state.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,uv_index&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&timezone=auto`;
    const res = await fetch(weatherUrl);
    if (!res.ok) throw new Error('Forecast API failed');
    state.weatherData = await res.json();
  }

  async function fetchAirQuality() {
    const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${state.lat}&longitude=${state.lon}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone`;
    const res = await fetch(aqiUrl);
    if (!res.ok) throw new Error('Air quality API failed');
    state.aqiData = await res.json();
  }

  function showError(msg) {
    dom.errorMessage.innerText = msg;
    dom.errorBanner.classList.remove('hidden');
  }

  dom.closeErrorBtn.addEventListener('click', () => {
    dom.errorBanner.classList.add('hidden');
  });

  /* ==========================================================================
     UNITS MANAGEMENTS (°C / °F)
     ========================================================================== */
  dom.unitToggleBtn.addEventListener('click', () => {
    const isCelsius = state.unit === 'celsius';
    state.unit = isCelsius ? 'fahrenheit' : 'celsius';
    
    if (state.unit === 'celsius') {
      dom.unitToggleBtn.classList.remove('fahrenheit');
      dom.unitC.classList.add('active');
      dom.unitF.classList.remove('active');
    } else {
      dom.unitToggleBtn.classList.add('fahrenheit');
      dom.unitC.classList.remove('active');
      dom.unitF.classList.add('active');
    }
    
    if (state.weatherData) {
      renderCurrentWeather();
      renderHighlights();
      renderHourlyForecast();
      renderWeeklyForecast();
    }
  });

  function toDisplayTemp(valCelsius) {
    if (state.unit === 'celsius') {
      return Math.round(valCelsius);
    } else {
      return Math.round((valCelsius * 9/5) + 32);
    }
  }

  /* ==========================================================================
     RENDER FUNCTIONS
     ========================================================================== */
  function renderDashboard() {
    renderCurrentWeather();
    renderAirQuality();
    renderHighlights();
    renderHourlyForecast();
    renderWeeklyForecast();
    renderRecentSearches();
  }

  function renderCurrentWeather() {
    const cur = state.weatherData.current;
    const details = getWeatherDetails(cur.weather_code, cur.is_day);
    
    // Set dynamic theme class on body
    document.body.className = `theme-${details.theme}`;
    canvasEngine.setTheme(details.theme);
    
    dom.weatherLocation.innerHTML = `${state.cityName} <span class="muted-text font-small">${state.countryName}</span>`;
    
    // Date formatting using timezones if provided, or fallback
    const currentDate = new Date();
    let options = { weekday: 'long', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    if (state.weatherData.timezone) {
      options.timeZone = state.weatherData.timezone;
    }
    dom.weatherDate.innerText = currentDate.toLocaleDateString('en-US', options);
    
    dom.weatherConditionBadge.innerText = details.text;
    dom.weatherTemp.innerText = toDisplayTemp(cur.temperature_2m);
    dom.weatherFeelsLike.innerText = `${toDisplayTemp(cur.apparent_temperature)}°`;
    dom.weatherDescription.innerText = details.description;
    
    // Low High from daily index 0
    const daily = state.weatherData.daily;
    dom.weatherHigh.innerText = `${toDisplayTemp(daily.temperature_2m_max[0])}°`;
    dom.weatherLow.innerText = `${toDisplayTemp(daily.temperature_2m_min[0])}°`;
    
    // Icon
    dom.weatherLargeIcon.innerHTML = `<i data-lucide="${details.icon}" class="animated-icon"></i>`;
    lucide.createIcons();
  }

  function renderAirQuality() {
    if (!state.aqiData || !state.aqiData.current) return;
    const cur = state.aqiData.current;
    
    const aqi = Math.round(cur.us_aqi);
    dom.aqiValue.innerText = aqi;
    
    // Assessment parameters
    let levelClass = 'aqi-lvl-1';
    let levelText = 'Good';
    
    if (aqi > 50 && aqi <= 100) {
      levelClass = 'aqi-lvl-2';
      levelText = 'Moderate';
    } else if (aqi > 100 && aqi <= 150) {
      levelClass = 'aqi-lvl-3';
      levelText = 'Unhealthy for Sensitive Groups';
    } else if (aqi > 150 && aqi <= 200) {
      levelClass = 'aqi-lvl-4';
      levelText = 'Unhealthy';
    } else if (aqi > 200) {
      levelClass = 'aqi-lvl-5';
      levelText = 'Very Unhealthy';
    }
    
    dom.aqiStatusBadge.className = `aqi-badge ${levelClass}`;
    dom.aqiStatusBadge.innerText = levelText;
    
    dom.aqiPm25.innerText = `${cur.pm2_5.toFixed(1)} µg/m³`;
    dom.aqiPm10.innerText = `${cur.pm10.toFixed(1)} µg/m³`;
    dom.aqiNo2.innerText = `${cur.nitrogen_dioxide.toFixed(1)} µg/m³`;
    dom.aqiO3.innerText = `${cur.ozone.toFixed(1)} µg/m³`;
    
    // Safe standard thresholds: PM2.5 = 55, PM10 = 150, NO2 = 100, O3 = 100
    dom.barPm25.style.width = `${Math.min(100, (cur.pm2_5 / 55) * 100)}%`;
    dom.barPm10.style.width = `${Math.min(100, (cur.pm10 / 150) * 100)}%`;
    dom.barNo2.style.width = `${Math.min(100, (cur.nitrogen_dioxide / 100) * 100)}%`;
    dom.barO3.style.width = `${Math.min(100, (cur.ozone / 100) * 100)}%`;
  }

  function renderHighlights() {
    const cur = state.weatherData.current;
    const daily = state.weatherData.daily;
    
    // 1. Wind Needle & Stats
    dom.windNeedle.style.transform = `translate(-50%, -50%) rotate(${cur.wind_direction_10m}deg)`;
    dom.windSpeed.innerText = Math.round(cur.wind_speed_10m);
    dom.windDirectionText.innerText = `Direction: ${Math.round(cur.wind_direction_10m)}°`;
    
    // 2. Humidity Progress Ring
    const hum = cur.relative_humidity_2m;
    dom.humidityValue.innerText = hum;
    
    // Dash Offset: full circumference is 314.15 (pi * d = 2 * pi * 50 = 314.15)
    const offset = 314.15 - (hum / 100) * 314.15;
    dom.humidityRing.style.strokeDashoffset = offset;
    
    let humDesc = 'Comfortable moisture levels.';
    if (hum < 30) humDesc = 'Dry atmospheric conditions.';
    else if (hum > 70) humDesc = 'Sticky, humid atmosphere.';
    dom.humidityDescriptor.innerText = humDesc;
    
    // 3. UV Index Gauge
    const uv = cur.uv_index;
    dom.uvValue.innerText = uv.toFixed(1);
    
    let uvLvl = 'Low';
    let uvDesc = 'No protection needed. Safe outdoors.';
    if (uv >= 3 && uv < 6) {
      uvLvl = 'Moderate';
      uvDesc = 'Wear sunscreen and seek shade during midday.';
    } else if (uv >= 6 && uv < 8) {
      uvLvl = 'High';
      uvDesc = 'Apply SPF 30+, wear hats, and sunglasses.';
    } else if (uv >= 8 && uv < 11) {
      uvLvl = 'Very High';
      uvDesc = 'Reduce outdoor exposure between 11 AM - 4 PM.';
    } else if (uv >= 11) {
      uvLvl = 'Extreme';
      uvDesc = 'Take full precautions, minimize direct sun exposure.';
    }
    
    dom.uvLevel.innerText = uvLvl;
    dom.uvRecommendation.innerText = uvDesc;
    
    // Slide range is 0 to 12. Position thumb proportionally
    const uvPercent = Math.min(100, (uv / 12) * 100);
    dom.uvThumb.style.left = `${uvPercent}%`;
    
    // 4. Sunrise & Sunset Solar Arc
    const sunriseStr = daily.sunrise[0];
    const sunsetStr = daily.sunset[0];
    
    const formatTime = (isoString) => {
      if (!isoString) return '--:--';
      const parts = isoString.split('T');
      if (parts.length < 2) return '--:--';
      return parts[1].slice(0, 5); // Return HH:MM directly
    };
    
    dom.sunriseTime.innerText = formatTime(sunriseStr);
    dom.sunsetTime.innerText = formatTime(sunsetStr);
    
    // Draw the solar position progress dot along path using timezone-aligned minute arithmetic
    if (sunriseStr && sunsetStr) {
      const sunriseTimeVal = formatTime(sunriseStr);
      const sunsetTimeVal = formatTime(sunsetStr);
      
      const [srHour, srMin] = sunriseTimeVal.split(':').map(Number);
      const [ssHour, ssMin] = sunsetTimeVal.split(':').map(Number);
      
      const sunriseMin = srHour * 60 + srMin;
      const sunsetMin = ssHour * 60 + ssMin;
      const totalDayMinutes = sunsetMin - sunriseMin;
      
      let cityTimeStr = new Date().toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      });
      if (state.weatherData.timezone) {
        cityTimeStr = new Date().toLocaleTimeString('en-US', {
          timeZone: state.weatherData.timezone,
          hour12: false,
          hour: '2-digit',
          minute: '2-digit'
        });
      }
      
      const [cHour, cMin] = cityTimeStr.split(':').map(Number);
      const currentMin = cHour * 60 + cMin;
      
      let dayProgress = 0;
      if (currentMin > sunriseMin && currentMin < sunsetMin) {
        dayProgress = (currentMin - sunriseMin) / totalDayMinutes;
      } else if (currentMin >= sunsetMin) {
        dayProgress = 1;
      }
      
      // Arc path offset: circumference is roughly 125
      const arcOffset = 125 - (dayProgress * 125);
      dom.sunArcProgress.style.strokeDashoffset = arcOffset;
      
      // Arc coords calculation
      const angle = Math.PI * dayProgress;
      const dotX = 50 - 40 * Math.cos(angle);
      const dotY = 45 - 40 * Math.sin(angle);
      
      dom.sunArcDot.setAttribute('cx', dotX);
      dom.sunArcDot.setAttribute('cy', dotY);
    }
    
    // 5. Pressure & Visibility
    dom.pressureValue.innerText = Math.round(cur.pressure_msl);
    let pressDesc = 'Standard pressure readings.';
    if (cur.pressure_msl < 1009) pressDesc = 'Low pressure: possible storm fronts.';
    else if (cur.pressure_msl > 1022) pressDesc = 'High pressure: stable clear weather.';
    dom.pressureDescriptor.innerText = pressDesc;
    
    // Visibility: Open-Meteo current API does not return visibility in current parameters directly,
    // so we approximate based on humidity/weather conditions, OR default to typical clear values (10km).
    // Let's use clean calculations: visibility is lower if humidity is high or if raining
    let vis = 10.0;
    if (cur.relative_humidity_2m > 90) vis = 4.5;
    if (cur.weather_code >= 51 && cur.weather_code <= 67) vis = 7.0;
    if (cur.weather_code >= 45 && cur.weather_code <= 48) vis = 1.2; // Fog
    
    dom.visibilityValue.innerText = vis.toFixed(1);
    
    let visDesc = 'Excellent clear horizon vision.';
    if (vis < 2) visDesc = 'Dense visibility warning.';
    else if (vis < 8) visDesc = 'Moderate mist/fog haze.';
    dom.visibilityDescriptor.innerText = visDesc;
  }

  function renderHourlyForecast() {
    const hourly = state.weatherData.hourly;
    dom.hourlyScrollContainer.innerHTML = '';
    
    // Find index of current hour in forecast array
    const now = new Date();
    const currentHourStr = now.toISOString().slice(0, 13) + ':00';
    let currentIdx = hourly.time.findIndex(t => t.startsWith(currentHourStr));
    if (currentIdx === -1) currentIdx = 0;
    
    // Render the next 24 hour cards starting from currentIdx
    const sliceCount = 24;
    const hoursData = [];
    
    for (let i = 0; i < sliceCount; i++) {
      const idx = currentIdx + i;
      if (idx >= hourly.time.length) break;
      
      const timeStr = hourly.time[idx];
      const tempVal = hourly.temperature_2m[idx];
      const code = hourly.weather_code[idx];
      const precipProb = hourly.precipitation_probability[idx];
      
      const hrDate = new Date(timeStr);
      const isDay = (hrDate.getHours() > 6 && hrDate.getHours() < 19) ? 1 : 0;
      const details = getWeatherDetails(code, isDay);
      
      const displayHour = hrDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      
      const card = document.createElement('div');
      card.className = `hourly-item-card ${i === 0 ? 'current-hour' : ''}`;
      
      let precipHTML = '';
      if (precipProb > 10) {
        precipHTML = `
          <div class="hourly-precip">
            <i data-lucide="droplets"></i>
            <span>${precipProb}%</span>
          </div>
        `;
      }
      
      card.innerHTML = `
        <span class="hourly-time">${i === 0 ? 'Now' : displayHour}</span>
        <div class="hourly-icon-container">
          <i data-lucide="${details.icon}"></i>
        </div>
        <span class="hourly-temp">${toDisplayTemp(tempVal)}°</span>
        ${precipHTML}
      `;
      
      dom.hourlyScrollContainer.appendChild(card);
      
      // Save data for the chart
      hoursData.push({
        label: i === 0 ? 'Now' : displayHour,
        temp: toDisplayTemp(tempVal)
      });
    }
    
    lucide.createIcons();
    
    // Draw the Chart.js graphic
    drawHourlyChart(hoursData);
  }

  function drawHourlyChart(hoursData) {
    if (state.chartInstance) {
      state.chartInstance.destroy();
    }
    
    const ctx = document.getElementById('hourly-chart').getContext('2d');
    
    const labels = hoursData.map(h => h.label);
    const temps = hoursData.map(h => h.temp);
    
    // Create gradient fill matching theme color
    const isFahrenheit = state.unit === 'fahrenheit';
    const gradient = ctx.createLinearGradient(0, 0, 0, 180);
    gradient.addColorStop(0, 'rgba(59, 130, 246, 0.35)');
    gradient.addColorStop(1, 'rgba(59, 130, 246, 0.0)');
    
    state.chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Temperature',
          data: temps,
          borderColor: '#3b82f6',
          borderWidth: 2.5,
          pointBackgroundColor: '#ffffff',
          pointBorderColor: '#3b82f6',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.4,
          fill: true,
          backgroundColor: gradient
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            mode: 'index',
            intersect: false,
            backgroundColor: 'rgba(15, 17, 26, 0.85)',
            titleColor: '#f3f4f6',
            bodyColor: '#ffffff',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            titleFont: { family: 'Outfit', weight: 'bold' },
            bodyFont: { family: 'Outfit' },
            callbacks: {
              label: function(context) {
                return ` ${context.parsed.y}°${isFahrenheit ? 'F' : 'C'}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: 'rgba(255, 255, 255, 0.4)',
              font: { family: 'Outfit', size: 10 }
            }
          },
          y: {
            grid: {
              color: 'rgba(255, 255, 255, 0.04)',
              drawTicks: false
            },
            ticks: {
              color: 'rgba(255, 255, 255, 0.4)',
              font: { family: 'Outfit', size: 10 },
              callback: function(value) {
                return value + '°';
              }
            }
          }
        }
      }
    });
  }

  function renderWeeklyForecast() {
    const daily = state.weatherData.daily;
    dom.weeklyForecastList.innerHTML = '';
    
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    // Absolute extremes for calculations of range bar bounds
    const allMins = daily.temperature_2m_min;
    const allMaxs = daily.temperature_2m_max;
    const minWeekTemp = Math.min(...allMins);
    const maxWeekTemp = Math.max(...allMaxs);
    const totalWeekSpread = maxWeekTemp - minWeekTemp;

    for (let i = 0; i < daily.time.length; i++) {
      const dateStr = daily.time[i];
      const maxTemp = daily.temperature_2m_max[i];
      const minTemp = daily.temperature_2m_min[i];
      const code = daily.weather_code[i];
      const rainProb = daily.precipitation_probability_max[i];
      
      const dayDate = new Date(dateStr + 'T12:00'); // Midday representation
      const dayName = days[dayDate.getDay()];
      
      const details = getWeatherDetails(code, 1); // Render using day iconography
      
      const row = document.createElement('div');
      row.className = 'weekly-row';
      
      let rainProbHTML = '';
      if (rainProb > 20) {
        rainProbHTML = `
          <div class="weekly-rain-prob">
            <i data-lucide="droplets"></i>
            <span>${rainProb}%</span>
          </div>
        `;
      }
      
      // Calculate visual range coordinates
      // Target widths: active offset and active length relative to week bounds
      const minOffsetPercent = totalWeekSpread > 0 ? ((minTemp - minWeekTemp) / totalWeekSpread) * 100 : 0;
      const maxOffsetPercent = totalWeekSpread > 0 ? ((maxTemp - minWeekTemp) / totalWeekSpread) * 100 : 100;
      const barWidth = maxOffsetPercent - minOffsetPercent;

      row.innerHTML = `
        <span class="weekly-day ${i === 0 ? 'today' : ''}">${i === 0 ? 'Today' : dayName}</span>
        ${rainProbHTML || '<div></div>'}
        <div class="weekly-condition-info">
          <i data-lucide="${details.icon}" class="weekly-row-icon"></i>
          <span class="weekly-condition-text">${details.text}</span>
        </div>
        <div class="weekly-range-bar-container">
          <div class="weekly-range-bar">
            <div class="weekly-range-bar-active" style="left: ${minOffsetPercent}%; width: ${barWidth}%;"></div>
          </div>
        </div>
        <div class="weekly-temps">
          <span class="temp-min">${toDisplayTemp(minTemp)}°</span>
          <span class="temp-max">${toDisplayTemp(maxTemp)}°</span>
        </div>
      `;
      
      dom.weeklyForecastList.appendChild(row);
    }
    
    lucide.createIcons();
  }

  // Set default coordinates (London) and launch
  state.lat = 51.5085;
  state.lon = -0.1257;
  state.cityName = 'London';
  state.countryName = 'United Kingdom';
  
  canvasEngine.init();
  loadDashboardData();
});
