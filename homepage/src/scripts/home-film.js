// Keep the first visit lightweight: the film loads only after the first click.
// Native controls stay in the markup for visitors without JavaScript; with it, a
// small control bar (play, position, sound, full screen) appears while the pointer
// moves over the film or the film is paused, and fades out after a short rest.
const frame = document.querySelector('#video');
const player = frame.querySelector('video');
const cover = frame.querySelector('.nb-play');
const bar = frame.querySelector('.nb-vc');
const playButton = bar.querySelector('.nb-vc-play');
const muteButton = bar.querySelector('.nb-vc-mute');
const fullButton = bar.querySelector('.nb-vc-full');
const seek = bar.querySelector('.nb-vc-seek');
const time = bar.querySelector('.nb-vc-time');

player.controls = false;
bar.hidden = false;

const clock = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
const flag = (name, on) => (on ? frame.setAttribute(name, '') : frame.removeAttribute(name));
const fullscreen = () => document.fullscreenElement === frame || document.webkitFullscreenElement === frame;
const canFull = Boolean(frame.requestFullscreen || frame.webkitRequestFullscreen || player.webkitEnterFullscreen);
fullButton.hidden = !canFull;

let frameRequest = 0;
const paint = () => {
  const duration = player.duration || 0;
  const share = duration ? player.currentTime / duration : 0;
  if (!seek.matches(':active')) seek.value = String(Math.round(share * 1000));
  seek.style.setProperty('--p', (share * 100).toFixed(2) + '%');
  const text = clock(player.currentTime) + ' / ' + clock(duration);
  time.textContent = text;
  seek.setAttribute('aria-valuetext', text);
};
const loop = () => {
  paint();
  frameRequest = player.paused ? 0 : requestAnimationFrame(loop);
};

let restTimer = 0;
const wake = () => {
  flag('data-idle', false);
  clearTimeout(restTimer);
  if (!player.paused) restTimer = setTimeout(() => flag('data-idle', true), 2200);
};
const rest = () => {
  clearTimeout(restTimer);
  if (!player.paused && !bar.contains(document.activeElement)) flag('data-idle', true);
};

const showCover = () => {
  const restoreFocus = frame.contains(document.activeElement);
  if (fullscreen()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
  frame.removeAttribute('data-playing');
  flag('data-paused', true);
  if (restoreFocus) cover.focus({ preventScroll: true });
};
const toggle = () => (player.paused ? player.play().catch(() => {}) : player.pause());

showCover();
cover.addEventListener('click', async () => {
  frame.setAttribute('data-playing', '');
  playButton.focus({ preventScroll: true });
  const bounds = frame.getBoundingClientRect();
  if (bounds.top < 72 || bounds.bottom > window.innerHeight) {
    // In a window too short for the film, keep its lower edge in view: the subtitles and controls are there.
    frame.scrollIntoView({ block: bounds.height > window.innerHeight - 80 ? 'end' : 'center' });
  }
  wake();
  try {
    await player.play();
  } catch (error) {
    // Some browsers need a second tap; the control bar stays visible while paused.
    if (player.error) showCover();
  }
});

let trackedPlay = false;
let trackedMid = false;
const videoSrc = () => (player.currentSrc || player.src || '').split('/').pop() || 'home_film';
player.addEventListener('play', () => {
  if (!trackedPlay && window.nbTrack) {
    trackedPlay = true;
    window.nbTrack('video_play', { video_src: videoSrc() });
  }
  flag('data-paused', false);
  wake();
  if (!frameRequest) frameRequest = requestAnimationFrame(loop);
});
player.addEventListener('timeupdate', () => {
  if (!trackedMid && player.duration > 0 && player.currentTime / player.duration >= 0.5 && window.nbTrack) {
    trackedMid = true;
    window.nbTrack('video_milestone', { video_src: videoSrc(), percent: 50 });
  }
});
player.addEventListener('pause', () => {
  flag('data-paused', true);
  flag('data-idle', false);
  clearTimeout(restTimer);
  paint();
});
player.addEventListener('loadedmetadata', paint);
player.addEventListener('volumechange', () => flag('data-muted', player.muted || player.volume === 0));
player.addEventListener('click', () => {
  // On touch screens the first tap only reveals the controls.
  if (frame.hasAttribute('data-idle') && matchMedia('(hover: none)').matches) return wake();
  toggle();
  wake();
});
player.addEventListener('dblclick', () => fullButton.click());

playButton.addEventListener('click', toggle);
muteButton.addEventListener('click', () => {
  player.muted = !player.muted;
  if (!player.muted && player.volume === 0) player.volume = 1;
});
fullButton.addEventListener('click', () => {
  if (fullscreen()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  if (frame.requestFullscreen) frame.requestFullscreen().catch(() => {});
  else if (frame.webkitRequestFullscreen) frame.webkitRequestFullscreen();
  else player.webkitEnterFullscreen(); // iPhone: the system player takes over
});
for (const type of ['fullscreenchange', 'webkitfullscreenchange']) {
  document.addEventListener(type, () => flag('data-full', fullscreen()));
}
seek.addEventListener('input', () => {
  if (player.duration) player.currentTime = (seek.value / 1000) * player.duration;
  paint();
});

frame.addEventListener('pointermove', wake);
frame.addEventListener('pointerdown', wake);
frame.addEventListener('pointerleave', (event) => event.pointerType === 'mouse' && rest());
bar.addEventListener('focusin', wake);
frame.addEventListener('keydown', (event) => {
  if (!frame.hasAttribute('data-playing') || event.altKey || event.ctrlKey || event.metaKey) return;
  const onSeek = event.target === seek;
  const onButton = event.target.closest('button');
  const key = event.key.toLowerCase();
  if ((key === ' ' && !onButton) || key === 'k') toggle();
  else if (key === 'm') muteButton.click();
  else if (key === 'f' && canFull) fullButton.click();
  else if ((key === 'arrowleft' || key === 'arrowright') && !onSeek) {
    player.currentTime = Math.max(0, player.currentTime + (key === 'arrowleft' ? -5 : 5));
  } else return wake();
  event.preventDefault();
  wake();
});

player.addEventListener('ended', () => {
  if (window.nbTrack) window.nbTrack('video_complete', { video_src: videoSrc() });
  showCover();
});
player.addEventListener('error', () => {
  showCover();
  // A direct link is still usable when embedded playback is unavailable.
  const link = document.createElement('a');
  link.className = cover.className;
  link.href = player.src;
  link.append(...cover.childNodes);
  cover.replaceWith(link);
});
