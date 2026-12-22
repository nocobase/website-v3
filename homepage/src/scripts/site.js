/* 官网子页面共用的交互：图纸缩放、Core 图的联动、竖排标签、联系和伙伴页的表单。首页有自己的脚本，不加载它。
   导航、页脚和语言菜单由 Astro 在构建时写进每个页面（手机菜单和语言下拉框的交互在 packages/shared/src/shell.js），每种语言是一个单独的页面，这里不再切换语言。 */
import './lucide.js';

// Every panel is readable without JavaScript. Once the switch is enabled only
// the chosen one shows; the buttons sit above it, so the text never moves.
for (const previews of document.querySelectorAll('.studio-story .ss-previews, .pt-picks')) {
  const choices = [...previews.querySelectorAll('button')].map(button => ({
    button, panel: document.getElementById(button.getAttribute('aria-controls'))
  }));
  const select = active => {
    for (const { button, panel } of choices) {
      button.setAttribute('aria-pressed', String(button === active));
      panel.classList.toggle('ss-inactive', button !== active);
    }
  };
  for (const { button } of choices) button.addEventListener('click', () => select(button));
  select(previews.querySelector('[aria-pressed="true"]'));
  previews.classList.add('is-ready');
}

if (document.querySelector('form[data-public-form-zh][data-public-form-en]')) import('./public-form.js');
if (document.querySelector('form[data-lead-form]')) import('./lead-form.js');
if (document.querySelector('form[data-partner-form]')) import('./partner-forms.js');

(function () {
  var $ = function (id) { return document.getElementById(id); };
  /* 手机上（视口窄于 640px）界面图最小按 PAN_MIN 倍显示，字不会小到看不清；超出屏幕的部分左右滑动查看。
     初始位置停在界面主体：有 data-focus（设计稿横坐标）就用它，否则跳过最左侧的导航栏 */
  var PAN_MIN = 0.72;
  function panHint(box, on) {
    var h = box.nextElementSibling;
    if (!h || !h.classList.contains('pan-hint')) {
      if (!on) return;
      h = document.createElement('p');
      h.className = 'pan-hint';
      h.innerHTML = '<i data-lucide="move-horizontal"></i><t-zh>左右滑动查看完整界面</t-zh><t-en>Swipe to see the full screen</t-en>';
      box.after(h);
      if (window.lucide) lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    }
    h.hidden = !on;
  }
  function fit() {
    var narrow = window.innerWidth < 640;
    var capH = Math.max(480, Math.min(640, window.innerHeight - 150));
    document.querySelectorAll('.fit').forEach(function (box) {
      var inner = box.querySelector('.fit-in'), w = +box.dataset.w;
      var clip = inner.parentNode !== box ? inner.parentNode : null;
      inner.style.width = w + 'px';
      /* 可滑动时容器向两侧多出的宽度正好是内边距，减掉后就是版心宽度 */
      var cs = getComputedStyle(box);
      var s = (box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / w;
      /* 台面去掉了留白，图纸里的图和首页一样按容器宽度等比缩放（可放大）；其他地方的图只缩小不放大 */
      if (!box.hasAttribute('data-up') && !box.closest('.sheet')) s = Math.min(1, s);
      var pan = narrow && s < PAN_MIN;
      if (pan) s = PAN_MIN;
      /* 桌面上图纸里的大图不超过一屏：高度超过 640px 或「窗口高度 − 导航与留白」时等比缩小，水平居中 */
      var ih = inner.offsetHeight, capped = false;
      if (!narrow && box.closest('.sheet') && ih * s > capH) { s = capH / ih; capped = true; }
      inner.style.marginLeft = capped ? Math.floor((box.clientWidth - w * s) / 2) + 'px' : '';
      box.classList.toggle('pan', pan);
      if (pan && !clip) { clip = document.createElement('div'); clip.className = 'fit-clip'; box.insertBefore(clip, inner); clip.appendChild(inner); }
      if (!pan && clip) { box.insertBefore(inner, clip); clip.remove(); clip = null; }
      inner.style.transform = s !== 1 ? 'scale(' + s + ')' : '';
      var h = Math.ceil(inner.offsetHeight * s);
      if (clip) { clip.style.width = Math.ceil(w * s) + 'px'; clip.style.height = h + 24 + 'px'; }
      box.style.height = h + (pan ? 24 : 0) + 'px';
      if (pan && !box.dataset.panned) {
        var side = inner.querySelector('.sb, .sx-side');
        var f = box.dataset.focus ? +box.dataset.focus : (side && side.getBoundingClientRect().left - inner.getBoundingClientRect().left < 4 ? side.offsetWidth : 0);
        box.scrollLeft = f * s;
        box.dataset.panned = '1';
      }
      panHint(box, pan);
    });
  }
  /* Core 图：悬停或聚焦业务模块时，点亮它用到的底座能力 */
  function coreHot(mod) {
    var fig = mod && mod.closest('.cx');
    document.querySelectorAll('.cx').forEach(function (c) {
      var keys = c === fig ? mod.dataset.caps.split(' ') : [];
      c.classList.toggle('hot', c === fig);
      c.querySelectorAll('.cx-mod').forEach(function (n) { n.classList.toggle('on', n === mod); });
      c.querySelectorAll('.caps [data-cap]').forEach(function (n) { n.classList.toggle('on', keys.indexOf(n.dataset.cap) >= 0); });
    });
  }
  document.addEventListener('mouseover', function (e) { var m = e.target.closest && e.target.closest('.cx-mod'); if (m) coreHot(m); else if (e.target.closest && !e.target.closest('.cx')) coreHot(null); });
  document.addEventListener('focusin', function (e) { var m = e.target.closest && e.target.closest('.cx-mod'); coreHot(m || null); });
  /* 竖排标签（Solution 页的应用列表）：左侧选一项，右侧换成它的图；各图叠在同一格里，切换时页面高度不变 */
  document.querySelectorAll('.vtabs').forEach(function (box) {
    var tabs = [].slice.call(box.querySelectorAll('.apptab'));
    function show(i, focus) {
      tabs.forEach(function (b, j) {
        var on = j === i;
        b.parentNode.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
        var pane = document.getElementById(b.getAttribute('aria-controls'));
        pane.classList.toggle('on', on);
        pane.setAttribute('aria-hidden', String(!on));
      });
    }
    box.addEventListener('click', function (e) { var b = e.target.closest('.apptab'); if (b) show(tabs.indexOf(b)); });
    box.addEventListener('keydown', function (e) {
      var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      var b = e.target.closest && e.target.closest('.apptab');
      if (!d || !b) return;
      e.preventDefault();
      show((tabs.indexOf(b) + d + tabs.length) % tabs.length, true);
    });
  });
  /* 博客和客户案例正文里的图：点一下在全屏的 dialog 里放大看，点任意处或按 Esc 关闭；带链接的图照常跳转 */
  var zoom;
  document.addEventListener('click', function (e) {
    var img = e.target.closest && e.target.closest('.prose img');
    if (!img || img.closest('a')) return;
    if (!zoom) {
      zoom = document.createElement('dialog');
      zoom.className = 'img-zoom';
      zoom.innerHTML = '<img alt="">';
      zoom.addEventListener('click', function () { zoom.close(); });
      document.body.appendChild(zoom);
    }
    var big = zoom.querySelector('img');
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    // 小图放大太多会糊：最多到原图的 2 倍
    big.style.maxWidth = img.naturalWidth ? img.naturalWidth * 2 + 'px' : '';
    big.style.maxHeight = img.naturalHeight ? img.naturalHeight * 2 + 'px' : '';
    zoom.showModal();
  });
  /* 文章目录：高亮最后一个滚到视口上方 TOC_LINE 以内的标题，并让它留在目录的可视范围内（目录比屏幕长时自己滚动，不带动页面）。图片加载会改变标题位置，所以每次都重新量。
     点目录跳转后标题停在 170px（html 的 scroll-padding-top 加标题的 scroll-margin-top），判定线要比它略低，否则高亮的是上一项 */
  var TOC_LINE = 180;
  var toc = document.querySelector('.toc');
  if (toc) {
    var tocLinks = [].slice.call(toc.querySelectorAll('a'));
    var tocHeads = tocLinks.map(function (a) { return document.getElementById(a.hash.slice(1)); });
    var tocOn = -1, tocTick = false;
    var tocUpdate = function () {
      tocTick = false;
      var cur = -1;
      for (var i = 0; i < tocHeads.length && tocHeads[i].getBoundingClientRect().top <= TOC_LINE; i++) cur = i;
      if (cur === tocOn) return;
      if (tocOn >= 0) { tocLinks[tocOn].classList.remove('on'); tocLinks[tocOn].removeAttribute('aria-current'); }
      tocOn = cur;
      if (cur < 0) return;
      var a = tocLinks[cur], box = toc.getBoundingClientRect(), r = a.getBoundingClientRect();
      a.classList.add('on');
      a.setAttribute('aria-current', 'location');
      if (r.top < box.top || r.bottom > box.bottom) toc.scrollTop += r.top - box.top - (box.height - r.height) / 2;
    };
    var tocSchedule = function () { if (!tocTick) { tocTick = true; requestAnimationFrame(tocUpdate); } };
    window.addEventListener('scroll', tocSchedule, { passive: true });
    window.addEventListener('resize', tocSchedule);
    window.addEventListener('load', tocSchedule);
    tocUpdate();
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
