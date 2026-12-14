(function () {
  const heroesGrid = document.getElementById('heroesGrid');
  const heroesEmpty = document.getElementById('heroesEmpty');
  const heroCountLabel = document.getElementById('heroCountLabel');
  const heroSearchInput = document.getElementById('heroSearch');
  const heroSortSelect = document.getElementById('heroSort');
  const factionTabs = document.querySelectorAll('.hero-faction-tabs .filter-tab');
  const resetHeroFiltersBtn = document.getElementById('resetHeroFiltersBtn');
  const heroModal = document.getElementById('heroModal');
  const heroModalDialog = heroModal.querySelector('.modal-dialog--hero');
  const heroModalBackdrop = document.getElementById('heroModalBackdrop');
  const heroModalCloseBtn = document.getElementById('heroModalCloseBtn');
  const heroModalName = document.getElementById('heroModalName');
  const heroModalBadges = document.getElementById('heroModalBadges');
  const heroModalBody = document.getElementById('heroModalBody');
  const heroPrevBtn = document.getElementById('heroPrevBtn');
  const heroNextBtn = document.getElementById('heroNextBtn');

  const quizBody = document.getElementById('quizBody');
  const dailyHeroBody = document.getElementById('dailyHeroBody');

  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  const HEROES = typeof SF4_HEROES !== 'undefined' ? SF4_HEROES : [];
  let activeFaction = 'all';
  let heroSearchQuery = '';
  let activeSort = 'popular';
  let filteredHeroes = HEROES;
  let selectedSlug = null;

  // Step 4: Multi-Mode Quiz Arena + 3v3 Squad Spin
  const QUIZ_QUESTIONS = [
    {
      question: '1. How do you prefer to win a round?',
      options: [
        { label: 'Tank hits with heavy armor & punish mistakes', traits: { Legion: 2, Hard: 1, Easy: 1 } },
        { label: 'Speed, combos, and acrobatic pressure', traits: { Dynasty: 2 } },
        { label: 'Precision criticals, traps & shadow tricks', traits: { Heralds: 2, Hard: 1 } },
      ],
    },
    {
      question: '2. Which weapon style excites you most?',
      options: [
        { label: 'Swords, Greatswords, Hammers, or Shields', traits: { weapon: 'sword hammer shield axe flail halberd rifle' } },
        { label: 'Staffs, Cleavers, Fans, or Flutes', traits: { weapon: 'staff cleaver fan flute knife dadao glaive' } },
        { label: 'Katanas, Claws, Sai, or Knuckles', traits: { weapon: 'katana claw sai naginata katar kama knuckle' } },
      ],
    },
    {
      question: '3. What special power suits your vibe?',
      options: [
        { label: 'Pure Shadow Energy combos & shadow forms', traits: { energy: 'Shadow Power' } },
        { label: 'Unique power (Light, Rage, Collapse, Jingu, Thunder)', traits: { specialEnergy: true } },
        { label: 'Anti-shadow / counter-play to shut down rivals', traits: { counter: ['kate', 'azuma', 'helga', 'jack-bulwark', 'grand-inquisitor'] } },
      ],
    },
    {
      question: '4. When a camper backs into the corner, you:',
      options: [
        { label: 'Smash straight through with Unbreakable frames or block breaks', traits: { Legion: 2, counter: ['marcus', 'ironclad', 'sarge', 'butcher'] } },
        { label: 'Out-space & bait them with ranged pressure or dashes', traits: { counter: ['lord-gideon', 'shang', 'yunlin', 'monkey-king', 'june'] } },
        { label: 'Use time-slow, blinks, or teleport tricks to catch them', traits: { counter: ['itu', 'midnight', 'lynx', 'kibo'] } },
      ],
    },
    {
      question: '5. Pick your favorite comeback mechanic:',
      options: [
        { label: 'Second life / healing shield on low HP', traits: { counter: ['king-of-the-legion', 'helga', 'yunlin', 'emperor', 'widow'] } },
        { label: 'Explosive burst damage in one clean combo', traits: { counter: ['itu', 'shang', 'sarge', 'butcher', 'kibo'] } },
        { label: 'Stacking permanent power as the match goes on', traits: { counter: ['jack-bulwark', 'ironclad', 'jet', 'xiang-tzu', 'raikichi'] } },
      ],
    },
    {
      question: '6. What skill level are you aiming for?',
      options: [
        { label: 'Easy to pick up & dominate right away', traits: { heroClass: 'Easy' } },
        { label: 'Balanced tactical play', traits: { heroClass: 'Normal' } },
        { label: 'High-skill mastery with insane outplay potential', traits: { heroClass: 'Hard' } },
      ],
    },
  ];

  const quizModeTabs = document.querySelectorAll('.quiz-mode-tab');
  let activeQuizMode = 'match';
  let quizIndex = 0;
  let quizAnswers = [];

  function thumbUrl(videoId) {
    return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }

  function youtubeWatchUrl(video) {
    return video.isShort
      ? `https://www.youtube.com/shorts/${video.id}`
      : `https://www.youtube.com/watch?v=${video.id}`;
  }

  function toAndroidYoutubeIntent(httpsUrl) {
    try {
      const parsed = new URL(httpsUrl);
      const pathAndQuery = `${parsed.host}${parsed.pathname}${parsed.search}`;
      return `intent://${pathAndQuery}#Intent;package=com.google.android.youtube;scheme=https;S.browser_fallback_url=${encodeURIComponent(httpsUrl)};end`;
    } catch {
      return httpsUrl;
    }
  }

  function wireExternalYouTubeLinks(root = document) {
    const isAndroid = /Android/i.test(navigator.userAgent || '');
    root.querySelectorAll('a[href*="youtube.com"], a[href*="youtu.be"]').forEach((link) => {
      if (link.dataset.ytBound === '1') return;
      link.dataset.ytBound = '1';
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
      if (isAndroid) {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const webUrl = link.getAttribute('href');
          window.location.href = toAndroidYoutubeIntent(webUrl);
        });
      }
    });
  }

  function findVideosForHero(hero) {
    if (hero.gameplayVideos && hero.gameplayVideos.length) {
      return hero.gameplayVideos;
    }
    if (typeof CHANNEL_DATA === 'undefined' || !CHANNEL_DATA.videos) return [];
    const terms = [hero.name.toLowerCase()];
    if (hero.name === 'Jack Bulwark') terms.push('bulwark');
    if (hero.name === 'King of the Legion') terms.push('legendary');
    return CHANNEL_DATA.videos
      .filter((v) => terms.some((t) => `${v.title} ${v.keywords}`.toLowerCase().includes(t)))
      .slice(0, 3);
  }

  // Step 2: Render Full-View Champion Hero Cards + Popularity Rating
  function renderHeroes() {
    const q = heroSearchQuery.trim().toLowerCase();
    filteredHeroes = HEROES.filter((h) => {
      if (activeFaction !== 'all' && h.faction !== activeFaction) return false;
      if (!q) return true;
      return (
        h.name.toLowerCase().includes(q) ||
        h.faction.toLowerCase().includes(q) ||
        h.funFact.toLowerCase().includes(q)
      );
    });

    if (activeSort === 'popular') {
      filteredHeroes = [...filteredHeroes].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    } else if (activeSort === 'name') {
      filteredHeroes = [...filteredHeroes].sort((a, b) => a.name.localeCompare(b.name));
    }

    heroCountLabel.textContent = `Showing ${filteredHeroes.length} of ${HEROES.length} heroes`;

    if (filteredHeroes.length === 0) {
      heroesGrid.innerHTML = '';
      heroesEmpty.hidden = false;
      return;
    }

    heroesEmpty.hidden = true;
    heroesGrid.innerHTML = filteredHeroes
      .map((hero) => {
        const score = Number(hero.popularity || 8.5).toFixed(1);
        const pct = Math.min(100, Math.max(50, Math.round(Number(score) * 10)));
        const abilityIconsHtml = (hero.abilities || [])
          .filter((a) => a.icon)
          .slice(0, 3)
          .map(
            (a) =>
              `<img src="${a.icon}" alt="${a.name}" title="${a.name}" class="card-ability-icon" loading="lazy" />`
          )
          .join('');
        const hasExactStory = hero.storyVideo && hero.storyVideo.exact;
        return `
      <div role="button" tabindex="0" class="hero-card ${hero.slug === selectedSlug ? 'is-selected' : ''}" data-slug="${hero.slug}" data-faction="${hero.faction}">
        <div class="hero-card-stage">
          <div class="hero-card-overlay-top">
            <span class="rarity-badge rarity-badge--${hero.rarity}">
              ${hero.rarityIcon ? `<img src="${hero.rarityIcon}" alt="" class="mini-fandom-icon" />` : ''}
              ${hero.rarity}
            </span>
            <span class="pop-badge" title="${hero.popularityLabel || 'Community Popularity'}">&#9733; ${score}</span>
          </div>
          <img src="${hero.image}" alt="${hero.name}" class="hero-card-art-img" loading="lazy" />
        </div>
        <div class="hero-card-body">
          <div class="hero-card-kicker-row">
            <span class="hero-card-kicker">
              ${hero.factionIcon ? `<img src="${hero.factionIcon}" alt="" class="mini-fandom-icon" />` : ''}
              ${hero.faction} &bull; ${hero.heroClass}
            </span>
            ${
              hasExactStory
                ? `<a href="${youtubeWatchUrl(hero.storyVideo)}" target="_blank" rel="noopener noreferrer" class="card-story-chip" title="Watch ${hero.name} Story in YouTube App">&#9654; Story</a>`
                : abilityIconsHtml
                  ? `<div class="card-ability-icons">${abilityIconsHtml}</div>`
                  : ''
            }
          </div>
          <h3 class="hero-card-name">${hero.name}</h3>
          <p class="hero-card-fact">${hero.funFact}</p>
          <div class="hero-pop-footer">
            <div class="pop-meter-row">
              <span>${hero.popularityLabel || 'Popularity'}</span>
              <span class="pop-meter-score">${score} / 10</span>
            </div>
            <div class="pop-bar-track">
              <div class="pop-bar-fill" style="width: ${pct}%"></div>
            </div>
          </div>
        </div>
      </div>
    `;
      })
      .join('');

    heroesGrid.querySelectorAll('.hero-card').forEach((card) => {
      card.addEventListener('click', () => {
        const hero = HEROES.find((h) => h.slug === card.dataset.slug);
        if (hero) openHeroModal(hero);
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const hero = HEROES.find((h) => h.slug === card.dataset.slug);
          if (hero) openHeroModal(hero);
        }
      });
    });

    heroesGrid.querySelectorAll('.card-story-chip').forEach((chip) => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
      });
    });
    wireExternalYouTubeLinks(heroesGrid);
  }

  // Minimalist theme SVG doodle paths (24x24 viewBox) tailored to every SF4 hero
  const HERO_DOODLE_PATHS = {
    'widow': '<path d="M12 20.5s-7-4.4-9.2-8.4C1 8.8 3.1 4.5 6.8 4.5c2.1 0 3.9 1.2 5.2 3 1.3-1.8 3.1-3 5.2-3 3.7 0 5.8 4.3 4 7.6-2.2 4-9.2 8.4-9.2 8.4z"/>',
    'jack-bulwark': '<path d="M5.5 6.5a2.3 2.3 0 0 1 3.3 2.6l6.1 6.1a2.3 2.3 0 1 1-1.7 3.8 2.3 2.3 0 0 1-3.1-2.1l-6.1-6.1a2.3 2.3 0 1 1 1.5-4.3zm13 0a2.3 2.3 0 0 0-3.3 2.6l.6.6M8.2 14.5l-.6.6a2.3 2.3 0 1 0 1.7 3.8"/>',
    'king-of-the-legion': '<path d="M3 18h18l-1.5-9-4.5 3.8L12 6l-3 6.8L4.5 9 3 18zm1 3h16"/>',
    'kate': '<path d="M5 19L19 5m0 0h-4m4 0v4M19 19L5 5m0 0h4M5 5v4"/>',
    'ironclad': '<path d="M6 12V8.5a1.5 1.5 0 0 1 3 0V11m0-3.5a1.5 1.5 0 0 1 3 0V11m0-3.5a1.5 1.5 0 0 1 3 0V11m0-2.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-12 0v-2z"/>',
    'helga': '<path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6l2.1 2.1m0-12.8l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3.5"/>',
    'sarge': '<path d="M4 7h10v5H4zM9 12v9m8-13l3 2v3l-3 2"/>',
    'marcus': '<path d="M4 18l5-5 2 2 6-6m-2-4h5v5M3 9h4M15 20h5"/>',
    'lord-gideon': '<circle cx="12" cy="12" r="7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="1.5"/>',
    'grand-inquisitor': '<path d="M12 3v18M7 8h10"/><circle cx="12" cy="8" r="5"/>',
    'nonna': '<path d="M12 3c2.5 3 5 5.5 5 9a5 5 0 1 1-10 0c0-2.2 1.2-4.2 2.5-5.8L12 3z"/>',
    'shang': '<circle cx="12" cy="6" r="2.2"/><circle cx="7" cy="10" r="2.2"/><circle cx="17" cy="10" r="2.2"/><circle cx="8.5" cy="16" r="2.2"/><circle cx="15.5" cy="16" r="2.2"/>',
    'hong-joo': '<path d="M12 2v5m0 10v5M2 12h5m10 0h5M5 5l3.5 3.5m7 7L19 19m0-14l-3.5 3.5m-7 7L5 19"/>',
    'jet': '<path d="M4 12c3-5 13-5 16 0-3 5-13 5-16 0zM8 16c2 2 6 2 8 0"/>',
    'yukka': '<circle cx="7" cy="8" r="1.6"/><circle cx="12" cy="6" r="1.6"/><circle cx="17" cy="8" r="1.6"/><path d="M8 15c0-2.2 1.8-3.8 4-3.8s4 1.6 4 3.8c0 2-1.6 3.5-4 3.5S8 17 8 15z"/>',
    'yunlin': '<path d="M9 17V6l9-2v11"/><circle cx="6.5" cy="17" r="2.5"/><circle cx="15.5" cy="15" r="2.5"/>',
    'butcher': '<path d="M5 5h9v8l-4 3H5V5zm9 11l5 4M15 4c2.5 0 4 1.8 4 4s-2 3.5-4 3.5"/>',
    'emperor': '<path d="M5 5l5 14M10 4l5 15M15 5l4 13"/>',
    'xiang-tzu': '<path d="M7 4l3 4-4 2m11-6l-3 4 4 2M8 14l4 6 4-6"/>',
    'monkey-king': '<path d="M6 16h11a3.5 3.5 0 0 0 .5-6.9A4.5 4.5 0 0 0 9 7.5 4 4 0 0 0 6 16zm2-9.5a4 4 0 0 1 8 0"/>',
    'june': '<path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3z"/>',
    'azuma': '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6V4z"/>',
    'fireguard': '<circle cx="12" cy="12" r="3.5"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2m-2.6-6.4l-1.4 1.4m-10 10l-1.4 1.4m0-12.8l1.4 1.4m10 10l1.4 1.4"/>',
    'cobra': '<path d="M12 3c3.5 4.5 5.5 7.6 5.5 10.5a5.5 5.5 0 1 1-11 0C6.5 10.6 8.5 7.5 12 3z"/>',
    'ling': '<path d="M10 4h4m-3 0v2.5c-2.5 1-3 3-2 4.5 1.5 1.8-2 3-2 6a5 5 0 0 0 10 0c0-3-3.5-4.2-2-6 1-1.5.5-3.5-2-4.5V4"/>',
    'kibo': '<path d="M13 3L5 14h6l-1 7 9-11h-6l0-7z"/>',
    'lynx': '<path d="M4 6l12 12M8 4l12 12M4 10l10 10"/>',
    'midnight': '<path d="M16 4a8 8 0 1 0 4 14.9A6.5 6.5 0 0 1 16 4z"/>',
    'raikichi': '<path d="M14 2L6 13h5l-2 9 9-12h-5l1-8z"/>',
    'itu': '<path d="M7 4h10M7 20h10M8 4c0 4 4 5.5 4 8s-4 4-4 8m8-16c0 4-4 5.5-4 8s4 4 4 8"/>',
    'shogun': '<path d="M6 17l2-7 4 3 4-3 2 7H6zm-1-9c0-2.5 2-4 4-4m10 4c0-2.5-2-4-4-4"/>',
  };

  function getHeroDoodleColor(hero) {
    if (hero.slug === 'widow') return '#f472b6';
    if (hero.faction === 'Legion') return '#f87171';
    if (hero.faction === 'Dynasty') return '#34d399';
    return '#a78bfa';
  }

  function buildHeroDoodleDataUri(hero, opacity) {
    const shape = HERO_DOODLE_PATHS[hero.slug] || HERO_DOODLE_PATHS['itu'];
    const color = getHeroDoodleColor(hero);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="132" height="132" viewBox="0 0 132 132">
      <g fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <g transform="translate(12, 10) rotate(-14 12 12) scale(1.02)">${shape}</g>
        <g transform="translate(78, 18) rotate(18 12 12) scale(0.86)">${shape}</g>
        <g transform="translate(42, 62) rotate(-8 12 12) scale(1.12)">${shape}</g>
        <g transform="translate(92, 82) rotate(22 12 12) scale(0.92)">${shape}</g>
        <g transform="translate(10, 92) rotate(12 12 12) scale(0.82)">${shape}</g>
      </g>
    </svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  let activeVoiceAudio = null;
  let activeVoiceBtn = null;
  let activeVoiceRaf = 0;
  let activeVoiceGapTimer = 0;
  let activeVoicePlayAllCancel = null;

  function stopActiveVoiceAudio({ preservePlayAll = false } = {}) {
    if (!preservePlayAll) {
      if (activeVoiceGapTimer) {
        clearTimeout(activeVoiceGapTimer);
        activeVoiceGapTimer = 0;
      }
      if (typeof activeVoicePlayAllCancel === 'function') {
        const cancel = activeVoicePlayAllCancel;
        activeVoicePlayAllCancel = null;
        cancel();
      }
    }
    if (activeVoiceRaf) {
      cancelAnimationFrame(activeVoiceRaf);
      activeVoiceRaf = 0;
    }
    if (activeVoiceAudio) {
      try {
        activeVoiceAudio.pause();
        activeVoiceAudio.currentTime = 0;
      } catch (_) {}
      activeVoiceAudio = null;
    }
    if (activeVoiceBtn) {
      activeVoiceBtn.classList.remove('is-playing');
      activeVoiceBtn.setAttribute('aria-pressed', 'false');
      activeVoiceBtn.style.setProperty('--voice-progress', '0');
      activeVoiceBtn.closest('.voice-line-card')?.classList.remove('is-playing');
      activeVoiceBtn = null;
    }
    if (!preservePlayAll) {
      document.getElementById('voiceLinesCard')?.classList.remove('is-audio-active');
    }
    heroModalBody.querySelector('.details-portrait-box')?.classList.remove('is-speaking');
  }

  // Step 3: Show Hero Details in a Pop-up Modal (Story, Best Move, Strengths, Weaknesses)
  function openHeroModal(hero) {
    stopActiveVoiceAudio();
    selectedSlug = hero.slug;
    if (heroModalDialog) {
      heroModalDialog.style.setProperty('--hero-doodle-bg', buildHeroDoodleDataUri(hero, 0.15));
      heroModalDialog.style.setProperty('--hero-doodle-portrait', buildHeroDoodleDataUri(hero, 0.24));
    }
    heroesGrid.querySelectorAll('.hero-card').forEach((c) => {
      c.classList.toggle('is-selected', c.dataset.slug === hero.slug);
    });

    const relatedVideos = findVideosForHero(hero);
    const videosHtml = relatedVideos.length
      ? `<div class="details-videos">
          <h4>Related Arena Breakdowns &amp; Popular Gameplay (${hero.name})</h4>
          <div class="hero-videos-grid">
            ${relatedVideos
              .map(
                (v) => `
              <a href="${youtubeWatchUrl(v)}" target="_blank" rel="noopener noreferrer" class="hero-video-mini">
                <div class="hero-video-mini-thumb">
                  <img src="${thumbUrl(v.id)}" alt="${v.title}" loading="lazy" />
                  <span class="duration-chip">${v.duration}</span>
                </div>
                <div class="hero-video-mini-body">
                  <div class="hero-video-mini-title">${v.title}</div>
                  <div class="hero-video-mini-meta">${v.tag || 'Gameplay'}${v.views ? ` &bull; ${v.views}` : ''} &bull; YouTube &nearr;</div>
                </div>
              </a>
            `
              )
              .join('')}
          </div>
        </div>`
      : '';

    const storyVideoHtml = hero.storyVideo
      ? `<a href="${youtubeWatchUrl(hero.storyVideo)}" target="_blank" rel="noopener noreferrer" class="story-video-card" id="heroStoryVideoBtn">
          <div class="story-video-thumb">
            <img src="${thumbUrl(hero.storyVideo.id)}" alt="${hero.storyVideo.title}" loading="lazy" />
            <span class="story-play-dot" aria-hidden="true">&#9654;</span>
            <span class="duration-chip">${hero.storyVideo.duration}</span>
          </div>
          <div class="story-video-info">
            <span class="story-video-kicker">${hero.storyVideo.exact ? `${hero.name} Official Channel Story` : 'Shadow Fight Lore Episode'}</span>
            <span class="story-video-title">${hero.storyVideo.title}</span>
            <span class="story-video-meta">${hero.storyVideo.views} &bull; Open in YouTube &nearr;</span>
          </div>
        </a>`
      : '';

    heroModalName.textContent = hero.name;
    heroModalBadges.innerHTML = `
      <span class="tag">${hero.factionIcon ? `<img src="${hero.factionIcon}" alt="" class="mini-fandom-icon" />` : ''}${hero.faction}</span>
      <span class="tag tag--gold">${hero.rarityIcon ? `<img src="${hero.rarityIcon}" alt="" class="mini-fandom-icon" />` : ''}${hero.rarity}</span>
      <span class="tag tag--emerald">${hero.classIcon ? `<img src="${hero.classIcon}" alt="" class="mini-fandom-icon" />` : ''}&#9733; ${Number(hero.popularity || 8.5).toFixed(1)} / 10</span>
    `;

    const abilitiesHtml = (hero.abilities || [])
      .map(
        (ab) => `
      <div class="ability-row">
        ${
          ab.icon
            ? `<div class="ability-icon-box"><img src="${ab.icon}" alt="${ab.name}" /></div>`
            : ''
        }
        <div>
          <div class="ability-title">${ab.name}</div>
          <p class="ability-text">${ab.description}</p>
        </div>
      </div>
    `
      )
      .join('');

    const shardImg = `assets/icons/${hero.rarity}_shard.png`;

    const talentTreeHtml = (hero.talentTree || [])
      .map(
        (tier) => `
      <div class="talent-tier-row">
        <div class="talent-tier-badge">
          <div class="tier-crest">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/></svg>
            <span>Tier ${tier.tier}</span>
          </div>
          ${
            tier.shards
              ? `<div class="shard-pill" title="${tier.shards} ${hero.rarity} Shards">
                  <img src="${shardImg}" alt="${hero.rarity} Shard" class="shard-icon" />
                  <span>${tier.shards}</span>
                </div>`
              : ''
          }
        </div>
        <div class="talent-node ${tier.best === 'left' ? 'talent-node--best' : ''}">
          ${tier.left.icon ? `<img src="${tier.left.icon}" alt="${tier.left.name}" class="talent-node-icon" />` : ''}
          <div>
            <div class="talent-node-head">
              <span class="talent-node-name">${tier.left.name}</span>
              ${tier.best === 'left' ? '<span class="best-talent-tag">&#9733; Best One</span>' : ''}
            </div>
            ${tier.left.description ? `<div class="talent-node-desc">${tier.left.description}</div>` : ''}
          </div>
        </div>
        <div class="talent-node ${tier.best === 'right' ? 'talent-node--best' : ''}">
          ${tier.right.icon ? `<img src="${tier.right.icon}" alt="${tier.right.name}" class="talent-node-icon" />` : ''}
          <div>
            <div class="talent-node-head">
              <span class="talent-node-name">${tier.right.name}</span>
              ${tier.best === 'right' ? '<span class="best-talent-tag">&#9733; Best One</span>' : ''}
            </div>
            ${tier.right.description ? `<div class="talent-node-desc">${tier.right.description}</div>` : ''}
          </div>
        </div>
      </div>
    `
      )
      .join('');

    const triviaFactsHtml =
      hero.trivia && hero.trivia.length
        ? `<div class="trivia-facts-box">
            <h5>Did You Know? &bull; Shadow Fight Fandom Trivia</h5>
            <ul class="trivia-facts-list">
              ${hero.trivia
                .map(
                  (t, i) =>
                    `<li><span class="trivia-num">${i + 1}</span><span>${t}</span></li>`
                )
                .join('')}
            </ul>
          </div>`
        : '';

    const skins = hero.skins || [];
    const weapons = hero.weapons || [];
    const armoryHtml =
      skins.length || weapons.length
        ? `<div class="detail-card armory-card">
            <div class="armory-header">
              <h4>Skins &amp; Weapons (${skins.length} Skins &bull; ${weapons.length} Weapons)</h4>
              <div class="armory-tabs" role="tablist" aria-label="Skins and Weapons">
                <button type="button" class="armory-tab is-active" data-armory-tab="skins" role="tab" aria-selected="true">Skins (${skins.length})</button>
                <button type="button" class="armory-tab" data-armory-tab="weapons" role="tab" aria-selected="false">Weapons (${weapons.length})</button>
              </div>
            </div>
            <div id="armoryPanelContent"></div>
          </div>`
        : '';

    function getSpecialPowerMeta(h) {
      const e = String(h.energy || '').toLowerCase();
      if (e.includes('collapse') || e.includes('chaos')) {
        return { label: 'Astral / Chaos', glyph: 'assets/icons/Chaos.png' };
      }
      if (e.includes('light')) {
        return { label: 'Light Power', glyph: 'assets/icons/Icon_attribute_light.png' };
      }
      if (e.includes('jingu')) {
        return { label: 'Jingu Power', glyph: 'assets/icons/Icon_attribute_monkey.png' };
      }
      if (e.includes('thunder')) {
        return { label: 'Thunder Power', glyph: 'assets/icons/Icon_attribute_thunder.png' };
      }
      if (e.includes('performance') || e.includes('triumph')) {
        return { label: 'Triumph Power', glyph: 'assets/icons/Icon_attribute_triumph.png' };
      }
      if (e.includes('rage')) {
        return { label: 'Rage / Special', glyph: 'assets/icons/Icon_attribute_shadow.png' };
      }
      return { label: 'Shadow Power', glyph: 'assets/icons/Icon_attribute_shadow.png' };
    }

    const power = hero.power || { attack: 80, defense: 80, shadow: 80, maxUpgrade: '' };
    const specialMeta = getSpecialPowerMeta(hero);
    const powerBars = [
      { key: 'atk', label: 'Attack Power', pct: Number(power.attack) || 80, glyph: 'assets/icons/Icon_attribute_attack.png' },
      { key: 'def', label: 'Defense &amp; Armor', pct: Number(power.defense) || 80, glyph: 'assets/icons/Icon_attribute_defense.png' },
      { key: 'shd', label: specialMeta.label, pct: Number(power.shadow) || 80, glyph: specialMeta.glyph },
    ];
    const powerAvg = Math.round((powerBars[0].pct + powerBars[1].pct + powerBars[2].pct) / 3);
    const powerHtml = `
      <div class="detail-card detail-card--power">
        <div class="power-card-head">
          <div class="power-title-wrap">
            <span class="power-head-icon" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2z"/></svg>
            </span>
            <h4>Combat Power (%)</h4>
          </div>
          <span class="power-avg-pill">${powerAvg}% Overall</span>
        </div>
        <div class="power-bars">
          ${powerBars
            .map(
              (b) => `
            <div class="power-row power-row--${b.key}">
              <span class="power-icon-box power-icon-box--${b.key}" aria-hidden="true">
                <span class="power-glyph power-glyph--${b.key}" style="-webkit-mask-image: url('${b.glyph}'); mask-image: url('${b.glyph}');"></span>
              </span>
              <div class="power-row-main">
                <div class="power-row-head">
                  <span class="power-label">${b.label}</span>
                  <span class="power-pct power-pct--${b.key}">${b.pct}%</span>
                </div>
                <div class="power-track" role="progressbar" aria-valuenow="${b.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${b.label}">
                  <div class="power-fill power-fill--${b.key}" style="width: ${Math.max(10, Math.min(100, b.pct))}%"></div>
                </div>
              </div>
            </div>`
            )
            .join('')}
        </div>
        ${power.maxUpgrade ? `<p class="power-upgrade-note"><strong>Fandom Max Scaling:</strong> ${power.maxUpgrade}</p>` : ''}
      </div>
    `;

    function getBondIconSvg(type) {
      if (type === 'heart') {
        return '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
      }
      if (type === 'crown') {
        return '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm0 2h14v2H5v-2z"/></svg>';
      }
      if (type === 'sword') {
        return '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.92 5L5 6.92l6.17 6.17-1.41 1.41 1.42 1.42 1.41-1.41 1.41 1.41 1.42-1.42-1.41-1.41L20.18 6.5 18.76 5.08 12.59 11.25 6.92 5z"/></svg>';
      }
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"/></svg>';
    }

    function formatFamilyNote(raw) {
      const text = raw || 'Immediate parents, spouse, and lover remain unrevealed in Shadow Fight canon.';
      return text.replace(
        /\b(Father|Mother|Parents|Husband|Wife|Spouse|Lover|Romance|Family|Royal Line|Creator|Sensei|Student|Allies|Rivals|Sister|Brother|Son|Daughter):/gi,
        '<strong class="family-key">$1:</strong>'
      );
    }

    const relationsList = Array.isArray(hero.relationships) ? hero.relationships : [];
    const relationsCardsHtml = relationsList
      .map((rel) => {
        const iconType = rel.icon || 'spark';
        const isPlayable = Boolean(rel.slug && HEROES.some((h) => h.slug === rel.slug));
        const tag = isPlayable ? 'button' : 'div';
        const cls = `relation-link-card relation-link-card--${iconType}${isPlayable ? ' is-clickable' : ''}`;
        const attrs = isPlayable
          ? `type="button" class="${cls}" data-rel-slug="${rel.slug}" title="Open ${rel.name}'s profile"`
          : `class="${cls}"`;
        return `
          <${tag} ${attrs}>
            <div class="relation-pair">
              <div class="relation-avatar">
                <img src="${hero.image}" alt="${hero.name}" loading="lazy" />
              </div>
              <span class="relation-bond-badge relation-bond-badge--${iconType}" title="${iconType === 'heart' ? 'Close Bond / Family / Love' : rel.relation}">
                ${getBondIconSvg(iconType)}
              </span>
              <div class="relation-avatar relation-avatar--target">
                <img src="${rel.image}" alt="${rel.name}" loading="lazy" />
              </div>
            </div>
            <div class="relation-meta">
              <div class="relation-name">${rel.name}</div>
              <div class="relation-role">${rel.relation}</div>
              ${isPlayable ? '<span class="relation-jump">View Hero &rarr;</span>' : '<span class="relation-lore-tag">Canon Lore</span>'}
            </div>
          </${tag}>
        `;
      })
      .join('');

    const relationshipsHtml = `
      <div class="detail-card detail-card--relations">
        <div class="relations-card-head">
          <div class="relations-title-wrap">
            <span class="relations-head-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
            </span>
            <h4>Age, Family &amp; Relationships</h4>
          </div>
          <span class="age-pill">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 2h12v6l-4 4 4 4v6H6v-6l4-4-4-4V2zm2 2v3.17L12 11.17l4-4V4H8zm4 8.83l-4 4V20h8v-3.17l-4-4z"/></svg>
            <span>${hero.age || 'Canon Unspecified'}</span>
          </span>
        </div>
        <div class="family-callout">
          <p class="family-note">${formatFamilyNote(hero.familyNote)}</p>
        </div>
        ${relationsCardsHtml ? `<div class="relations-grid" data-count="${relationsList.length}">${relationsCardsHtml}</div>` : ''}
      </div>
    `;

    heroModalBody.innerHTML = `
      <div class="hero-modal-top-row">
        <div class="details-portrait-box" data-faction="${hero.faction}" data-hero="${hero.slug}">
          <img src="${hero.image}" alt="${hero.name}" id="modalPortraitImg" />
        </div>

        <div class="hero-modal-top-right">
          <div class="specs-tiles">
            <div class="spec-tile">
              <span>Faction</span>
              <strong>${hero.faction}</strong>
            </div>
            <div class="spec-tile">
              <span>Popularity</span>
              <strong>&#9733; ${Number(hero.popularity || 8.5).toFixed(1)} / 10</strong>
            </div>
            <div class="spec-tile">
              <span>Weapon</span>
              <strong>${hero.weapon}</strong>
            </div>
            <div class="spec-tile">
              <span>Energy</span>
              <strong>${hero.energy}</strong>
            </div>
            <div class="spec-tile">
              <span>Difficulty</span>
              <strong>${hero.heroClass}</strong>
            </div>
            <div class="spec-tile">
              <span>Unlock</span>
              <strong>${hero.unlock}</strong>
            </div>
          </div>

          <div class="detail-card detail-card--story">
            <h4>Story &amp; Origin</h4>
            ${hero.quote ? `<p class="detail-quote">&ldquo;${hero.quote}&rdquo;</p>` : ''}
            <p>${hero.bio}</p>
            ${storyVideoHtml}
          </div>
        </div>
      </div>

      <div class="power-relations-row">
        ${powerHtml}
        ${relationshipsHtml}
      </div>

      <div class="detail-card detail-card--move">
        <h4>Best Move &amp; Abilities</h4>
        <p><strong>Signature:</strong> ${hero.bestMove}</p>
        ${abilitiesHtml ? `<div class="abilities-stack">${abilitiesHtml}</div>` : ''}
      </div>

      ${
        talentTreeHtml
          ? `<div class="detail-card">
              <h4>Talents &amp; Upgrades</h4>
              <p class="talent-meta-note">Community meta picks (<strong style="color:var(--gold-bright)">&#9733; Best One</strong>) based on r/ShadowFightArena &amp; competitive SF4 builds.</p>
              <div class="talent-tiers">${talentTreeHtml}</div>
            </div>`
          : ''
      }

      ${armoryHtml}

      <div class="sw-pair-row">
        <div class="detail-card detail-card--strengths">
          <h4>Strengths</h4>
          <p>${hero.strengths || 'Strong arena presence when timed cleanly.'}</p>
        </div>
        <div class="detail-card detail-card--weaknesses">
          <h4>Weaknesses</h4>
          <p>${hero.weaknesses || 'Punishable if key moves whiff at close range.'}</p>
        </div>
      </div>

      ${
        Array.isArray(hero.voiceLines) && hero.voiceLines.length
          ? `<div class="detail-card detail-card--voices" id="voiceLinesCard">
              <div class="voice-card-head">
                <div class="voice-title-wrap">
                  <span class="voice-head-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M3 10v4h4l5 5V5L7 10H3zm13.5 2c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
                  </span>
                  <h4>Voice Lines (${hero.voiceLines.reduce((sum, g) => sum + g.lines.length, 0)})</h4>
                </div>
                <button type="button" class="voice-play-all-btn" id="voicePlayAllBtn">&#9654; Play All</button>
              </div>
              <div class="voice-tabs" id="voiceCategoryTabs" role="tablist" aria-label="Voice Line Categories"></div>
              <div id="voiceLinesPanel"></div>
            </div>`
          : ''
      }

      ${videosHtml}

      <section class="hero-modal-bottom-trivia" aria-label="Trivia, Connections and Popularity">
        <div class="trivia-hub-header">
          <h4>TRIVIA, LORE CONNECTIONS &amp; POPULARITY</h4>
          <a href="${hero.wikiUrl}" target="_blank" rel="noopener noreferrer" class="trivia-hub-link">
            Full Wiki on Shadow Fight Fandom &rarr;
          </a>
        </div>

        <div class="trivia-hub-cards">
          <div class="detail-card detail-card--connections">
            <h4>Family &amp; Universe Connections</h4>
            <p>${hero.connections || `${hero.name} fights under the ${hero.faction} banner inside Shadow Mind's tournament.`}</p>
          </div>
          <div class="detail-card detail-card--popularity">
            <h4>Why Players Love ${hero.name} (&#9733; ${Number(hero.popularity || 8.5).toFixed(1)}/10)</h4>
            <p>${hero.whyPopular || hero.funFact}</p>
          </div>
        </div>

        ${triviaFactsHtml}
      </section>
    `;

    // Wire interactive Skins & Weapons armory
    const armoryContent = document.getElementById('armoryPanelContent');
    const modalPortraitImg = document.getElementById('modalPortraitImg');
    let activeArmoryTab = skins.length ? 'skins' : 'weapons';
    let activeWeaponRarity = 'all';
    let selectedSkinIdx = 0;

    function renderArmory() {
      if (!armoryContent) return;
      if (activeArmoryTab === 'skins') {
        function updateSkinLorePanel(chosen) {
          const lorePanel = document.getElementById('skinLorePanel');
          if (!lorePanel) return;
          if (!chosen || !chosen.lore) {
            lorePanel.hidden = true;
            lorePanel.innerHTML = '';
            return;
          }
          const matchedWeapon = weapons.find(
            (w) => w.includedSkin && w.includedSkin.toLowerCase() === chosen.name.toLowerCase()
          );
          lorePanel.hidden = false;
          lorePanel.innerHTML = `
            <div class="skin-lore-thumb">
              <img src="${chosen.image}" alt="${chosen.name}" />
            </div>
            <div class="skin-lore-body">
              <div class="skin-lore-head">
                <strong class="skin-lore-title">${chosen.name}</strong>
                <span class="skin-rarity-tag skin-rarity-tag--${chosen.rarity}" style="position:static;">${chosen.rarity}</span>
                ${matchedWeapon ? `<span class="skin-lore-weapon">Paired Weapon: ${matchedWeapon.name}</span>` : ''}
              </div>
              <p class="skin-lore-text">${chosen.lore}</p>
            </div>
          `;
        }

        const hasAnySkinLore = skins.some((s) => Boolean(s.lore));
        armoryContent.innerHTML = `
          <p class="armory-hint">Click any skin to preview it in the portrait above${hasAnySkinLore ? ' &bull; Skins marked <strong class="skin-lore-hint-word">Lore</strong> reveal Fandom lore' : ''} &bull; <strong style="color:var(--gold-bright)">&#9733; Popular</strong> marks community-favorite skins.</p>
          <div id="skinLorePanel" class="skin-lore-panel" hidden></div>
          <div class="skins-grid">
            ${skins
              .map(
                (s, idx) => `
              <button type="button" class="skin-item ${s.popular ? 'skin-item--popular' : ''} ${idx === selectedSkinIdx ? 'is-active' : ''}" data-skin-idx="${idx}">
                <div class="skin-item-media">
                  <img src="${s.image}" alt="${s.name}" loading="lazy" />
                  <span class="skin-rarity-tag skin-rarity-tag--${s.rarity}">${s.rarity}</span>
                  ${s.popular ? '<span class="skin-popular-tag">&#9733; Popular</span>' : ''}
                </div>
                <div class="skin-item-foot">
                  <span class="skin-item-name">${s.name}</span>
                  ${s.lore ? '<span class="skin-lore-tag">Lore</span>' : ''}
                </div>
              </button>
            `
              )
              .join('')}
          </div>
        `;
        updateSkinLorePanel(skins[selectedSkinIdx]);
        armoryContent.querySelectorAll('.skin-item').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedSkinIdx = Number(btn.dataset.skinIdx);
            const chosen = skins[selectedSkinIdx];
            if (chosen && modalPortraitImg) {
              modalPortraitImg.src = chosen.image;
              modalPortraitImg.alt = `${hero.name} — ${chosen.name}`;
            }
            updateSkinLorePanel(chosen);
            armoryContent.querySelectorAll('.skin-item').forEach((b) => {
              b.classList.toggle('is-active', Number(b.dataset.skinIdx) === selectedSkinIdx);
            });
          });
        });
      } else {
        const rarities = ['all', ...new Set(weapons.map((w) => w.rarity))];
        const visibleWeapons =
          activeWeaponRarity === 'all'
            ? weapons
            : weapons.filter((w) => w.rarity === activeWeaponRarity);
        armoryContent.innerHTML = `
          ${
            rarities.length > 2
              ? `<div class="weapon-rarity-filters">
                  ${rarities
                    .map(
                      (r) =>
                        `<button type="button" class="weapon-filter-pill ${r === activeWeaponRarity ? 'is-active' : ''}" data-wr="${r}">${r === 'all' ? `All (${weapons.length})` : r}</button>`
                    )
                    .join('')}
                </div>`
              : ''
          }
          <div class="weapons-grid">
            ${visibleWeapons
              .map(
                (w) => `
              <div class="weapon-item weapon-item--${w.rarity} ${w.popular ? 'weapon-item--popular' : ''}">
                <div class="weapon-item-thumb">
                  ${
                    w.image
                      ? `<img src="${w.image}" alt="${w.name}" loading="lazy" />`
                      : `<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.92 5L5 6.92l6.17 6.17-1.41 1.41 1.42 1.42 1.41-1.41 1.41 1.41 1.42-1.42-1.41-1.41L20.18 6.5 18.76 5.08 12.59 11.25 6.92 5z"/></svg>`
                  }
                </div>
                <div class="weapon-item-info">
                  <div class="weapon-item-top">
                    <span class="weapon-item-name">${w.name}</span>
                    <span class="skin-rarity-tag skin-rarity-tag--${w.rarity}" style="position:static;">${w.rarity}</span>
                    ${w.popular ? '<span class="weapon-popular-tag">&#9733; Popular</span>' : ''}
                  </div>
                  <div class="weapon-item-stats">${w.stats}</div>
                  ${w.ability ? `<p class="weapon-item-ability">${w.ability}</p>` : ''}
                  ${w.includedSkin ? `<span class="weapon-item-skin">Included with ${w.includedSkin}</span>` : ''}
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        `;
        armoryContent.querySelectorAll('.weapon-filter-pill').forEach((pill) => {
          pill.addEventListener('click', () => {
            activeWeaponRarity = pill.dataset.wr;
            renderArmory();
          });
        });
      }
    }

    heroModalBody.querySelectorAll('.armory-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeArmoryTab = tab.dataset.armoryTab;
        heroModalBody.querySelectorAll('.armory-tab').forEach((t) => {
          const sel = t === tab;
          t.classList.toggle('is-active', sel);
          t.setAttribute('aria-selected', String(sel));
        });
        renderArmory();
      });
    });

    if (armoryContent) renderArmory();

    wireExternalYouTubeLinks(heroModalBody);

    // Wire interactive Voice Lines tabs & .ogg playback
    const voiceGroups = Array.isArray(hero.voiceLines) ? hero.voiceLines : [];
    const voiceTabsEl = document.getElementById('voiceCategoryTabs');
    const voicePanelEl = document.getElementById('voiceLinesPanel');
    const voicePlayAllBtn = document.getElementById('voicePlayAllBtn');

    if (voiceGroups.length && voiceTabsEl && voicePanelEl) {
      let activeVoiceCatIdx = voiceGroups.findIndex((g) => /selected|battle|fight/i.test(g.category));
      if (activeVoiceCatIdx < 0) activeVoiceCatIdx = 0;
      let showAllLines = false;
      let isPlayingAll = false;
      let playAllSeqId = 0;

      function escText(str) {
        return String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      }

      function resetPlayAllUi() {
        isPlayingAll = false;
        playAllSeqId++;
        if (voicePlayAllBtn) {
          voicePlayAllBtn.classList.remove('is-playing-all');
          voicePlayAllBtn.setAttribute('aria-pressed', 'false');
          voicePlayAllBtn.innerHTML = '&#9654; Play All';
        }
        document.getElementById('voiceLinesCard')?.classList.remove('is-audio-active');
      }

      function playVoiceClip(url, btn, { onComplete, preservePlayAll = false } = {}) {
        if (!url) return;
        const wasSameBtn = Boolean(btn && activeVoiceBtn === btn);
        stopActiveVoiceAudio({ preservePlayAll });
        if (wasSameBtn && !preservePlayAll) return;
        try {
          const audio = new Audio(url);
          activeVoiceAudio = audio;
          activeVoiceBtn = btn || null;
          if (btn) {
            btn.style.setProperty('--voice-progress', '0');
            btn.classList.add('is-playing');
            btn.setAttribute('aria-pressed', 'true');
            btn.closest('.voice-line-card')?.classList.add('is-playing');
          }
          document.getElementById('voiceLinesCard')?.classList.add('is-audio-active');
          const portraitBoxEl = heroModalBody.querySelector('.details-portrait-box');
          portraitBoxEl?.classList.add('is-speaking');

          function syncProgress() {
            if (activeVoiceAudio !== audio) return;
            if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
              const pct = Math.min(1, Math.max(0, audio.currentTime / audio.duration));
              if (btn && activeVoiceBtn === btn) {
                btn.style.setProperty('--voice-progress', pct.toFixed(4));
              }
              if (audio.duration - audio.currentTime <= 0.36) {
                portraitBoxEl?.classList.remove('is-speaking');
              }
            }
            if (!audio.paused && !audio.ended) {
              activeVoiceRaf = requestAnimationFrame(syncProgress);
            }
          }

          audio.addEventListener('playing', () => {
            if (activeVoiceAudio === audio) {
              cancelAnimationFrame(activeVoiceRaf);
              activeVoiceRaf = requestAnimationFrame(syncProgress);
            }
          });
          audio.addEventListener('ended', () => {
            if (activeVoiceAudio === audio) {
              stopActiveVoiceAudio({ preservePlayAll });
              if (typeof onComplete === 'function') onComplete();
            }
          });
          audio.addEventListener('error', () => {
            if (activeVoiceAudio === audio) {
              stopActiveVoiceAudio({ preservePlayAll });
              if (typeof onComplete === 'function') onComplete();
            }
          });
          audio.play().catch(() => {
            if (activeVoiceAudio === audio) {
              stopActiveVoiceAudio({ preservePlayAll });
              if (typeof onComplete === 'function') onComplete();
            }
          });
        } catch (_) {
          stopActiveVoiceAudio({ preservePlayAll });
          if (typeof onComplete === 'function') onComplete();
        }
      }

      function renderVoiceCategory() {
        const group = voiceGroups[activeVoiceCatIdx] || voiceGroups[0];
        if (!group) return;

        voiceTabsEl.innerHTML = voiceGroups
          .map(
            (g, idx) =>
              `<button type="button" class="voice-tab ${idx === activeVoiceCatIdx ? 'is-active' : ''}" data-voice-cat="${idx}" role="tab" aria-selected="${idx === activeVoiceCatIdx}">${escText(g.category)} (${g.lines.length})</button>`
          )
          .join('');

        voiceTabsEl.querySelectorAll('.voice-tab').forEach((tab) => {
          tab.addEventListener('click', () => {
            stopActiveVoiceAudio();
            activeVoiceCatIdx = Number(tab.dataset.voiceCat);
            showAllLines = false;
            renderVoiceCategory();
          });
        });

        const visibleLines = showAllLines ? group.lines : group.lines.slice(0, 8);
        const hiddenCount = group.lines.length - visibleLines.length;

        voicePanelEl.innerHTML = `
          <div class="voice-lines-grid">
            ${visibleLines
              .map(
                (line, idx) => `
              <div class="voice-line-card">
                ${
                  line.audio
                    ? `<button type="button" class="voice-play-btn" data-voice-audio="${line.audio}" aria-label="Play voice line ${idx + 1}" aria-pressed="false" title="Play voice line">
                        <svg class="voice-ring-svg" viewBox="0 0 38 38" aria-hidden="true">
                          <circle class="voice-ring-track" cx="19" cy="19" r="17" />
                          <circle class="voice-ring-fill" cx="19" cy="19" r="17" />
                        </svg>
                        <svg class="voice-icon-play" width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M7.5 6.4v11.2c0 .9 1 1.45 1.78.98l8.8-5.6a1.15 1.15 0 0 0 0-1.96l-8.8-5.6A1.15 1.15 0 0 0 7.5 6.4z"/>
                        </svg>
                        <svg class="voice-icon-speaking" width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M3 10v4h4l5 5V5L7 10H3zm13.5 2c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
                        </svg>
                      </button>`
                    : `<span class="voice-play-btn voice-play-btn--muted" aria-hidden="true">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z"/></svg>
                      </span>`
                }
                <div class="voice-line-body">
                  ${line.context ? `<span class="voice-context-tag">${escText(line.context)}</span>` : ''}
                  <p class="voice-line-quote">${escText(line.text)}</p>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
          ${
            group.lines.length > 8
              ? `<div class="voice-more-wrap">
                  <button type="button" class="voice-more-btn" id="voiceShowMoreBtn">${showAllLines ? 'Show fewer lines' : `Show all ${group.lines.length} lines in "${escText(group.category)}" (+${hiddenCount})`}</button>
                </div>`
              : ''
          }
        `;

        voicePanelEl.querySelectorAll('.voice-play-btn[data-voice-audio]').forEach((btn) => {
          btn.addEventListener('click', () => {
            playVoiceClip(btn.dataset.voiceAudio, btn);
          });
        });

        const moreBtn = document.getElementById('voiceShowMoreBtn');
        if (moreBtn) {
          moreBtn.addEventListener('click', () => {
            showAllLines = !showAllLines;
            renderVoiceCategory();
          });
        }
      }

      renderVoiceCategory();

      if (voicePlayAllBtn) {
        function updatePlayAllAvailability() {
          const curGroup = voiceGroups[activeVoiceCatIdx] || voiceGroups[0];
          const hasAudio = Boolean(curGroup && curGroup.lines.some((l) => Boolean(l.audio)));
          voicePlayAllBtn.hidden = !hasAudio;
        }
        updatePlayAllAvailability();

        voicePlayAllBtn.addEventListener('click', () => {
          if (isPlayingAll) {
            stopActiveVoiceAudio();
            return;
          }
          const group = voiceGroups[activeVoiceCatIdx] || voiceGroups[0];
          if (!group) return;
          if (group.lines.length > 8 && !showAllLines) {
            showAllLines = true;
            renderVoiceCategory();
          }

          const queueBtns = Array.from(voicePanelEl.querySelectorAll('.voice-play-btn[data-voice-audio]'));
          if (!queueBtns.length) return;

          const mySeq = ++playAllSeqId;
          isPlayingAll = true;
          activeVoicePlayAllCancel = resetPlayAllUi;
          voicePlayAllBtn.classList.add('is-playing-all');
          voicePlayAllBtn.setAttribute('aria-pressed', 'true');

          function playStep(idx) {
            if (!isPlayingAll || playAllSeqId !== mySeq || idx >= queueBtns.length) {
              stopActiveVoiceAudio();
              return;
            }
            const btn = queueBtns[idx];
            voicePlayAllBtn.innerHTML = `&#9632; Stop (${idx + 1}/${queueBtns.length})`;
            btn.closest('.voice-line-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

            playVoiceClip(btn.dataset.voiceAudio, btn, {
              preservePlayAll: true,
              onComplete: () => {
                if (!isPlayingAll || playAllSeqId !== mySeq) return;
                if (idx + 1 >= queueBtns.length) {
                  stopActiveVoiceAudio();
                  return;
                }
                activeVoiceGapTimer = window.setTimeout(() => {
                  activeVoiceGapTimer = 0;
                  playStep(idx + 1);
                }, 650);
              },
            });
          }

          playStep(0);
        });
      }

      // Auto-play a random "When selected" voice line upon opening the hero pop-up
      const selectedBasePool = voiceGroups.flatMap((g, catIdx) => {
        const isSelectedTab = /when\s*selected/i.test(g.category);
        const isBaseTab = catIdx === 0 || /^original$/i.test(g.category);
        return g.lines
          .filter((l) => Boolean(l.audio) && (isSelectedTab || (isBaseTab && /when\s*selected/i.test(l.context || ''))))
          .map((l) => l);
      });
      const selectedFallbackPool = selectedBasePool.length
        ? selectedBasePool
        : voiceGroups.flatMap((g) =>
            g.lines.filter((l) => Boolean(l.audio) && (/when\s*selected/i.test(g.category) || /when\s*selected/i.test(l.context || '')))
          );
      if (selectedFallbackPool.length) {
        const greetLine = selectedFallbackPool[Math.floor(Math.random() * selectedFallbackPool.length)];
        const greetBtn = voicePanelEl.querySelector(`.voice-play-btn[data-voice-audio="${CSS.escape(greetLine.audio)}"]`);
        playVoiceClip(greetLine.audio, greetBtn || null);
      }
    }

    heroModalBody.querySelectorAll('.relation-link-card[data-rel-slug]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = HEROES.find((h) => h.slug === btn.dataset.relSlug);
        if (target) openHeroModal(target);
      });
    });

    heroModalBody.scrollTop = 0;
    heroModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeHeroModal() {
    stopActiveVoiceAudio();
    heroModal.hidden = true;
    selectedSlug = null;
    heroesGrid.querySelectorAll('.hero-card').forEach((c) => c.classList.remove('is-selected'));
    document.body.style.overflow = '';
  }

  function stepHeroModal(delta) {
    const list = filteredHeroes.length ? filteredHeroes : HEROES;
    if (!list.length) return;
    const currentIdx = list.findIndex((h) => h.slug === selectedSlug);
    const nextIdx = (currentIdx + delta + list.length) % list.length;
    openHeroModal(list[nextIdx]);
  }

  // Step 4A: Guess Your Favorite Hero Quiz
  function scoreHeroForQuiz() {
    const scored = HEROES.map((hero) => {
      let score = 0;
      for (const ans of quizAnswers) {
        if (ans[hero.faction]) score += ans[hero.faction];
        if (ans[hero.heroClass]) score += ans[hero.heroClass];
        if (ans.heroClass === hero.heroClass) score += 2;
        if (ans.energy && hero.energy === ans.energy) score += 2;
        if (ans.specialEnergy && hero.energy !== 'Shadow Power') score += 3;
        if (ans.counter && ans.counter.includes(hero.slug)) score += 3;
        if (ans.weapon) {
          const words = ans.weapon.split(' ');
          if (words.some((w) => hero.weapon.toLowerCase().includes(w))) score += 2;
        }
      }
      return { hero, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0]?.hero || HEROES[0];
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function pickDistractors(targetHero, count = 3) {
    return shuffleArray(HEROES.filter((h) => h.slug !== targetHero.slug)).slice(0, count);
  }

  // --- Mode 2: SF4 Trivia Challenge ---
  function buildTriviaDeck() {
    const deck = [];
    const shuffledHeroes = shuffleArray(HEROES);
    for (const h of shuffledHeroes) {
      if (deck.length >= 10) break;
      const others = pickDistractors(h, 3);
      const roll = deck.length % 4;
      if (roll === 0 && h.abilities && h.abilities[0]) {
        const ab = h.abilities[0];
        const choices = shuffleArray([h, ...others]);
        deck.push({
          prompt: `Which Shadow Fight 4 hero owns the ability "${ab.name}"?`,
          options: choices.map((c) => c.name),
          answer: h.name,
          explain: `${h.name} (${h.faction}) uses ${ab.name}: ${ab.description.split('.')[0]}.`,
        });
      } else if (roll === 1 && h.weapons && h.weapons.length) {
        const w = h.weapons.find((x) => x.popular) || h.weapons[h.weapons.length - 1];
        const choices = shuffleArray([h, ...others]);
        deck.push({
          prompt: `Which champion wields the "${w.name}" (${w.rarity}) weapon?`,
          options: choices.map((c) => c.name),
          answer: h.name,
          explain: `${w.name} belongs to ${h.name} (${w.weapon}) — ${w.stats}.`,
        });
      } else if (roll === 2 && h.energy && h.energy !== 'Shadow Power') {
        const shadowAlts = shuffleArray(HEROES.filter((x) => x.energy !== h.energy)).slice(0, 3);
        const choices = shuffleArray([h, ...shadowAlts]);
        deck.push({
          prompt: `Which hero channels "${h.energy}" instead of standard Shadow Power?`,
          options: choices.map((c) => c.name),
          answer: h.name,
          explain: `${h.name} (${h.faction}) harnesses ${h.energy}.`,
        });
      } else {
        const maskedFact = h.funFact.replace(new RegExp(h.name, 'gi'), 'this hero');
        const choices = shuffleArray([h, ...others]);
        deck.push({
          prompt: `Who does this lore fact describe? "${maskedFact}"`,
          options: choices.map((c) => c.name),
          answer: h.name,
          explain: `${h.name} — ${h.funFact}`,
        });
      }
    }
    return deck;
  }

  let triviaDeck = buildTriviaDeck();
  let triviaIndex = 0;
  let triviaScore = 0;
  let triviaStreak = 0;
  let triviaPicked = null;

  function renderTriviaQuiz() {
    if (triviaIndex >= triviaDeck.length) {
      const rank =
        triviaScore >= 9
          ? 'Grand Tournament Champion'
          : triviaScore >= 7
            ? 'Shadow Master'
            : triviaScore >= 5
              ? 'Arena Warrior'
              : 'Shadow Recruit';
      quizBody.innerHTML = `
        <div class="quiz-result">
          <div class="quiz-header-bar">
            <div class="quiz-progress">TRIVIA COMPLETE</div>
            <span class="tag tag--gold">${rank}</span>
          </div>
          <div class="quiz-progress-track"><div class="quiz-progress-fill" style="width: 100%"></div></div>
          <div class="quiz-feedback quiz-feedback--correct">
            <strong>Final Score: ${triviaScore} / ${triviaDeck.length}</strong> &mdash; You earned the <strong>${rank}</strong> title in the Shadow Tournament!
          </div>
          <div class="fun-actions">
            <button type="button" class="btn btn--primary btn--sm" id="triviaReplayBtn">Play New 10 Questions</button>
            <button type="button" class="btn btn--ghost btn--sm" id="switchMatchBtn">Try Find Your Hero</button>
          </div>
        </div>
      `;
      document.getElementById('triviaReplayBtn').addEventListener('click', () => {
        triviaDeck = buildTriviaDeck();
        triviaIndex = 0;
        triviaScore = 0;
        triviaStreak = 0;
        triviaPicked = null;
        renderQuiz();
      });
      document.getElementById('switchMatchBtn').addEventListener('click', () => setQuizMode('match'));
      return;
    }

    const q = triviaDeck[triviaIndex];
    const pct = Math.round(((triviaIndex + 1) / triviaDeck.length) * 100);
    const letters = ['A', 'B', 'C', 'D'];
    const isCorrect = triviaPicked === q.answer;

    quizBody.innerHTML = `
      <div class="quiz-header-bar">
        <div class="quiz-progress">Question ${triviaIndex + 1} of ${triviaDeck.length}</div>
        <div class="quiz-score-pills">
          <span class="tag tag--emerald">Score: ${triviaScore}</span>
          ${triviaStreak >= 2 ? `<span class="tag tag--gold">&#128293; ${triviaStreak} Streak</span>` : ''}
        </div>
      </div>
      <div class="quiz-progress-track"><div class="quiz-progress-fill" style="width: ${pct}%"></div></div>
      <p class="quiz-question">${q.prompt}</p>
      <div class="quiz-options">
        ${q.options
          .map((opt, idx) => {
            let cls = '';
            if (triviaPicked !== null) {
              if (opt === q.answer) cls = 'quiz-option--correct';
              else if (opt === triviaPicked) cls = 'quiz-option--wrong';
            }
            return `<button type="button" class="quiz-option ${cls}" data-trivia-opt="${idx}" ${triviaPicked !== null ? 'disabled' : ''}>
              <span class="quiz-option-key">${letters[idx]}</span>
              <span>${opt}</span>
            </button>`;
          })
          .join('')}
      </div>
      ${
        triviaPicked !== null
          ? `<div class="quiz-feedback ${isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}">
              <strong>${isCorrect ? 'Correct!' : `Not quite — it's ${q.answer}.`}</strong> ${q.explain}
            </div>
            <div class="quiz-footer-nav">
              <button type="button" class="btn btn--primary btn--sm" id="triviaNextBtn">${triviaIndex + 1 === triviaDeck.length ? 'See Final Score' : 'Next Question'} &rarr;</button>
            </div>`
          : ''
      }
    `;

    if (triviaPicked === null) {
      quizBody.querySelectorAll('.quiz-option').forEach((btn) => {
        btn.addEventListener('click', () => {
          triviaPicked = q.options[Number(btn.dataset.triviaOpt)];
          if (triviaPicked === q.answer) {
            triviaScore++;
            triviaStreak++;
          } else {
            triviaStreak = 0;
          }
          renderQuiz();
        });
      });
    } else {
      document.getElementById('triviaNextBtn').addEventListener('click', () => {
        triviaIndex++;
        triviaPicked = null;
        renderQuiz();
      });
    }
  }

  // --- Mode 3: Guess the Hero Quote ---
  const QUOTE_HEROES = HEROES.filter((h) => h.quote && h.quote.length > 35);
  let quoteRound = null;
  let quoteScore = 0;
  let quoteStreak = 0;
  let quoteTotal = 0;
  let quotePicked = null;

  function nextQuoteRound() {
    const pool = QUOTE_HEROES.length ? QUOTE_HEROES : HEROES;
    const target = pool[Math.floor(Math.random() * pool.length)];
    const firstWord = target.name.split(' ')[0];
    const masked = target.quote
      .replace(new RegExp(target.name, 'gi'), '[THIS HERO]')
      .replace(new RegExp(`\\b${firstWord}\\b`, 'gi'), '[THIS HERO]');
    const options = shuffleArray([target, ...pickDistractors(target, 3)]);
    quoteRound = { target, masked, options };
    quotePicked = null;
  }
  nextQuoteRound();

  function renderQuoteQuiz() {
    if (!quoteRound) nextQuoteRound();
    const { target, masked, options } = quoteRound;
    const letters = ['A', 'B', 'C', 'D'];
    const isCorrect = quotePicked === target.name;

    quizBody.innerHTML = `
      <div class="quiz-header-bar">
        <div class="quiz-progress">WHOSE LORE QUOTE IS THIS?</div>
        <div class="quiz-score-pills">
          <span class="tag tag--emerald">Score: ${quoteScore}/${quoteTotal}</span>
          ${quoteStreak >= 2 ? `<span class="tag tag--gold">&#128293; ${quoteStreak}</span>` : ''}
        </div>
      </div>
      <blockquote class="quiz-quote-box">&ldquo;${masked}&rdquo;</blockquote>
      <div class="quiz-options">
        ${options
          .map((opt, idx) => {
            let cls = '';
            if (quotePicked !== null) {
              if (opt.name === target.name) cls = 'quiz-option--correct';
              else if (opt.name === quotePicked) cls = 'quiz-option--wrong';
            }
            return `<button type="button" class="quiz-option ${cls}" data-q-opt="${idx}" ${quotePicked !== null ? 'disabled' : ''}>
              <span class="quiz-option-key">${letters[idx]}</span>
              <span>${opt.name} <small style="color:var(--text-muted)">(${opt.faction})</small></span>
            </button>`;
          })
          .join('')}
      </div>
      ${
        quotePicked !== null
          ? `<div class="quiz-feedback ${isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}">
              <strong>${isCorrect ? 'Spot on!' : `It was ${target.name}!`}</strong> ${target.funFact}
            </div>
            <div class="fun-actions" style="margin-top:0.85rem;">
              <button type="button" class="btn btn--primary btn--sm" id="quoteNextBtn">Next Quote &rarr;</button>
              <button type="button" class="btn btn--ghost btn--sm" id="quoteViewHeroBtn">Open ${target.name} Profile</button>
            </div>`
          : ''
      }
    `;

    if (quotePicked === null) {
      quizBody.querySelectorAll('.quiz-option').forEach((btn) => {
        btn.addEventListener('click', () => {
          quotePicked = options[Number(btn.dataset.qOpt)].name;
          quoteTotal++;
          if (quotePicked === target.name) {
            quoteScore++;
            quoteStreak++;
          } else {
            quoteStreak = 0;
          }
          renderQuiz();
        });
      });
    } else {
      document.getElementById('quoteNextBtn').addEventListener('click', () => {
        nextQuoteRound();
        renderQuiz();
      });
      document.getElementById('quoteViewHeroBtn').addEventListener('click', () => openHeroModal(target));
    }
  }

  // --- Mode 4: Who's That Silhouette? ---
  let silRound = null;
  let silScore = 0;
  let silStreak = 0;
  let silTotal = 0;
  let silPicked = null;

  function nextSilhouetteRound() {
    const target = HEROES[Math.floor(Math.random() * HEROES.length)];
    const options = shuffleArray([target, ...pickDistractors(target, 3)]);
    silRound = { target, options };
    silPicked = null;
  }
  nextSilhouetteRound();

  function renderSilhouetteQuiz() {
    if (!silRound) nextSilhouetteRound();
    const { target, options } = silRound;
    const letters = ['A', 'B', 'C', 'D'];
    const revealed = silPicked !== null;
    const isCorrect = silPicked === target.name;

    quizBody.innerHTML = `
      <div class="quiz-header-bar">
        <div class="quiz-progress">WHO&rsquo;S THAT SHADOW FIGHTER?</div>
        <div class="quiz-score-pills">
          <span class="tag tag--emerald">Score: ${silScore}/${silTotal}</span>
          ${silStreak >= 2 ? `<span class="tag tag--gold">&#128293; ${silStreak}</span>` : ''}
        </div>
      </div>

      <div class="silhouette-stage">
        <div class="silhouette-img-wrap ${revealed ? 'is-revealed' : 'is-hidden'}">
          <img src="${target.image}" alt="${revealed ? target.name : 'Mystery Hero Silhouette'}" />
        </div>
        <div class="silhouette-hint">
          <div style="margin-bottom:0.3rem;"><span class="tag">${target.faction}</span> <span class="tag tag--gold">${target.rarity}</span></div>
          <div><strong>Weapon Hint:</strong> ${target.weapon}</div>
          <div><strong>Energy:</strong> ${target.energy}</div>
        </div>
      </div>

      <div class="quiz-options">
        ${options
          .map((opt, idx) => {
            let cls = '';
            if (revealed) {
              if (opt.name === target.name) cls = 'quiz-option--correct';
              else if (opt.name === silPicked) cls = 'quiz-option--wrong';
            }
            return `<button type="button" class="quiz-option ${cls}" data-s-opt="${idx}" ${revealed ? 'disabled' : ''}>
              <span class="quiz-option-key">${letters[idx]}</span>
              <span>${opt.name}</span>
            </button>`;
          })
          .join('')}
      </div>
      ${
        revealed
          ? `<div class="quiz-feedback ${isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}">
              <strong>${isCorrect ? 'Nailed it!' : `It's ${target.name}!`}</strong> ${target.funFact}
            </div>
            <div class="fun-actions" style="margin-top:0.85rem;">
              <button type="button" class="btn btn--primary btn--sm" id="silNextBtn">Next Silhouette &rarr;</button>
              <button type="button" class="btn btn--ghost btn--sm" id="silViewHeroBtn">Open ${target.name} Profile</button>
            </div>`
          : ''
      }
    `;

    if (!revealed) {
      quizBody.querySelectorAll('.quiz-option').forEach((btn) => {
        btn.addEventListener('click', () => {
          silPicked = options[Number(btn.dataset.sOpt)].name;
          silTotal++;
          if (silPicked === target.name) {
            silScore++;
            silStreak++;
          } else {
            silStreak = 0;
          }
          renderQuiz();
        });
      });
    } else {
      document.getElementById('silNextBtn').addEventListener('click', () => {
        nextSilhouetteRound();
        renderQuiz();
      });
      document.getElementById('silViewHeroBtn').addEventListener('click', () => openHeroModal(target));
    }
  }

  function setQuizMode(mode) {
    activeQuizMode = mode;
    quizModeTabs.forEach((t) => {
      const sel = t.dataset.quizMode === mode;
      t.classList.toggle('is-active', sel);
      t.setAttribute('aria-selected', String(sel));
    });
    renderQuiz();
  }

  quizModeTabs.forEach((tab) => {
    tab.addEventListener('click', () => setQuizMode(tab.dataset.quizMode));
  });

  function renderQuiz() {
    if (activeQuizMode === 'trivia') {
      renderTriviaQuiz();
      return;
    }
    if (activeQuizMode === 'quote') {
      renderQuoteQuiz();
      return;
    }
    if (activeQuizMode === 'silhouette') {
      renderSilhouetteQuiz();
      return;
    }
    if (quizIndex >= QUIZ_QUESTIONS.length) {
      const winner = scoreHeroForQuiz();
      quizBody.innerHTML = `
        <div class="quiz-result">
          <div class="quiz-header-bar">
            <div class="quiz-progress">YOUR MATCHED CHAMPION</div>
            <span class="tag tag--emerald">100% MATCHED</span>
          </div>
          <div class="quiz-progress-track"><div class="quiz-progress-fill" style="width: 100%"></div></div>
          <div class="result-hero-row">
            <img src="${winner.image}" alt="${winner.name}" class="result-hero-img" />
            <div>
              <div class="result-badges">
                <span class="tag">${winner.factionIcon ? `<img src="${winner.factionIcon}" alt="" class="mini-fandom-icon" />` : ''}${winner.faction}</span>
                <span class="tag tag--gold">${winner.rarity}</span>
                <span class="tag tag--emerald">&#9733; ${Number(winner.popularity || 8.5).toFixed(1)}</span>
              </div>
              <h4 class="result-hero-name">${winner.name}</h4>
              <p class="result-hero-fact">${winner.funFact}</p>
            </div>
          </div>
          <div class="fun-actions">
            <button type="button" class="btn btn--primary btn--sm" id="quizViewHeroBtn">View ${winner.name}&rsquo;s Full Details</button>
            <button type="button" class="btn btn--ghost btn--sm" id="quizRestartBtn">Retake Quiz</button>
          </div>
        </div>
      `;

      document.getElementById('quizViewHeroBtn').addEventListener('click', () => {
        openHeroModal(winner);
      });

      document.getElementById('quizRestartBtn').addEventListener('click', () => {
        quizIndex = 0;
        quizAnswers = [];
        renderQuiz();
      });
      return;
    }

    const current = QUIZ_QUESTIONS[quizIndex];
    const pct = Math.round(((quizIndex + 1) / QUIZ_QUESTIONS.length) * 100);
    const letters = ['A', 'B', 'C', 'D'];
    quizBody.innerHTML = `
      <div class="quiz-header-bar">
        <div class="quiz-progress">Question ${quizIndex + 1} of ${QUIZ_QUESTIONS.length}</div>
        <span class="quiz-progress">${pct}%</span>
      </div>
      <div class="quiz-progress-track"><div class="quiz-progress-fill" style="width: ${pct}%"></div></div>
      <p class="quiz-question">${current.question}</p>
      <div class="quiz-options">
        ${current.options
          .map(
            (opt, idx) =>
              `<button type="button" class="quiz-option" data-opt="${idx}">
                <span class="quiz-option-key">${letters[idx] || idx + 1}</span>
                <span>${opt.label}</span>
              </button>`
          )
          .join('')}
      </div>
      ${
        quizIndex > 0
          ? `<div class="quiz-footer-nav">
              <button type="button" class="btn btn--ghost btn--sm" id="quizBackBtn">&larr; Previous Question</button>
            </div>`
          : ''
      }
    `;

    quizBody.querySelectorAll('.quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = current.options[Number(btn.dataset.opt)];
        quizAnswers.push(chosen.traits);
        quizIndex++;
        renderQuiz();
      });
    });

    const backBtn = document.getElementById('quizBackBtn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        quizIndex = Math.max(0, quizIndex - 1);
        quizAnswers.pop();
        renderQuiz();
      });
    }
  }

  // Step 4B: Random Hero of the Day + Animated Roulette Spin + 3v3 Dream Team Roll
  function getDailyHeroIndex() {
    const today = new Date().toISOString().slice(0, 10);
    let hash = 0;
    for (let i = 0; i < today.length; i++) {
      hash = (hash * 31 + today.charCodeAt(i)) % 9973;
    }
    return HEROES.length ? hash % HEROES.length : 0;
  }

  let dailyIdx = getDailyHeroIndex();
  let isSpinningHero = false;
  let squadHeroes = [];

  function renderDailyHero(state = 'daily') {
    const hero = HEROES[dailyIdx];
    if (!hero) return;
    const isSquad = state === 'squad' && squadHeroes.length === 3;
    const label =
      state === 'spinning'
        ? 'SPINNING THE ARENA WHEEL...'
        : isSquad
          ? 'YOUR 3v3 ARENA SQUAD'
          : state === 'spun'
            ? 'ROLLED CHAMPION'
            : "TODAY'S FEATURED HERO";
    const stageClass =
      state === 'spinning' ? 'is-spinning' : state === 'spun' || isSquad ? 'is-landed' : '';
    const roles = ['Frontliner', 'Mid', 'Anchor'];

    const stageContent = isSquad
      ? `<div class="squad-grid">
          ${squadHeroes
            .map(
              (member, idx) => `
            <button type="button" class="squad-slot" data-squad-slug="${member.slug}">
              <span class="squad-role">${roles[idx]}</span>
              <img src="${member.image}" alt="${member.name}" />
              <span class="squad-name">${member.name}</span>
              <span class="squad-faction">${member.faction} &bull; &#9733; ${Number(member.popularity || 8.5).toFixed(1)}</span>
            </button>
          `
            )
            .join('')}
        </div>`
      : `<div class="spin-stage ${stageClass}">
          <div class="spin-stage-portrait">
            <img src="${hero.image}" alt="${hero.name}" />
          </div>
          <div>
            <div class="result-badges">
              <span class="tag tag--gold">${hero.factionIcon ? `<img src="${hero.factionIcon}" alt="" class="mini-fandom-icon" />` : ''}${hero.faction}</span>
              <span class="tag">${hero.rarity}</span>
              <span class="tag tag--emerald">&#9733; ${Number(hero.popularity || 8.5).toFixed(1)}</span>
            </div>
            <h4 class="result-hero-name">${hero.name}</h4>
            <p class="result-hero-fact">${hero.funFact}</p>
          </div>
        </div>`;

    dailyHeroBody.innerHTML = `
      <div class="daily-hero-box">
        <div class="quiz-progress">${label}</div>
        ${stageContent}
        <div class="fun-actions">
          ${
            isSquad
              ? `<button type="button" class="btn btn--primary btn--sm" id="spinSquadBtn" ${isSpinningHero ? 'disabled' : ''}>Roll New 3v3 Team</button>
                 <button type="button" class="btn btn--ghost btn--sm" id="spinHeroBtn" ${isSpinningHero ? 'disabled' : ''}>Spin 1 Hero</button>`
              : `<button type="button" class="btn btn--primary btn--sm" id="dailyViewHeroBtn" ${isSpinningHero ? 'disabled' : ''}>View Story &amp; Best Move</button>
                 <button type="button" class="btn btn--ghost btn--sm" id="spinHeroBtn" ${isSpinningHero ? 'disabled' : ''}>${isSpinningHero ? 'Spinning...' : 'Spin Random Hero'}</button>
                 <button type="button" class="btn btn--ghost btn--sm" id="spinSquadBtn" ${isSpinningHero ? 'disabled' : ''}>Roll 3v3 Team</button>`
          }
        </div>
      </div>
    `;

    const viewBtn = document.getElementById('dailyViewHeroBtn');
    if (viewBtn) {
      viewBtn.addEventListener('click', () => {
        if (!isSpinningHero) openHeroModal(HEROES[dailyIdx]);
      });
    }

    dailyHeroBody.querySelectorAll('.squad-slot').forEach((slot) => {
      slot.addEventListener('click', () => {
        const found = HEROES.find((h) => h.slug === slot.dataset.squadSlug);
        if (found) openHeroModal(found);
      });
    });

    document.getElementById('spinHeroBtn').addEventListener('click', () => {
      if (isSpinningHero || HEROES.length < 2) return;
      isSpinningHero = true;
      const targetIdx = (dailyIdx + 1 + Math.floor(Math.random() * (HEROES.length - 1))) % HEROES.length;
      const delays = [55, 65, 75, 90, 110, 135, 165, 200];
      let step = 0;

      function tick() {
        if (step < delays.length) {
          dailyIdx = (dailyIdx + 1 + Math.floor(Math.random() * 4)) % HEROES.length;
          renderDailyHero('spinning');
          setTimeout(tick, delays[step]);
          step++;
        } else {
          dailyIdx = targetIdx;
          isSpinningHero = false;
          renderDailyHero('spun');
        }
      }

      tick();
    });

    const squadBtn = document.getElementById('spinSquadBtn');
    if (squadBtn) {
      squadBtn.addEventListener('click', () => {
        if (isSpinningHero || HEROES.length < 3) return;
        isSpinningHero = true;
        const delays = [55, 75, 100, 135, 175];
        let step = 0;
        function tickSquad() {
          if (step < delays.length) {
            dailyIdx = (dailyIdx + 2) % HEROES.length;
            renderDailyHero('spinning');
            setTimeout(tickSquad, delays[step]);
            step++;
          } else {
            squadHeroes = shuffleArray(HEROES).slice(0, 3);
            isSpinningHero = false;
            renderDailyHero('squad');
          }
        }
        tickSquad();
      });
    }
  }

  // Event Listeners
  document.querySelectorAll('.home-faction-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeFaction = chip.dataset.jumpFaction || 'all';
      factionTabs.forEach((t) => {
        const selected = t.dataset.faction === activeFaction;
        t.classList.toggle('is-active', selected);
        t.setAttribute('aria-selected', String(selected));
      });
      renderHeroes();
      document.getElementById('heroes').scrollIntoView({ behavior: 'smooth' });
    });
  });

  factionTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeFaction = tab.dataset.faction;
      factionTabs.forEach((t) => {
        const selected = t === tab;
        t.classList.toggle('is-active', selected);
        t.setAttribute('aria-selected', String(selected));
      });
      renderHeroes();
    });
  });

  heroSearchInput.addEventListener('input', (e) => {
    heroSearchQuery = e.target.value;
    renderHeroes();
  });

  heroSortSelect.addEventListener('change', (e) => {
    activeSort = e.target.value;
    renderHeroes();
  });

  resetHeroFiltersBtn.addEventListener('click', () => {
    activeFaction = 'all';
    heroSearchQuery = '';
    heroSearchInput.value = '';
    activeSort = 'popular';
    heroSortSelect.value = 'popular';
    factionTabs.forEach((t) => {
      const isAll = t.dataset.faction === 'all';
      t.classList.toggle('is-active', isAll);
      t.setAttribute('aria-selected', String(isAll));
    });
    renderHeroes();
  });

  mobileMenuBtn.addEventListener('click', () => {
    const expanded = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
    mobileMenuBtn.setAttribute('aria-expanded', String(!expanded));
    mobileDrawer.hidden = expanded;
  });

  mobileDrawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
      mobileDrawer.hidden = true;
    });
  });

  heroModalCloseBtn.addEventListener('click', closeHeroModal);
  heroModalBackdrop.addEventListener('click', closeHeroModal);
  heroPrevBtn.addEventListener('click', () => stepHeroModal(-1));
  heroNextBtn.addEventListener('click', () => stepHeroModal(1));

  document.addEventListener('keydown', (e) => {
    if (!heroModal.hidden) {
      if (e.key === 'Escape') closeHeroModal();
      if (e.key === 'ArrowLeft') stepHeroModal(-1);
      if (e.key === 'ArrowRight') stepHeroModal(1);
    }
  });

  // Initial Render
  renderHeroes();
  renderQuiz();
  renderDailyHero('daily');
  wireExternalYouTubeLinks(document);
})();
