(function () {
  const ROOT = document.documentElement.dataset.root || './';
  const PAGE_HERO_SLUG = document.documentElement.dataset.heroSlug || '';
  const HEROES = typeof SF4_HEROES !== 'undefined' ? SF4_HEROES : [];

  function assetUrl(p) {
    if (!p) return '';
    if (/^(https?:|data:|\/)/i.test(p)) return p;
    return ROOT + p.replace(/^\.\//, '');
  }

  function heroPageUrl(slug) {
    return `${ROOT}heroes/${slug}/`;
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const heroesGrid = document.getElementById('heroesGrid');
  const featuredHeroesGrid = document.getElementById('featuredHeroesGrid');
  const heroesEmpty = document.getElementById('heroesEmpty');
  const heroCountLabel = document.getElementById('heroCountLabel');
  const heroSearchInput = document.getElementById('heroSearch');
  const heroSortSelect = document.getElementById('heroSort');
  const factionTabs = document.querySelectorAll('.hero-faction-tabs .filter-tab');
  const resetHeroFiltersBtn = document.getElementById('resetHeroFiltersBtn');

  const quizBody = document.getElementById('quizBody');
  const dailyHeroBody = document.getElementById('dailyHeroBody');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  let activeFaction = 'all';
  let heroSearchQuery = '';
  let activeSort = 'popular';
  let filteredHeroes = HEROES;

  // Multi-Mode Quiz Arena + 3v3 Squad Spin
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

  function openExternalYouTube(webUrl) {
    if (!webUrl) return;
    if (/Android/i.test(navigator.userAgent || '')) {
      window.location.href = toAndroidYoutubeIntent(webUrl);
    } else {
      window.open(webUrl, '_blank', 'noopener,noreferrer');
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

  function wireStoryChipTriggers(root = document) {
    root.querySelectorAll('.card-story-chip[data-yt-url]').forEach((chip) => {
      if (chip.dataset.ytChipBound === '1') return;
      chip.dataset.ytChipBound = '1';
      const trigger = (e) => {
        e.preventDefault();
        e.stopPropagation();
        openExternalYouTube(chip.dataset.ytUrl);
      };
      chip.addEventListener('click', trigger);
      chip.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') trigger(e);
      });
    });
  }

  function buildHeroCardHtml(hero) {
    const score = Number(hero.popularity || 8.5).toFixed(1);
    const pct = Math.min(100, Math.max(50, Math.round(Number(score) * 10)));
    const abilityIconsHtml = (hero.abilities || [])
      .filter((a) => a.icon)
      .slice(0, 3)
      .map(
        (a) =>
          `<img src="${assetUrl(a.icon)}" alt="${escHtml(a.name)}" title="${escHtml(a.name)}" class="card-ability-icon" loading="lazy" />`
      )
      .join('');
    const hasExactStory = hero.storyVideo && hero.storyVideo.exact;
    return `
      <a href="${heroPageUrl(hero.slug)}" class="hero-card" data-slug="${hero.slug}" data-faction="${escHtml(hero.faction)}">
        <div class="hero-card-stage">
          <div class="hero-card-overlay-top">
            <span class="rarity-badge rarity-badge--${escHtml(hero.rarity)}">
              ${hero.rarityIcon ? `<img src="${assetUrl(hero.rarityIcon)}" alt="" class="mini-fandom-icon" />` : ''}
              ${escHtml(hero.rarity)}
            </span>
            <span class="pop-badge" title="${escHtml(hero.popularityLabel || 'Community Popularity')}">&#9733; ${score}</span>
          </div>
          <img src="${assetUrl(hero.image)}" alt="${escHtml(hero.name)}" class="hero-card-art-img" loading="lazy" />
        </div>
        <div class="hero-card-body">
          <div class="hero-card-kicker-row">
            <span class="hero-card-kicker">
              ${hero.factionIcon ? `<img src="${assetUrl(hero.factionIcon)}" alt="" class="mini-fandom-icon" />` : ''}
              ${escHtml(hero.faction)} &bull; ${escHtml(hero.heroClass)}
            </span>
            ${
              hasExactStory
                ? `<span role="button" tabindex="0" class="card-story-chip" data-yt-url="${escHtml(youtubeWatchUrl(hero.storyVideo))}" title="Watch ${escHtml(hero.name)} Story in YouTube App">&#9654; Story</span>`
                : abilityIconsHtml
                  ? `<div class="card-ability-icons">${abilityIconsHtml}</div>`
                  : ''
            }
          </div>
          <h3 class="hero-card-name">${escHtml(hero.name)}</h3>
          <p class="hero-card-fact">${escHtml(hero.funFact)}</p>
          <div class="hero-pop-footer">
            <div class="pop-meter-row">
              <span>${escHtml(hero.popularityLabel || 'Popularity')}</span>
              <span class="pop-meter-score">${score} / 10</span>
            </div>
            <div class="pop-bar-track">
              <div class="pop-bar-fill" style="width: ${pct}%"></div>
            </div>
          </div>
        </div>
      </a>
    `;
  }

  function renderHeroes() {
    if (!heroesGrid) return;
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

    if (heroCountLabel) {
      heroCountLabel.textContent = `Showing ${filteredHeroes.length} of ${HEROES.length} heroes`;
    }

    if (filteredHeroes.length === 0) {
      heroesGrid.innerHTML = '';
      if (heroesEmpty) heroesEmpty.hidden = false;
      return;
    }

    if (heroesEmpty) heroesEmpty.hidden = true;
    heroesGrid.innerHTML = filteredHeroes.map(buildHeroCardHtml).join('');
    wireStoryChipTriggers(heroesGrid);
    wireExternalYouTubeLinks(heroesGrid);
  }

  function renderFeaturedHeroes() {
    if (!featuredHeroesGrid || !HEROES.length) return;
    const topSix = [...HEROES]
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 6);
    featuredHeroesGrid.innerHTML = topSix.map(buildHeroCardHtml).join('');
    wireStoryChipTriggers(featuredHeroesGrid);
    wireExternalYouTubeLinks(featuredHeroesGrid);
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
    document.querySelector('.details-portrait-box')?.classList.remove('is-speaking');
  }

  function hydrateHeroPage(hero) {
    const heroPageMain = document.getElementById('heroPageMain');
    if (!hero || !heroPageMain) return;

    heroPageMain.style.setProperty('--hero-doodle-bg', buildHeroDoodleDataUri(hero, 0.14));
    const portraitBox = heroPageMain.querySelector('.details-portrait-box');
    if (portraitBox) {
      portraitBox.style.setProperty('--hero-doodle-portrait', buildHeroDoodleDataUri(hero, 0.24));
    }

    // Wire interactive Skins & Weapons armory
    const skins = hero.skins || [];
    const weapons = hero.weapons || [];
    const armoryContent = document.getElementById('armoryPanelContent');
    const modalPortraitImg = document.getElementById('modalPortraitImg');
    let activeArmoryTab = skins.length ? 'skins' : 'weapons';
    let activeWeaponRarity = 'all';
    let selectedSkinIdx = 0;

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
          <img src="${assetUrl(chosen.image)}" alt="${escHtml(chosen.name)}" />
        </div>
        <div class="skin-lore-body">
          <div class="skin-lore-head">
            <strong class="skin-lore-title">${escHtml(chosen.name)}</strong>
            <span class="skin-rarity-tag skin-rarity-tag--${escHtml(chosen.rarity)}" style="position:static;">${escHtml(chosen.rarity)}</span>
            ${matchedWeapon ? `<span class="skin-lore-weapon">Paired Weapon: ${escHtml(matchedWeapon.name)}</span>` : ''}
          </div>
          <p class="skin-lore-text">${escHtml(chosen.lore)}</p>
        </div>
      `;
    }

    function wireSkinItemClicks() {
      if (!armoryContent) return;
      armoryContent.querySelectorAll('.skin-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedSkinIdx = Number(btn.dataset.skinIdx);
          const chosen = skins[selectedSkinIdx];
          if (chosen && modalPortraitImg) {
            modalPortraitImg.src = assetUrl(chosen.image);
            modalPortraitImg.alt = `${hero.name} — ${chosen.name}`;
          }
          updateSkinLorePanel(chosen);
          armoryContent.querySelectorAll('.skin-item').forEach((b) => {
            b.classList.toggle('is-active', Number(b.dataset.skinIdx) === selectedSkinIdx);
          });
        });
      });
    }

    function renderArmory() {
      if (!armoryContent) return;
      if (activeArmoryTab === 'skins') {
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
                  <img src="${assetUrl(s.image)}" alt="${escHtml(s.name)}" loading="lazy" />
                  <span class="skin-rarity-tag skin-rarity-tag--${escHtml(s.rarity)}">${escHtml(s.rarity)}</span>
                  ${s.popular ? '<span class="skin-popular-tag">&#9733; Popular</span>' : ''}
                </div>
                <div class="skin-item-foot">
                  <span class="skin-item-name">${escHtml(s.name)}</span>
                  ${s.lore ? '<span class="skin-lore-tag">Lore</span>' : ''}
                </div>
              </button>
            `
              )
              .join('')}
          </div>
        `;
        updateSkinLorePanel(skins[selectedSkinIdx]);
        wireSkinItemClicks();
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
                        `<button type="button" class="weapon-filter-pill ${r === activeWeaponRarity ? 'is-active' : ''}" data-wr="${escHtml(r)}">${r === 'all' ? `All (${weapons.length})` : escHtml(r)}</button>`
                    )
                    .join('')}
                </div>`
              : ''
          }
          <div class="weapons-grid">
            ${visibleWeapons
              .map(
                (w) => `
              <div class="weapon-item weapon-item--${escHtml(w.rarity)} ${w.popular ? 'weapon-item--popular' : ''}">
                <div class="weapon-item-thumb">
                  ${
                    w.image
                      ? `<img src="${assetUrl(w.image)}" alt="${escHtml(w.name)}" loading="lazy" />`
                      : `<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.92 5L5 6.92l6.17 6.17-1.41 1.41 1.42 1.42 1.41-1.41 1.41 1.41 1.42-1.42-1.41-1.41L20.18 6.5 18.76 5.08 12.59 11.25 6.92 5z"/></svg>`
                  }
                </div>
                <div class="weapon-item-info">
                  <div class="weapon-item-top">
                    <span class="weapon-item-name">${escHtml(w.name)}</span>
                    <span class="skin-rarity-tag skin-rarity-tag--${escHtml(w.rarity)}" style="position:static;">${escHtml(w.rarity)}</span>
                    ${w.popular ? '<span class="weapon-popular-tag">&#9733; Popular</span>' : ''}
                  </div>
                  <div class="weapon-item-stats">${escHtml(w.stats)}</div>
                  ${w.ability ? `<p class="weapon-item-ability">${escHtml(w.ability)}</p>` : ''}
                  ${w.includedSkin ? `<span class="weapon-item-skin">Included with ${escHtml(w.includedSkin)}</span>` : ''}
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

    heroPageMain.querySelectorAll('.armory-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeArmoryTab = tab.dataset.armoryTab;
        heroPageMain.querySelectorAll('.armory-tab').forEach((t) => {
          const sel = t === tab;
          t.classList.toggle('is-active', sel);
          t.setAttribute('aria-selected', String(sel));
        });
        renderArmory();
      });
    });

    if (armoryContent) {
      updateSkinLorePanel(skins[selectedSkinIdx]);
      wireSkinItemClicks();
    }

    // Wire interactive Voice Lines tabs, Play All, and greeting
    const voiceGroups = Array.isArray(hero.voiceLines) ? hero.voiceLines : [];
    const voiceTabsEl = document.getElementById('voiceCategoryTabs');
    const voicePanelEl = document.getElementById('voiceLinesPanel');
    const voicePlayAllBtn = document.getElementById('voicePlayAllBtn');
    const heroGreetingBtn = document.getElementById('heroGreetingBtn');

    if (voiceGroups.length && voiceTabsEl && voicePanelEl) {
      let activeVoiceCatIdx = voiceGroups.findIndex((g) => /selected|battle|fight/i.test(g.category));
      if (activeVoiceCatIdx < 0) activeVoiceCatIdx = 0;
      let showAllLines = false;
      let isPlayingAll = false;
      let playAllSeqId = 0;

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

      function playVoiceClip(rawUrl, btn, { onComplete, preservePlayAll = false } = {}) {
        const url = assetUrl(rawUrl);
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
          const portraitBoxEl = heroPageMain.querySelector('.details-portrait-box');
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
              `<button type="button" class="voice-tab ${idx === activeVoiceCatIdx ? 'is-active' : ''}" data-voice-cat="${idx}" role="tab" aria-selected="${idx === activeVoiceCatIdx}">${escHtml(g.category)} (${g.lines.length})</button>`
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
                    ? `<button type="button" class="voice-play-btn" data-voice-audio="${escHtml(line.audio)}" aria-label="Play voice line ${idx + 1}" aria-pressed="false" title="Play voice line">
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
                  ${line.context ? `<span class="voice-context-tag">${escHtml(line.context)}</span>` : ''}
                  <p class="voice-line-quote">${escHtml(line.text)}</p>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
          ${
            group.lines.length > 8
              ? `<div class="voice-more-wrap">
                  <button type="button" class="voice-more-btn" id="voiceShowMoreBtn">${showAllLines ? 'Show fewer lines' : `Show all ${group.lines.length} lines in "${escHtml(group.category)}" (+${hiddenCount})`}</button>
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
        const curGroup = voiceGroups[activeVoiceCatIdx] || voiceGroups[0];
        voicePlayAllBtn.hidden = !(curGroup && curGroup.lines.some((l) => Boolean(l.audio)));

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

      const selectedBasePool = voiceGroups.flatMap((g, catIdx) => {
        const isSelectedTab = /when\s*selected/i.test(g.category);
        const isBaseTab = catIdx === 0 || /^original$/i.test(g.category);
        return g.lines.filter(
          (l) => Boolean(l.audio) && (isSelectedTab || (isBaseTab && /when\s*selected/i.test(l.context || '')))
        );
      });
      const greetingPool = selectedBasePool.length
        ? selectedBasePool
        : voiceGroups.flatMap((g) =>
            g.lines.filter(
              (l) => Boolean(l.audio) && (/when\s*selected/i.test(g.category) || /when\s*selected/i.test(l.context || ''))
            )
          );

      function playRandomGreeting() {
        if (!greetingPool.length) return;
        const pick = greetingPool[Math.floor(Math.random() * greetingPool.length)];
        const matchBtn = voicePanelEl.querySelector(`.voice-play-btn[data-voice-audio="${CSS.escape(pick.audio)}"]`);
        playVoiceClip(pick.audio, matchBtn || null);
      }

      if (heroGreetingBtn) {
        if (!greetingPool.length) heroGreetingBtn.hidden = true;
        else heroGreetingBtn.addEventListener('click', playRandomGreeting);
      }

      playRandomGreeting();
    }

    wireExternalYouTubeLinks(heroPageMain);
  }

  // Multi-Mode Hero Quiz + Random Hero of the Day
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
          explain: `${w.name} belongs to ${h.name} (${h.weapon}) — ${w.stats}.`,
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

  let triviaDeck = HEROES.length ? buildTriviaDeck() : [];
  let triviaIndex = 0;
  let triviaScore = 0;
  let triviaStreak = 0;
  let triviaPicked = null;

  function renderTriviaQuiz() {
    if (!quizBody) return;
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
      <p class="quiz-question">${escHtml(q.prompt)}</p>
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
              <span>${escHtml(opt)}</span>
            </button>`;
          })
          .join('')}
      </div>
      ${
        triviaPicked !== null
          ? `<div class="quiz-feedback ${isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}">
              <strong>${isCorrect ? 'Correct!' : `Not quite — it's ${escHtml(q.answer)}.`}</strong> ${escHtml(q.explain)}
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

  const QUOTE_HEROES = HEROES.filter((h) => h.quote && h.quote.length > 35);
  let quoteRound = null;
  let quoteScore = 0;
  let quoteStreak = 0;
  let quoteTotal = 0;
  let quotePicked = null;

  function nextQuoteRound() {
    if (!HEROES.length) return;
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

  function renderQuoteQuiz() {
    if (!quizBody || !HEROES.length) return;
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
      <blockquote class="quiz-quote-box">&ldquo;${escHtml(masked)}&rdquo;</blockquote>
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
              <span>${escHtml(opt.name)} <small style="color:var(--text-muted)">(${escHtml(opt.faction)})</small></span>
            </button>`;
          })
          .join('')}
      </div>
      ${
        quotePicked !== null
          ? `<div class="quiz-feedback ${isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}">
              <strong>${isCorrect ? 'Spot on!' : `It was ${escHtml(target.name)}!`}</strong> ${escHtml(target.funFact)}
            </div>
            <div class="fun-actions" style="margin-top:0.85rem;">
              <button type="button" class="btn btn--primary btn--sm" id="quoteNextBtn">Next Quote &rarr;</button>
              <a href="${heroPageUrl(target.slug)}" class="btn btn--ghost btn--sm">Open ${escHtml(target.name)} Page</a>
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
    }
  }

  let silRound = null;
  let silScore = 0;
  let silStreak = 0;
  let silTotal = 0;
  let silPicked = null;

  function nextSilhouetteRound() {
    if (!HEROES.length) return;
    const target = HEROES[Math.floor(Math.random() * HEROES.length)];
    const options = shuffleArray([target, ...pickDistractors(target, 3)]);
    silRound = { target, options };
    silPicked = null;
  }

  function renderSilhouetteQuiz() {
    if (!quizBody || !HEROES.length) return;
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
          <img src="${assetUrl(target.image)}" alt="${revealed ? escHtml(target.name) : 'Mystery Hero Silhouette'}" />
        </div>
        <div class="silhouette-hint">
          <div style="margin-bottom:0.3rem;"><span class="tag">${escHtml(target.faction)}</span> <span class="tag tag--gold">${escHtml(target.rarity)}</span></div>
          <div><strong>Weapon Hint:</strong> ${escHtml(target.weapon)}</div>
          <div><strong>Energy:</strong> ${escHtml(target.energy)}</div>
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
              <span>${escHtml(opt.name)}</span>
            </button>`;
          })
          .join('')}
      </div>
      ${
        revealed
          ? `<div class="quiz-feedback ${isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}">
              <strong>${isCorrect ? 'Nailed it!' : `It's ${escHtml(target.name)}!`}</strong> ${escHtml(target.funFact)}
            </div>
            <div class="fun-actions" style="margin-top:0.85rem;">
              <button type="button" class="btn btn--primary btn--sm" id="silNextBtn">Next Silhouette &rarr;</button>
              <a href="${heroPageUrl(target.slug)}" class="btn btn--ghost btn--sm">Open ${escHtml(target.name)} Page</a>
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
    if (!quizBody || !HEROES.length) return;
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
            <img src="${assetUrl(winner.image)}" alt="${escHtml(winner.name)}" class="result-hero-img" />
            <div>
              <div class="result-badges">
                <span class="tag">${winner.factionIcon ? `<img src="${assetUrl(winner.factionIcon)}" alt="" class="mini-fandom-icon" />` : ''}${escHtml(winner.faction)}</span>
                <span class="tag tag--gold">${escHtml(winner.rarity)}</span>
                <span class="tag tag--emerald">&#9733; ${Number(winner.popularity || 8.5).toFixed(1)}</span>
              </div>
              <h4 class="result-hero-name">${escHtml(winner.name)}</h4>
              <p class="result-hero-fact">${escHtml(winner.funFact)}</p>
            </div>
          </div>
          <div class="fun-actions">
            <a href="${heroPageUrl(winner.slug)}" class="btn btn--primary btn--sm">View ${escHtml(winner.name)}&rsquo;s Full Page</a>
            <button type="button" class="btn btn--ghost btn--sm" id="quizRestartBtn">Retake Quiz</button>
          </div>
        </div>
      `;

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
      <p class="quiz-question">${escHtml(current.question)}</p>
      <div class="quiz-options">
        ${current.options
          .map(
            (opt, idx) =>
              `<button type="button" class="quiz-option" data-opt="${idx}">
                <span class="quiz-option-key">${letters[idx] || idx + 1}</span>
                <span>${escHtml(opt.label)}</span>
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

  // Random Hero of the Day + Animated Roulette Spin + 3v3 Dream Team Roll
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
    if (!dailyHeroBody) return;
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
            <a href="${heroPageUrl(member.slug)}" class="squad-slot">
              <span class="squad-role">${roles[idx]}</span>
              <img src="${assetUrl(member.image)}" alt="${escHtml(member.name)}" />
              <span class="squad-name">${escHtml(member.name)}</span>
              <span class="squad-faction">${escHtml(member.faction)} &bull; &#9733; ${Number(member.popularity || 8.5).toFixed(1)}</span>
            </a>
          `
            )
            .join('')}
        </div>`
      : `<div class="spin-stage ${stageClass}">
          <div class="spin-stage-portrait">
            <img src="${assetUrl(hero.image)}" alt="${escHtml(hero.name)}" />
          </div>
          <div>
            <div class="result-badges">
              <span class="tag tag--gold">${hero.factionIcon ? `<img src="${assetUrl(hero.factionIcon)}" alt="" class="mini-fandom-icon" />` : ''}${escHtml(hero.faction)}</span>
              <span class="tag">${escHtml(hero.rarity)}</span>
              <span class="tag tag--emerald">&#9733; ${Number(hero.popularity || 8.5).toFixed(1)}</span>
            </div>
            <h4 class="result-hero-name">${escHtml(hero.name)}</h4>
            <p class="result-hero-fact">${escHtml(hero.funFact)}</p>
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
              : `<a href="${heroPageUrl(hero.slug)}" class="btn btn--primary btn--sm">View Story &amp; Best Move</a>
                 <button type="button" class="btn btn--ghost btn--sm" id="spinHeroBtn" ${isSpinningHero ? 'disabled' : ''}>${isSpinningHero ? 'Spinning...' : 'Spin Random Hero'}</button>
                 <button type="button" class="btn btn--ghost btn--sm" id="spinSquadBtn" ${isSpinningHero ? 'disabled' : ''}>Roll 3v3 Team</button>`
          }
        </div>
      </div>
    `;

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

  // Event Listeners (Roster Filters & Mobile Menu)
  if (heroesGrid) {
    const params = new URLSearchParams(window.location.search);
    const paramFaction = params.get('faction');
    if (paramFaction && ['Legion', 'Dynasty', 'Heralds'].includes(paramFaction)) {
      activeFaction = paramFaction;
      factionTabs.forEach((t) => {
        const selected = t.dataset.faction === activeFaction;
        t.classList.toggle('is-active', selected);
        t.setAttribute('aria-selected', String(selected));
      });
    }
    const paramQ = params.get('q');
    if (paramQ && heroSearchInput) {
      heroSearchQuery = paramQ;
      heroSearchInput.value = paramQ;
    }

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

    if (heroSearchInput) {
      heroSearchInput.addEventListener('input', (e) => {
        heroSearchQuery = e.target.value;
        renderHeroes();
      });
    }

    if (heroSortSelect) {
      heroSortSelect.addEventListener('change', (e) => {
        activeSort = e.target.value;
        renderHeroes();
      });
    }

    if (resetHeroFiltersBtn) {
      resetHeroFiltersBtn.addEventListener('click', () => {
        activeFaction = 'all';
        heroSearchQuery = '';
        if (heroSearchInput) heroSearchInput.value = '';
        activeSort = 'popular';
        if (heroSortSelect) heroSortSelect.value = 'popular';
        factionTabs.forEach((t) => {
          const isAll = t.dataset.faction === 'all';
          t.classList.toggle('is-active', isAll);
          t.setAttribute('aria-selected', String(isAll));
        });
        renderHeroes();
      });
    }

    renderHeroes();
  }

  if (mobileMenuBtn && mobileDrawer) {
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
  }

  if (featuredHeroesGrid) renderFeaturedHeroes();

  if (quizBody) {
    const qModeParam = new URLSearchParams(window.location.search).get('mode');
    if (qModeParam && ['match', 'trivia', 'quote', 'silhouette'].includes(qModeParam)) {
      setQuizMode(qModeParam);
    } else {
      renderQuiz();
    }
  }

  if (dailyHeroBody) renderDailyHero('daily');

  if (PAGE_HERO_SLUG) {
    const pageHero = HEROES.find((h) => h.slug === PAGE_HERO_SLUG);
    if (pageHero) hydrateHeroPage(pageHero);
  }

  wireExternalYouTubeLinks(document);
})();
