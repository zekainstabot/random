export function bindInput(api) {
  const {
    canvas, getMode, getPointer, setPointer, setKey, clearKeys,
    activateDash, pause, resume, renderShop, $, toggleSetting,
    renderSettings, openProgress, renderDaily, claimDaily,
    launchAfterTutorial, start, ui, fmt, best, draw
  } = api;
  const pointerPos = e => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const setPointerActive = active => setPointer({ ...getPointer(), active });

  canvas.addEventListener('pointerdown', e => {
    if (getMode() !== 'playing') return;
    setPointer({ ...pointerPos(e), active: true });
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (getPointer().active) setPointer({ ...pointerPos(e), active: true });
  });
  canvas.addEventListener('pointerup', () => setPointerActive(false));
  canvas.addEventListener('pointercancel', () => setPointerActive(false));
  window.addEventListener('blur', () => {
    clearKeys();
    setPointerActive(false);
  });
  window.addEventListener('keydown', e => {
    setKey(e.key, true);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.key === 'Shift') activateDash();
    if (e.key === 'Escape' || e.key === 'p') {
      if (getMode() === 'playing') pause();
      else if (getMode() === 'paused') resume();
    }
  });
  window.addEventListener('keyup', e => setKey(e.key, false));
  $('dash-button').addEventListener('click', activateDash);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && getMode() === 'playing') pause();
  });
  $('mission-toggle').addEventListener('click', () => {
    const panel = $('mission-panel');
    const open = panel.classList.toggle('hidden') === false;
    $('mission-toggle').setAttribute('aria-expanded', String(open));
  });
  $('store-open').addEventListener('click', () => { renderShop(); $('store').classList.remove('hidden'); });
  $('store-close').addEventListener('click', () => $('store').classList.add('hidden'));
  $('settings-open').addEventListener('click', () => { renderSettings(); $('settings').classList.remove('hidden'); });
  $('settings-close').addEventListener('click', () => $('settings').classList.add('hidden'));
  $('setting-sound').addEventListener('click', () => toggleSetting('sound'));
  $('setting-haptics').addEventListener('click', () => toggleSetting('haptics'));
  $('setting-shake').addEventListener('click', () => toggleSetting('reducedShake'));
  $('progress-open').addEventListener('click', openProgress);
  $('progress-close').addEventListener('click', () => $('progress').classList.add('hidden'));
  $('daily-claim').addEventListener('click', () => { renderDaily(); $('daily-panel').classList.remove('hidden'); });
  $('daily-collect').addEventListener('click', claimDaily);
  $('daily-close').addEventListener('click', () => $('daily-panel').classList.add('hidden'));
  $('tutorial-open').addEventListener('click', () => $('tutorial').classList.remove('hidden'));
  $('tutorial-continue').addEventListener('click', launchAfterTutorial);
  $('tutorial-skip').addEventListener('click', launchAfterTutorial);
  $('start').addEventListener('click', start);
  $('again').addEventListener('click', start);
  $('pause-restart').addEventListener('click', () => { ui.pause.classList.add('hidden'); start(); });
  $('pause-menu').addEventListener('click', () => {
    api.setMode('menu');
    ui.pause.classList.add('hidden');
    ui.menu.classList.remove('hidden');
  });
  $('pause').addEventListener('click', pause);
  $('resume').addEventListener('click', resume);
  ui.best.textContent = fmt(best());
  draw();
}
