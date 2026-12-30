// The solution pages (.sol-page), whose data-app names the app; put in the page itself by layouts/Base.astro.
/* Live demo script: the Chinese site on a Simplified Chinese page and the international one in every other language (Traditional Chinese included). As the page opens, the site's favicon is fetched as a check, since an iframe tells the page nothing of what it shows. The Try It Online section shows from the start, so nothing moves on the first screen; only once the site answers does the frame load, when most of it is on screen (the site's sign-in puts the cursor in a field, and loaded earlier the browser would scroll the page to it under someone reading on). When the check fails or takes over 8 seconds (the site down, gone, unreachable), the section and the Try It Online buttons go, since they would lead nowhere; ?demo=off in the address shows that state. A phone shows no frame and no section: Try It Online opens the site in a new tab. On a wider screen it scrolls to the demo. (2026-10-25: a screenshot stood in for the demo until then.) */
(function () {
  var app = document.querySelector('.sol-page').dataset.app;
  var SITES = { zh: 'https://solutions-cn.nocobase.com/' + app + '/', en: 'https://solutions.nocobase.com/' + app + '/' };
  var section = document.getElementById('tryDemo'), box = document.getElementById('liveDemo'), frame = box.querySelector('iframe');
  var open = document.querySelector('#liveDemoBar [data-ld="open"]'), tries = document.querySelectorAll('[data-try]');
  var forced = /[?&]demo=(off|screenshot)\b/.test(location.search);
  var status = {}, shown = false, scrolling = false;
  function lang() { return window.__lang === 'zh' ? 'zh' : 'en'; }
  function narrow() { return window.innerWidth < 768; }
  function down() { return forced || status[SITES[lang()]] === 'down'; }
  function up() { return !forced && status[SITES[lang()]] === 'up'; }
  function probe(url) {
    if (status[url]) return;
    status[url] = 'checking';
    var img = new Image(), settled = false;
    function end(ok) { if (settled) return; settled = true; clearTimeout(timer); img.onload = img.onerror = null; status[url] = ok ? 'up' : 'down'; apply(); check(); }
    var timer = setTimeout(function () { end(false); }, 8000);
    img.onload = function () { end(true); };
    img.onerror = function () { end(false); };
    img.src = url + 'assets/favicon.ico?check=' + Date.now();
  }
  function apply() {
    var url = SITES[lang()], off = down();
    open.href = url;
    tries.forEach(function (a) { a.hidden = off; });
    section.hidden = off || narrow(); // shown while the check runs, so the page does not jump when it ends
    if (section.hidden) { frame.removeAttribute('src'); return; }
    if (shown && frame.getAttribute('src') !== url) frame.setAttribute('src', url);
  }
  function check() {
    if (shown || scrolling || section.hidden || !up()) return;
    var r = box.getBoundingClientRect(), seen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    if (seen < Math.min(r.height, window.innerHeight - 80) * 0.7) return;
    shown = true;
    apply();
    window.removeEventListener('scroll', check);
  }
  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', function () { apply(); check(); });
  tries.forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      a.blur(); // no focus ring left on the button once the page has scrolled away and back
      var targetUrl = SITES[lang()];
      if (window.nbTrack) {
        var label = (a.textContent || '').trim().slice(0, 60) || app;
        window.nbTrack('solution_demo_try', {
          solution_app: app,
          demo_url: targetUrl,
          demo_label: label,
        });
        window.nbTrack('cta_click', {
          cta_id: 'solution_try_online',
          cta_href: targetUrl,
          cta_text: label,
        });
      }
      if (narrow() || down()) { window.open(targetUrl, '_blank', 'noopener'); return; }
      // Scroll first and load the demo once there: loading starts its sign-in, which puts the cursor in a field and would stop the scroll short.
      scrolling = true;
      section.querySelector('.ld-head').scrollIntoView({ behavior: 'smooth', block: 'start' });
      var done = function () { if (!scrolling) return; scrolling = false; if (up()) { shown = true; apply(); } };
      if ('onscrollend' in window) window.addEventListener('scrollend', done, { once: true });
      setTimeout(done, 1200);
    });
  });
  function start() { if (!forced) probe(SITES[lang()]); apply(); }
  start();
  check();
})();

/* The app's intro video: its cover until clicked, then it plays in place. Each of the site's languages has its own cut and cover, named by the language's code. */
(function () {
  var video = document.querySelector('#introVideo video'), play = document.getElementById('introPlay');
  var page = document.querySelector('.sol-page');
  var cuts = (page.dataset.videoLangs || 'en es fr de pt ru id vi zh zh-TW ja ko').split(' ');
  var lang = cuts.indexOf(window.__lang) >= 0 ? window.__lang : 'en';
  var file = 'https://static-docs.nocobase.com/noco' + page.dataset.app + '-intro-' + lang;
  video.poster = file + '.jpg';
  video.src = file + '.mp4';
  var videoSrc = 'noco' + page.dataset.app + '-intro-' + lang;
  var videoPlayed = false, videoHalf = false, videoCompleted = false;
  video.addEventListener('play', function () {
    if (videoPlayed) return;
    videoPlayed = true;
    if (window.nbTrack) window.nbTrack('solution_video_play', { solution_app: page.dataset.app, video_src: videoSrc });
  });
  video.addEventListener('timeupdate', function () {
    if (videoHalf || !video.duration || !isFinite(video.duration)) return;
    if (video.currentTime / video.duration >= 0.5) {
      videoHalf = true;
      if (window.nbTrack) window.nbTrack('solution_video_milestone', { solution_app: page.dataset.app, video_src: videoSrc, percent: 50 });
    }
  });
  video.addEventListener('ended', function () {
    if (videoCompleted) return;
    videoCompleted = true;
    if (window.nbTrack) window.nbTrack('solution_video_complete', { solution_app: page.dataset.app, video_src: videoSrc });
  });
  play.addEventListener('click', function () {
    play.remove();
    video.controls = true;
    video.removeAttribute('tabindex');
    video.focus({ preventScroll: true });
    video.play();
  });
})();

/* Stacked cards: a click on one behind brings it to the front, a click on the front one shows the next; Enter does the same. Without JavaScript they stand one under the other. */
document.querySelectorAll('.sol-stack .ss-views').forEach(function (stack) {
  var order = Array.prototype.slice.call(stack.children);
  stack.style.setProperty('--cards', order.length);
  function front(card) {
    var i = order.indexOf(card);
    order = order.slice(i).concat(order.slice(0, i));
    order.forEach(function (c, behind) {
      c.style.setProperty('--behind', behind);
      c.classList.toggle('ss-inactive', behind > 0);
      if (behind) { c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', c.firstElementChild.getAttribute('aria-label')); }
      else ['tabindex', 'role', 'aria-label'].forEach(function (x) { c.removeAttribute(x); });
    });
  }
  stack.addEventListener('click', function (e) {
    var card = order.find(function (c) { return c.contains(e.target); });
    front(card && card !== order[0] ? card : order[1]);
  });
  stack.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    front(order.find(function (c) { return c.contains(e.target); }) || order[1]);
    order[1].focus({ preventScroll: true });
  });
  front(order[0]);
});
