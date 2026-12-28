// 顶部导航的交互，官网和文档站共用：手机菜单的开关（点菜单里的链接或菜单外面后收起，打开时锁住页面滚动）、手机上点开的语言菜单。桌面上的菜单和语言列表是纯 CSS 悬停展开。
// 靠 Header.astro 里的 id：nav、menuBtn、mnav、langMenu。使用事件委托，兼容整页加载与客户端路由替换头部 DOM。
const $ = id => document.getElementById(id);
const langBtn = lang => lang?.querySelector(':scope > button');

// 手机上语言列表靠 open 类展开（shell.css 只在窄屏用它），桌面上仍是悬停
function setLang(open) {
  const lang = $('langMenu');
  if (!lang) return;
  lang.classList.toggle('open', open);
  langBtn(lang)?.setAttribute('aria-expanded', String(open));
}

function setOpen(open) {
  const nav = $('nav'), btn = $('menuBtn');
  if (!nav || !btn) return;
  if (open) setLang(false);
  nav.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', String(open));
  // 菜单打开时锁住后面的页面，滑动只滚菜单
  document.documentElement.classList.toggle('nav-locked', open);
}

// 导航里指向当前页面的链接（logo、版本菜单里的当前版本、当前所在的产品页）不重新加载，而是回到页面顶部；在捕获阶段处理，避免客户端路由拦截。不传 behavior 时跟随 CSS 的 scroll-behavior，减少动效时就直接跳转
document.addEventListener('click', e => {
  const target = e.target instanceof Element ? e.target : null;
  const a = target?.closest('#nav a[href]');
  if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname || url.hash) return;
  e.preventDefault();
  window.scrollTo({ top: 0 });
}, true);

document.addEventListener('click', e => {
  const target = e.target instanceof Element ? e.target : null;
  if (!target) return;
  const nav = $('nav'), lang = $('langMenu');
  if (target.closest('#menuBtn')) {
    if (nav) setOpen(!nav.classList.contains('open'));
    return;
  }
  if (target.closest('#mnav a, #mnav button.mnav-btn')) {
    setOpen(false);
    return;
  }
  if (target.closest('#langMenu > button')) {
    const open = !lang.classList.contains('open');
    if (open && nav?.classList.contains('open')) setOpen(false);
    setLang(open);
    return;
  }
  if (target.closest('#langMenu a')) {
    setLang(false);
    return;
  }
  // 菜单打开时点菜单外面收起；语言列表点外面收起
  if (nav?.classList.contains('open') && !nav.contains(target)) setOpen(false);
  if (lang?.classList.contains('open') && !lang.contains(target)) setLang(false);
});

document.addEventListener('keydown', e => {
  const lang = $('langMenu');
  if (e.key === 'Escape' && lang?.classList.contains('open')) {
    setLang(false);
    langBtn(lang)?.focus();
  }
});

matchMedia('(min-width: 1001px)').addEventListener('change', e => {
  if (e.matches && $('nav')) { setOpen(false); setLang(false); }
});
