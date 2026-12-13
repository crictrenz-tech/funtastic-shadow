(function () {
  const heroesGrid = document.getElementById('heroesGrid');
  const heroesEmpty = document.getElementById('heroesEmpty');
  const heroCountLabel = document.getElementById('heroCountLabel');
  const heroSearchInput = document.getElementById('heroSearch');
  const heroSortSelect = document.getElementById('heroSort');
  const factionTabs = document.querySelectorAll('.hero-faction-tabs .filter-tab');
  const resetHeroFiltersBtn = document.getElementById('resetHeroFiltersBtn');
  const heroModal = document.getElementById('heroModal');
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

  const videoModal = document.getElementById('videoModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalTitle = document.getElementById('modalTitle');
  const modalMeta = document.getElementById('modalMeta');
  const modalPlayer = document.getElementById('modalPlayer');
  const modalExternalLink = document.getElementById('modalExternalLink');

  const HEROES = typeof SF4_HEROES !== 'undefined' ? SF4_HEROES : [];
  let activeFaction = 'all';
  let heroSearchQuery = '';
  let activeSort = 'popular';
  let filteredHeroes = HEROES;
  let selectedSlug = null;

  // Step 4: Guess Your Favorite Hero Quiz Questions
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
      question: '4. What skill level are you aiming for?',
      options: [
        { label: 'Easy to pick up & dominate right away', traits: { heroClass: 'Easy' } },
        { label: 'Balanced tactical play', traits: { heroClass: 'Normal' } },
        { label: 'High-skill mastery with insane outplay potential', traits: { heroClass: 'Hard' } },
      ],
    },
  ];

  let quizIndex = 0;
  let quizAnswers = [];

  function thumbUrl(videoId) {
    return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }

  function openVideoModal(video) {
    modalTitle.textContent = video.title;
    modalMeta.textContent = `${video.tag || 'Arena'} • ${video.duration}`;
    modalExternalLink.href = video.isShort
      ? `https://www.youtube.com/shorts/${video.id}`
      : `https://www.youtube.com/watch?v=${video.id}`;
    modalPlayer.innerHTML = `<iframe
      src="https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0"
      title="${video.title.replace(/"/g, '&quot;')}"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowfullscreen></iframe>`;
    videoModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeVideoModal() {
    videoModal.hidden = true;
    modalPlayer.innerHTML = '';
    document.body.style.overflow = '';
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
                ? `<button type="button" class="card-story-chip" data-story-hero="${hero.slug}" title="Watch ${hero.name} Story Video">&#9654; Story</button>`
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
        const hero = HEROES.find((h) => h.slug === chip.dataset.storyHero);
        if (hero && hero.storyVideo) {
          openVideoModal({
            ...hero.storyVideo,
            tag: `${hero.name} Story`,
          });
        }
      });
    });
  }

  // Step 3: Show Hero Details in a Pop-up Modal (Story, Best Move, Strengths, Weaknesses)
  function openHeroModal(hero) {
    selectedSlug = hero.slug;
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
              <button type="button" class="hero-video-mini" data-video-id="${v.id}">
                <div class="hero-video-mini-thumb">
                  <img src="${thumbUrl(v.id)}" alt="${v.title}" loading="lazy" />
                  <span class="duration-chip">${v.duration}</span>
                </div>
                <div class="hero-video-mini-body">
                  <div class="hero-video-mini-title">${v.title}</div>
                  <div class="hero-video-mini-meta">${v.tag || 'Gameplay'}${v.views ? ` &bull; ${v.views}` : ''}</div>
                </div>
              </button>
            `
              )
              .join('')}
          </div>
        </div>`
      : '';

    const storyVideoHtml = hero.storyVideo
      ? `<button type="button" class="story-video-card" id="heroStoryVideoBtn">
          <div class="story-video-thumb">
            <img src="${thumbUrl(hero.storyVideo.id)}" alt="${hero.storyVideo.title}" loading="lazy" />
            <span class="story-play-dot" aria-hidden="true">&#9654;</span>
            <span class="duration-chip">${hero.storyVideo.duration}</span>
          </div>
          <div class="story-video-info">
            <span class="story-video-kicker">${hero.storyVideo.exact ? `${hero.name} Official Channel Story` : 'Shadow Fight Lore Episode'}</span>
            <span class="story-video-title">${hero.storyVideo.title}</span>
            <span class="story-video-meta">${hero.storyVideo.views} &bull; @FunTasticShadow</span>
          </div>
        </button>`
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

    heroModalBody.innerHTML = `
      <div class="hero-modal-top-row">
        <div class="details-portrait-box" data-faction="${hero.faction}">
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
        armoryContent.innerHTML = `
          <p class="armory-hint">Click any skin to preview it in the portrait above &bull; <strong style="color:var(--gold-bright)">&#9733; Popular</strong> marks community-favorite skins.</p>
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
                <div class="skin-item-name">${s.name}</div>
              </button>
            `
              )
              .join('')}
          </div>
        `;
        armoryContent.querySelectorAll('.skin-item').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedSkinIdx = Number(btn.dataset.skinIdx);
            const chosen = skins[selectedSkinIdx];
            if (chosen && modalPortraitImg) {
              modalPortraitImg.src = chosen.image;
              modalPortraitImg.alt = `${hero.name} — ${chosen.name}`;
            }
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

    heroModalBody.querySelectorAll('.hero-video-mini').forEach((btn) => {
      btn.addEventListener('click', () => {
        const vid = findVideosForHero(hero).find((v) => v.id === btn.dataset.videoId);
        if (vid) {
          closeHeroModal();
          openVideoModal(vid);
        }
      });
    });

    const storyBtn = document.getElementById('heroStoryVideoBtn');
    if (storyBtn && hero.storyVideo) {
      storyBtn.addEventListener('click', () => {
        closeHeroModal();
        openVideoModal({
          ...hero.storyVideo,
          tag: `${hero.name} Story`,
        });
      });
    }

    heroModalBody.scrollTop = 0;
    heroModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeHeroModal() {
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

  function renderQuiz() {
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

  // Step 4B: Random Hero of the Day + Animated Roulette Spin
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

  function renderDailyHero(state = 'daily') {
    const hero = HEROES[dailyIdx];
    if (!hero) return;
    const label =
      state === 'spinning'
        ? 'SPINNING THE ARENA WHEEL...'
        : state === 'spun'
          ? 'ROLLED CHAMPION'
          : "TODAY'S FEATURED HERO";
    const stageClass =
      state === 'spinning' ? 'is-spinning' : state === 'spun' ? 'is-landed' : '';

    dailyHeroBody.innerHTML = `
      <div class="daily-hero-box">
        <div class="quiz-progress">${label}</div>
        <div class="spin-stage ${stageClass}">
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
        </div>
        <div class="fun-actions">
          <button type="button" class="btn btn--primary btn--sm" id="dailyViewHeroBtn" ${isSpinningHero ? 'disabled' : ''}>View Story &amp; Best Move</button>
          <button type="button" class="btn btn--ghost btn--sm" id="spinHeroBtn" ${isSpinningHero ? 'disabled' : ''}>${isSpinningHero ? 'Spinning...' : 'Spin Random Hero'}</button>
        </div>
      </div>
    `;

    document.getElementById('dailyViewHeroBtn').addEventListener('click', () => {
      if (!isSpinningHero) openHeroModal(HEROES[dailyIdx]);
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

  modalCloseBtn.addEventListener('click', closeVideoModal);
  modalBackdrop.addEventListener('click', closeVideoModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !videoModal.hidden) closeVideoModal();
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
})();
