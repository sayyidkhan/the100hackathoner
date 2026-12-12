for (const exhibit of document.querySelectorAll('[data-project-exhibit]')) {
  if (!exhibit.dataset.model) {
    const applyArtworkTheme = () => {
      const source = exhibit.querySelector('[data-dark-art]');
      if (source) source.media = document.documentElement.dataset.theme === 'dark' ? 'all' : 'not all';
    };
    document.addEventListener('site:theme-change', applyArtworkTheme);
    applyArtworkTheme();
    continue;
  }
  const artwork = exhibit.querySelector('[data-art]');
  const stage = exhibit.querySelector('[data-scene]');
  const controls = exhibit.querySelector('[data-controls]');
  const status = exhibit.querySelector('[data-status]');
  const story = exhibit.querySelector('[data-story]');
  const storyStep = story?.querySelector('[data-story-step]');
  const storyTitle = story?.querySelector('[data-story-title]');
  const storyDetail = story?.querySelector('[data-story-detail]');
  const speechBubble = stage.querySelector('[data-scene-speech]');
  let speakingId = null;
  const modes = [...exhibit.querySelectorAll('[data-mode]')];
  const walkthrough = exhibit.querySelector('[data-walkthrough]');
  const stepButtons = [...exhibit.querySelectorAll('[data-story-select]')];
  const autoSteps = exhibit.querySelector('[data-story-auto]');
  const pause = exhibit.querySelector('[data-pause]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let scene;
  let loading;
  let requested = 'artwork';
  let paused = reduced.matches;
  let manuallyPaused = false;
  let failed = false;
  const travelRange = exhibit.querySelector('[data-travel-range]');
  const flythrough = exhibit.querySelector('[data-flythrough]');
  const travelStops = [...exhibit.querySelectorAll('[data-travel-stop]')];
  const query = new URLSearchParams(location.search);
  const startingStop = travelStops.find(stop => stop.dataset.stopId === query.get('stop'));
  let introPending = Boolean(flythrough && !startingStop && query.get('view') !== 'artwork');
  let introObserver;
  const baseJump = stage.querySelector('[data-base-jump]');
  const locationLabel = stage.querySelector('[data-travel-location]');
  const integrity = stage.querySelector('[data-dc-integrity]');
  const meter = integrity?.querySelector('[data-dc-meter]');
  const reading = integrity?.querySelector('[data-dc-reading]');
  const enemyIntegrity = integrity?.querySelector('[data-enemy-integrity]');
  const enemyReading = enemyIntegrity?.querySelector('[data-enemy-reading]');
  const enemyMeter = enemyIntegrity?.querySelector('[data-enemy-meter]');
  const condition = integrity?.querySelector('[data-dc-condition]');
  const stopped = integrity?.querySelector('[data-creeps-stopped]');
  const restartBattle = integrity?.querySelector('[data-restart-battle]');
  const counterPanel = stage.querySelector('[data-counter-panel]');
  const counterToggle = stage.querySelector('[data-counter-toggle]');
  const counterClose = stage.querySelector('[data-counter-close]');
  const deployPack = stage.querySelector('[data-deploy-pack]');
  const attackEnergy = stage.querySelector('[data-attack-energy]');
  const enemyHP = stage.querySelector('[data-enemy-hp]');
  const attackHint = stage.querySelector('[data-attack-hint]');
  const packStatus = stage.querySelector('[data-pack-status]');
  const stepBattle = controls.querySelector('[data-step-battle]');
  let battleEnded = false;
  let previousAttackReadout = '';
  function selectEnemyBase() {
    scene?.setFlythrough(false);
    counterPanel.hidden = false;
    counterToggle.setAttribute('aria-expanded', 'true');
    (deployPack.disabled ? counterClose : deployPack).focus({ preventScroll: true });
  }
  function closeCounterattack() {
    counterPanel.hidden = true;
    counterToggle.setAttribute('aria-expanded', 'false');
    counterToggle.focus({ preventScroll: true });
  }
  counterToggle?.addEventListener('click', selectEnemyBase);
  counterClose?.addEventListener('click', closeCounterattack);
  counterPanel?.addEventListener('keydown', event => { if (event.key === 'Escape') closeCounterattack(); });
  deployPack?.addEventListener('click', () => { if (scene?.sendGruntPack()) closeCounterattack(); });
  stepBattle?.addEventListener('click', () => scene?.stepBattle());

  function showCoreHealth(readout, bar, health, maxHealth) {
    const value = health + '/' + maxHealth;
    if (readout.textContent === value) return;
    readout.textContent = value;
    bar.setAttribute('aria-valuenow', String(health));
    bar.setAttribute('aria-valuemax', String(maxHealth));
    bar.setAttribute('aria-valuetext', health + ' of ' + maxHealth + ' hit points');
    bar.firstElementChild.style.transform = 'scaleX(' + health / maxHealth + ')';
  }

  function showCounterattack(offense, home) {
    const readout = [offense.health, home.health, offense.energy, Math.ceil(offense.cooldown), offense.sent, offense.inFlight, paused].join('/');
    if (readout === previousAttackReadout) return;
    previousAttackReadout = readout;
    const won = offense.health === 0 && home.health > 0;
    battleEnded = won || home.health === 0;
    enemyIntegrity.hidden = offense.sent === 0;
    showCoreHealth(enemyReading, enemyMeter, offense.health, offense.maxHealth);
    enemyHP.textContent = offense.health + '/' + offense.maxHealth;
    attackEnergy.textContent = offense.energy + ' energy available';
    deployPack.disabled = battleEnded || !offense.canLaunch;
    attackHint.textContent = won ? 'Enemy core offline. You win.' : !home.health ? 'Home DC offline. Restart to deploy.'
      : offense.cooldown > 0 ? 'Ready in ' + Math.ceil(offense.cooldown) + ' s'
      : offense.energy < 25 ? 'Recharging to 25 energy…' : 'Deploy from home and follow the pack.';
    restartBattle.hidden = !battleEnded;
    stepBattle.hidden = !paused || battleEnded;
    const hits = offense.maxHealth - offense.health;
    const message = won ? 'Victory · Enemy core offline' : !home.health ? 'Defeat · Home DC offline'
      : offense.inFlight ? offense.inFlight + (offense.inFlight === 1 ? ' grunt' : ' grunts') + ' en route'
      : hits ? hits + (hits === 1 ? ' core hit' : ' core hits') : '';
    if (packStatus.textContent !== message) packStatus.textContent = message;
    packStatus.hidden = !message;
  }
  function showDamage({ health, maxHealth }, kills) {
    if (!integrity) return;
    const fraction = health / maxHealth;
    const label = health === 0 ? 'Offline' : fraction <= .25 ? 'Critical' : health < maxHealth ? 'Damaged' : 'Online';
    integrity.hidden = false;
    integrity.dataset.condition = label.toLowerCase();
    showCoreHealth(reading, meter, health, maxHealth);
    if (condition.textContent !== label) condition.textContent = label;
    stopped.textContent = kills + ' stopped';
  }
  restartBattle?.addEventListener('click', () => {
    scene?.restartBattle();
    updateZoomButtons();
    stage.querySelector('canvas').focus({ preventScroll: true });
  });
  function showTravel(progress) {
    if (!travelRange) return;
    const percent = Math.round(progress * 100);
    const sector = Math.round(progress * (travelStops.length - 1));
    const location = travelStops[sector].textContent;
    travelRange.value = String(percent);
    travelRange.style.setProperty('--traveled', percent + '%');
    travelRange.setAttribute('aria-valuetext', location + ', ' + percent + '%');
    locationLabel.textContent = location;
    locationLabel.closest('[data-scout-location]').dataset.sector = String(sector);
    const jumpLabel = percent === 100 ? 'Return to server racks' : 'Scout enemy base';
    if (baseJump.textContent !== jumpLabel) baseJump.textContent = jumpLabel;
    for (const stop of travelStops) {
      if (percent === Number(stop.dataset.travelStop) * 100) stop.setAttribute('aria-current', 'location');
      else stop.removeAttribute('aria-current');
    }
  }
  travelRange?.addEventListener('input', () => scene?.setTravel(travelRange.valueAsNumber / 100));
  baseJump?.addEventListener('click', () => scene?.setTravel(travelRange.valueAsNumber === 100 ? 0 : 1));
  for (const stop of travelStops) {
    stop.addEventListener('click', () => scene?.setTravel(Number(stop.dataset.travelStop)));
  }
  function showFlythrough(playing) {
    if (!flythrough) return;
    flythrough.textContent = playing ? 'Stop flythrough' : 'Play flythrough';
    flythrough.setAttribute('aria-pressed', String(playing));
  }
  flythrough?.addEventListener('click', () => scene?.setFlythrough(flythrough.getAttribute('aria-pressed') !== 'true'));
  const labelsToggle = exhibit.querySelector('[data-toggle-labels]');
  const labelSurfaces = [...exhibit.querySelectorAll(exhibit.dataset.number === '75' ? '.division-labels' : '.division-labels, .division-key')];
  let labelsVisible = labelsToggle?.getAttribute('aria-expanded') !== 'false';
  labelsToggle?.addEventListener('click', () => {
    labelsVisible = !labelsVisible;
    labelSurfaces.forEach(surface => { surface.hidden = !labelsVisible; });
    labelsToggle.textContent = labelsVisible ? 'Hide labels' : 'Show labels';
    labelsToggle.setAttribute('aria-expanded', String(labelsVisible));
    // Reproject using the restored label dimensions even when motion is paused.
    scene?.setPaused(paused);
  });
  const theme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  function showStory(value) {
    if (speechBubble) {
      speakingId = value?.speaker ?? null;
      speechBubble.hidden = !speakingId;
      speechBubble.dataset.speaker = speakingId ?? '';
      speechBubble.querySelector('[data-speech-speaker]').textContent = { viewer: 'You', maya: 'Maya', riven: 'Riven' }[speakingId] ?? '';
      speechBubble.querySelector('[data-speech-text]').textContent = value?.speech ?? '';
    }
    if (!story) return;
    story.hidden = !value;
    if (!value) return;
    story.dataset.tone = value.tone;
    storyStep.textContent = value.step;
    storyTitle.textContent = value.title;
    storyDetail.textContent = value.detail;
    if (exhibit.dataset.number === '24' && Array.isArray(value.counts)) {
      exhibit.querySelectorAll('[data-gym-candidate]').forEach((card, index) => {
        const count = value.counts[index] ?? 0;
        card.querySelector('[data-gym-count]').textContent = String(count);
        card.querySelector('[data-gym-bar]').style.width = `${count / 36 * 100}%`;
        card.dataset.selected = String(value.winner === ['A', 'B', 'C'][index]);
        card.dataset.comparing = String(value.comparison === index && !value.winner);
      });
      const result = exhibit.querySelector('[data-gym-result]');
      if (result) result.textContent = value.winner ? 'B · The strongest footfall' : value.phase === 'compare' ? 'Comparing three locations' : 'Observing the neighbourhood';
    }
    stepButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.storySelect) === value.index)));
  }
  const divisionLabels = new Map([...stage.querySelectorAll('[data-division]')].map(label => [label.dataset.division, label]));
  function placeDivisions(points) {
    const width = stage.clientWidth, height = stage.clientHeight;
    if (!width || !height) return;
    if (speechBubble && speakingId) {
      const point = points.find(point => point.id === speakingId);
      speechBubble.hidden = !point?.visible;
      if (point?.visible) {
        const halfWidth = speechBubble.offsetWidth / 2, bubbleHeight = speechBubble.offsetHeight;
        const anchorX = point.x * width / 100;
        const x = Math.max(halfWidth + 12, Math.min(width - halfWidth - 12, anchorX));
        // On a narrow stage the viewer's question would cover the actor behind the seat.
        const y = width <= 550 ? bubbleHeight + 12
          : Math.max(bubbleHeight + 12, Math.min(height - 16, point.y * height / 100 - 12));
        speechBubble.style.left = `${x}px`;
        speechBubble.style.top = `${y}px`;
        speechBubble.style.setProperty('--speech-tail', `${Math.max(16, Math.min(halfWidth * 2 - 16, anchorX - x + halfWidth))}px`);
      }
    }
    const placed = [];
    for (const point of points) {
      const label = divisionLabels.get(point.id);
      if (!label) continue;
      label.hidden = !point.visible;
      const halfW = label.offsetWidth / 2 + 5, halfH = label.offsetHeight / 2 + 5;
      let x = Math.max(halfW, Math.min(width - halfW, point.x * width / 100));
      let y = Math.max(halfH, Math.min(height - halfH, point.y * height / 100));
      for (const previous of placed) {
        if (Math.abs(x - previous.x) < halfW + previous.halfW && Math.abs(y - previous.y) < halfH + previous.halfH) {
          y = previous.y + previous.halfH + halfH;
        }
      }
      y = Math.min(height - halfH, y);
      label.style.left = `${x}px`;
      label.style.top = `${y}px`;
      placed.push({ x, y, halfW, halfH });
    }
  }
  function applyTheme() {
    exhibit.querySelector('[data-dark-art]').media = theme() === 'dark' ? 'all' : 'not all';
    scene?.setTheme(theme());
  }
  function pauseLabel() {
    pause.disabled = reduced.matches;
    if (exhibit.dataset.number === '22' && autoSteps) autoSteps.hidden = reduced.matches;
    if (flythrough) flythrough.disabled = paused || reduced.matches;
    if (stepBattle) stepBattle.hidden = !paused || battleEnded;
    pause.textContent = reduced.matches ? 'Reduced motion on' : paused ? 'Resume motion' : 'Pause motion';
    pause.setAttribute('aria-pressed', String(paused));
    scene?.setPaused(paused);
  }
  const kitchen = exhibit.dataset.number === '86';
  let rendered = false;
  function display(mode) {
    if (kitchen) {
      // The artwork holds the layout while WebGL draws underneath the transition.
      stage.hidden = !scene || failed;
      stage.inert = mode !== '3d';
      artwork.inert = mode === '3d' && rendered;
      exhibit.dataset.showKitchen = String(artwork.inert);
    } else {
      artwork.hidden = mode !== 'artwork';
      stage.hidden = mode !== '3d';
    }
    controls.hidden = mode !== '3d';
    if (walkthrough) walkthrough.hidden = mode !== '3d';
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    scene?.setActive(mode === '3d');
  }
  function fallback() {
    failed = true;
    requested = 'artwork';
    const focused = stage.contains(document.activeElement);
    display('artwork');
    modes[1].removeAttribute('aria-busy');
    scene?.dispose();
    scene = undefined;
    status.textContent = '3D is unavailable in this browser. You can still explore the artwork.';
    if (focused) modes[0].focus();
  }
  modes.forEach(button => button.addEventListener('click', async () => {
    introObserver?.disconnect();
    introObserver = undefined;
    requested = button.dataset.mode;
    if (requested === 'artwork') {
      introPending = false;
      if (!failed) {
        status.textContent = '';
        modes[1].removeAttribute('aria-busy');
      }
      display('artwork');
      return;
    }
    if (failed) { fallback(); return; }
    if (!scene) {
      if (kitchen) modes.forEach(mode => mode.setAttribute('aria-pressed', String(mode === button)));
      status.textContent = 'Opening the 3D exhibit…';
      button.setAttribute('aria-busy', 'true');
      try {
        loading ??= Promise.all([import('./scene.js'), import(exhibit.dataset.model)]).then(async ([renderer, artifact]) => {
          await artifact.prepareArtifact?.();
          return [renderer, artifact];
        });
        const [renderer, artifact] = await loading;
        if (requested !== '3d' || failed) return;
        // Give WebGL its final drawable size before allocating the first frame.
        if (kitchen) stage.hidden = false;
        scene ??= renderer.createGalleryScene({
          onFirstFrame: kitchen ? () => {
            rendered = true;
            exhibit.dataset.showKitchen = String(requested === '3d');
            artwork.inert = requested === '3d';
            button.removeAttribute('aria-busy');
            status.textContent = '';
          } : undefined,
          canvas: stage.querySelector('canvas'), container: stage, theme: theme(),
          initialProject: Number(exhibit.dataset.number), projectIds: new Set([Number(exhibit.dataset.number)]),
          initialTravel: Number(startingStop?.dataset.travelStop ?? 0),
          onEnemyBaseSelect: selectEnemyBase, onCounterattackChange: showCounterattack,
          artifactFactory: artifact.createArtifact, onError: fallback, onStoryChange: showStory, onAnnotations: placeDivisions, onTravelChange: showTravel, onFlythroughChange: showFlythrough, onDamageChange: showDamage,
        });
        if (failed) { scene.dispose(); scene = undefined; return; }
        applyTheme();
        pauseLabel();
        if (!kitchen) status.textContent = '';
      } catch (error) { console.warn('Project exhibit failed to open:', error); fallback(); return; }
      finally { if (!kitchen || failed) button.removeAttribute('aria-busy'); }
    }
    display(requested);
    if (introPending && requested === '3d') {
      introPending = false;
      if (!reduced.matches) scene.setFlythrough(true, { automatic: true });
    }
  }));
  const zoomButtons = [...exhibit.querySelectorAll('[data-zoom]')];
  function updateZoomButtons(zoom = 1) {
    zoomButtons.forEach(button => { button.disabled = Number(button.dataset.zoom) < 1 ? zoom <= 1 : zoom >= 2.2; });
  }
  zoomButtons.forEach(button => button.addEventListener('click', () => updateZoomButtons(scene?.zoomBy(Number(button.dataset.zoom)))));
  exhibit.querySelector('[data-reset]').addEventListener('click', () => { scene?.resetView(); updateZoomButtons(); });
  exhibit.querySelector('[data-replay]')?.addEventListener('click', () => {
    manuallyPaused = false;
    paused = reduced.matches;
    pauseLabel();
    scene?.setStoryStep(null);
    autoSteps?.setAttribute('aria-pressed', 'true');
  });
  stage.querySelector('canvas').addEventListener('keydown', event => { if (event.key === 'Home') updateZoomButtons(); });
  stepButtons.forEach(button => button.addEventListener('click', () => {
    scene?.setStoryStep(Number(button.dataset.storySelect));
    autoSteps?.setAttribute('aria-pressed', 'false');
  }));
  autoSteps?.addEventListener('click', () => {
    const enabled = autoSteps.getAttribute('aria-pressed') !== 'true';
    // Explicitly playing these walkthroughs should also leave motion pause.
    if (enabled && ['8', '13', '14', '36', '37', '38', '83', '87'].includes(exhibit.dataset.number) && !reduced.matches) {
      manuallyPaused = false;
      paused = false;
      pauseLabel();
    }
    scene?.setStoryStep(enabled ? null : Number(stepButtons.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.storySelect ?? 0));
    autoSteps.setAttribute('aria-pressed', String(enabled));
  });
  pause.addEventListener('click', () => { manuallyPaused = !paused; paused = manuallyPaused; pauseLabel(); });
  reduced.addEventListener('change', () => { paused = reduced.matches || manuallyPaused; pauseLabel(); });
  document.addEventListener('site:theme-change', applyTheme);
  window.addEventListener('pagehide', () => scene?.setActive(false));
  window.addEventListener('pageshow', () => scene?.setActive(requested === '3d'));
  applyTheme();
  pauseLabel();
  const direct3D = ['7', '15', '16', '21', '22', '23', '28', '29', '30', '32', '33', '35', '36', '37', '38',
    '42', '43', '54', '56', '60', '61', '62', '63', '67', '79', '80', '85', '86', '87'];
  if ((!flythrough && direct3D.includes(exhibit.dataset.number) && query.get('view') === '3d')
      || (exhibit.dataset.number === '87' && query.get('view') === 'film')) {
    modes.find(button => button.dataset.mode === '3d').click();
  }
  if (flythrough && query.get('view') !== 'artwork') {
    const explore = modes.find(button => button.dataset.mode === '3d');
    if (query.get('view') === '3d') {
      explore.click();
    } else {
      // Start the trip when the visitor can see the board below the project introduction.
      introObserver = new IntersectionObserver(entries => {
        if (introObserver && entries.some(entry => entry.intersectionRatio >= .25)) explore.click();
      }, { threshold: .25 });
      introObserver.observe(artwork);
    }
  }
}
