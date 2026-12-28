// Small interactions of a docs page: icons, the table of contents highlight, the narrow-screen bar (sidebar drawer and table of contents drop-down), code copy buttons, the Copy Markdown button, sidebar state across ClientRouter swaps, and the search shortcut label. The header's mobile menu and language select are in the shared shell.js.
import { ArrowUpRight, Check, ChevronDown, Globe, Menu, MousePointerClick, Search, createIcons } from 'lucide';

// Scroll a list so that its highlighted item is a third of the way down, when it is out of view
const reveal = (box, item) => {
  if (!item) return;
  const outer = box.getBoundingClientRect(), rect = item.getBoundingClientRect();
  if (rect.top < outer.top || rect.bottom > outer.bottom) box.scrollTop += rect.top - outer.top - outer.height / 3;
};

const sideKey = side => 'doc-side:' + (side.querySelector('a[href]')?.getAttribute('href') ?? '');

function saveSidebarScroll() {
  const side = document.querySelector('.doc-side');
  if (!side) return;
  try { sessionStorage.setItem(sideKey(side), String(side.scrollTop)); } catch {}
}

function restoreSidebar() {
  for (const branch of document.querySelectorAll('[data-doc-folder]')) {
    const key = `docs:menu:${document.documentElement.lang}:${branch.dataset.docFolder}`;
    try {
      const saved = sessionStorage.getItem(key);
      if (saved !== null) branch.open = saved === 'open';
    } catch { /* Navigation still works without storage. */ }
    if (branch.querySelector('[aria-current="page"]')) branch.open = true;
    if (!branch.dataset.docFolderBound) {
      branch.dataset.docFolderBound = '1';
      branch.addEventListener('toggle', () => {
        try { sessionStorage.setItem(key, branch.open ? 'open' : 'closed'); } catch { /* Optional persistence. */ }
      });
    }
  }
  const side = document.querySelector('.doc-side');
  if (!side) return;
  try { const y = sessionStorage.getItem(sideKey(side)); if (y !== null) side.scrollTop = Number(y); } catch {}
  reveal(side, side.querySelector('[aria-current="page"]'));
}

// Local HTTP previews also support copying, without the secure Clipboard API
async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return; } catch { /* try the selection-based fallback */ }
  }
  const previous = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  document.body.append(field);
  try {
    field.select();
    if (!document.execCommand('copy')) throw new Error('Copy failed');
  } finally {
    field.remove();
    previous?.focus({ preventScroll: true });
  }
}

const flash = (label, text) => { const original = label.textContent; label.textContent = text; setTimeout(() => { label.textContent = original; }, 1600); };

let pageController;
let tocObserver;

function cleanupPage() {
  pageController?.abort();
  pageController = undefined;
  tocObserver?.disconnect();
  tocObserver = undefined;
}

function initPage() {
  cleanupPage();
  pageController = new AbortController();
  const { signal } = pageController;

  createIcons({ icons: { ArrowUpRight, Check, ChevronDown, Globe, Menu, MousePointerClick, Search }, attrs: { 'aria-hidden': 'true' } });

  // The shortcut shown on the search button: ⌘K on Apple devices, Ctrl K elsewhere
  if (/Mac|iPhone|iPad/.test(navigator.platform)) for (const kbd of document.querySelectorAll('.search-btn kbd')) kbd.textContent = '⌘ K';

  // Table of contents (the right column and the drop-down of the narrow-screen bar): highlight the section being read
  const links = [...document.querySelectorAll('.doc-toc a, .doc-localnav-panel a')];
  const targets = links.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
  if (targets.length && 'IntersectionObserver' in window) {
    const visible = new Set();
    tocObserver = new IntersectionObserver(entries => {
      for (const entry of entries) entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target);
      const first = targets.find(t => visible.has(t));
      if (first) for (const a of links) a.classList.toggle('active', decodeURIComponent(a.hash.slice(1)) === first.id);
    }, { rootMargin: '-70px 0px -65% 0px' });
    targets.forEach(t => tocObserver.observe(t));
  }

  // Narrow screens: Menu in the bar under the header opens the sidebar as a drawer. Following a link, the close button, a click on the backdrop or Esc closes it.
  const drawer = document.getElementById('docDrawer');
  const menuButton = document.querySelector('.doc-localnav-menu');
  if (drawer && menuButton) {
    menuButton.addEventListener('click', () => {
      drawer.showModal();
      menuButton.setAttribute('aria-expanded', 'true');
      reveal(drawer.querySelector('.doc-nav'), drawer.querySelector('[aria-current="page"]'));
    }, { signal });
    drawer.addEventListener('close', () => menuButton.setAttribute('aria-expanded', 'false'), { signal });
    drawer.addEventListener('click', e => { if (e.target === drawer || e.target.closest('a[href], .doc-drawer-close')) drawer.close(); }, { signal });
    // The sidebar column comes back when the page grows wide enough
    addEventListener('resize', () => { if (drawer.open && !menuButton.offsetParent) drawer.close(); }, { signal });
  }

  // Narrow screens: On this page in the bar drops down the table of contents; following a link, a click outside or Esc closes it
  const tocButton = document.querySelector('.doc-localnav-toc > button');
  if (tocButton) {
    const panel = document.getElementById(tocButton.getAttribute('aria-controls'));
    const toggle = open => { panel.hidden = !open; tocButton.setAttribute('aria-expanded', String(open)); };
    tocButton.addEventListener('click', () => {
      toggle(panel.hidden);
      if (!panel.hidden) reveal(panel, panel.querySelector('a.active'));
    }, { signal });
    panel.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); }, { signal });
    document.addEventListener('click', e => { if (!panel.hidden && !tocButton.parentElement.contains(e.target)) toggle(false); }, { signal });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { toggle(false); tocButton.focus(); } }, { signal });
  }

  // Page actions under the title. Copy Markdown fetches the page's .md copy on click; Safari only allows writing the clipboard within the click, so where ClipboardItem is supported the fetch is handed to it as a promise.
  for (const button of document.querySelectorAll('.page-copy')) {
    const label = button.querySelector('span');
    button.addEventListener('click', async () => {
      const markdown = fetch(button.dataset.src).then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.text(); });
      try {
        if (window.ClipboardItem && navigator.clipboard?.write) {
          await navigator.clipboard.write([new ClipboardItem({ 'text/plain': markdown.then(t => new Blob([t], { type: 'text/plain' })) })]).catch(async () => copyText(await markdown));
        } else {
          await copyText(await markdown);
        }
        flash(label, button.dataset.copied);
        window.nbTrack?.('doc_ai_action', { action: 'copy_md', md_url: button.dataset.src || '' });
      } catch {
        flash(label, button.dataset.failed);
      }
    }, { signal });
  }
  for (const more of document.querySelectorAll('.page-more')) {
    const menu = document.getElementById(more.getAttribute('aria-controls'));
    const items = [...menu.children];
    const toggle = open => { menu.hidden = !open; more.setAttribute('aria-expanded', String(open)); };
    more.addEventListener('click', () => { toggle(menu.hidden); if (!menu.hidden) items[0].focus(); }, { signal });
    document.addEventListener('click', e => { if (!menu.hidden && !more.parentElement.contains(e.target)) toggle(false); }, { signal });
    menu.addEventListener('keydown', e => {
      if (e.key === 'Escape') { toggle(false); more.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(items.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
    }, { signal });
    for (const a of menu.querySelectorAll('a')) a.addEventListener('click', () => {
      const href = a.getAttribute('href') || '';
      const action = /chatgpt\.com/i.test(href) ? 'open_chatgpt' : /claude\.ai/i.test(href) ? 'open_claude' : 'open_ai';
      window.nbTrack?.('doc_ai_action', { action });
      toggle(false);
    }, { signal });
    const link = menu.querySelector('.page-copy-link');
    link?.addEventListener('click', async () => {
      const label = link.querySelector('span');
      try {
        await copyText(link.dataset.href);
        flash(label, link.dataset.copied);
        window.nbTrack?.('doc_ai_action', { action: 'copy_md_link', md_url: link.dataset.href || '' });
      } catch { flash(label, link.dataset.failed); }
      setTimeout(() => toggle(false), 800);
    }, { signal });
  }

  // Button labels are localized at build time
  for (const button of document.querySelectorAll('.copy-button')) {
    const label = button.textContent;
    button.addEventListener('click', async () => {
      const code = button.closest('.code-block')?.querySelector('pre code');
      if (!code) return;
      try {
        await copyText(code.textContent);
        button.textContent = button.dataset.copied;
        const langMatch = (code.className || '').match(/language-([\w-]+)/);
        window.nbTrack?.('doc_code_copy', { code_lang: langMatch ? langMatch[1] : 'text' });
      } catch {
        button.textContent = button.dataset.failed;
      }
      setTimeout(() => { button.textContent = label; }, 1600);
    }, { signal });
  }

  // Tables: show horizontal scroll edge hints and pin the first column on wide tables when it leaves enough room
  const tableFrames = [...document.querySelectorAll('.table-frame')];
  if (tableFrames.length) {
    const syncTable = frame => {
      const wrap = frame.querySelector('.table-wrap');
      const table = wrap?.querySelector('table');
      if (!wrap || !table) return;
      const maxScroll = wrap.scrollWidth - wrap.clientWidth;
      const scrollable = maxScroll > 2;
      const cols = table.rows[0]?.cells.length ?? 0;
      const firstWidth = table.rows[0]?.cells[0]?.getBoundingClientRect().width ?? 0;
      const sticky = scrollable && cols >= 4 && firstWidth > 0 && firstWidth <= wrap.clientWidth * 0.4;
      frame.dataset.stickyFirst = sticky ? '1' : '0';
      frame.dataset.scrollLeft = scrollable && wrap.scrollLeft > 1 ? '1' : '0';
      frame.dataset.scrollRight = scrollable && wrap.scrollLeft < maxScroll - 1 ? '1' : '0';
    };
    const ro = 'ResizeObserver' in window ? new ResizeObserver(entries => {
      for (const entry of entries) {
        const frame = entry.target.closest('.table-frame');
        if (frame) syncTable(frame);
      }
    }) : null;
    for (const frame of tableFrames) {
      const wrap = frame.querySelector('.table-wrap');
      if (!wrap) continue;
      syncTable(frame);
      wrap.addEventListener('scroll', () => syncTable(frame), { passive: true, signal });
      ro?.observe(wrap);
    }
    if (ro) signal.addEventListener('abort', () => ro.disconnect(), { once: true });
  }

  // Images open full size: click or Enter on a figure's image; Esc, a click or the close button closes it
  document.querySelector('dialog.img-zoom')?.remove();
  const zoomable = [...document.querySelectorAll('.doc-main .fig > img')];
  if (zoomable.length) {
    const dialog = document.createElement('dialog');
    dialog.className = 'img-zoom';
    dialog.innerHTML = '<button type="button" class="img-zoom-close">×</button><img alt=""><p class="img-zoom-caption"></p>';
    dialog.firstChild.setAttribute('aria-label', document.documentElement.lang.startsWith('zh') ? '关闭' : 'Close');
    document.body.append(dialog);
    const [close, full, caption] = dialog.children;
    const open = img => {
      full.src = img.currentSrc || img.src;
      full.alt = img.alt;
      caption.textContent = img.alt;
      caption.hidden = !img.alt;
      dialog.showModal();
    };
    dialog.addEventListener('click', () => dialog.close(), { signal });
    close.addEventListener('click', () => dialog.close(), { signal });
    dialog.addEventListener('close', () => full.removeAttribute('src'), { signal });
    for (const img of zoomable) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.addEventListener('click', () => open(img), { signal });
      img.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(img); }
      }, { signal });
    }
  }
}

addEventListener('pagehide', saveSidebarScroll);
document.addEventListener('astro:before-swap', () => { saveSidebarScroll(); cleanupPage(); });
document.addEventListener('astro:after-swap', restoreSidebar);
initPage();
document.addEventListener('astro:page-load', initPage);
