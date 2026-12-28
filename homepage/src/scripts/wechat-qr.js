/* 中文官网微信咨询二维码（方案三 + 咨询码，直接清晰展示、无需额外点击）：
   1. 联系页（data-wechat-qr="contact"）：
      - 桌面端页面加载后直接渲染清晰可扫的动态 SVG 二维码，指向 /zh-CN/wechat-connect/?c=<4位咨询码>&s=<首次来源>&m=<媒介>&v=<首次版本>...，
        访客举起手机直接扫即可完成归因，下方同时展示专属咨询码；
      - 手机端 / 微信内直接展示清晰原微信二维码方便长按识别，并在长按（contextmenu）或复制咨询码时记录意向事件。
   2. 扫码落地页（data-wechat-qr="landing"，即 /zh-CN/wechat-connect/）：
      - 手机扫码打开后立即上报 wechat_qr_scan（携带桌面端首次来源、V2/V3 版本、着陆页、站内里程碑与咨询码）；
      - 展示高清个人微信二维码引导长按识别，并提供专属咨询码一键复制。 */
import { renderSVG } from 'uqr';

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(() => true, () => false);
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}

function getConsultCode() {
  if (typeof window.nbConsultCode === 'function') {
    return window.nbConsultCode();
  }
  const num = 1000 + Math.floor(Math.random() * 9000);
  return 'NB-' + num;
}

function getAttr() {
  if (typeof window.nbAttr === 'function') {
    return window.nbAttr();
  }
  return {
    first_source: '(direct)',
    first_medium: '(none)',
    first_landing: location.pathname || '/',
    first_version: 'v3',
    milestones: [],
    ga_client_id: '',
  };
}

export function buildScanUrl(code, attr = {}) {
  const digits = String(code || '').replace(/^NB-/i, '');
  const currentOrigin = typeof location !== 'undefined' ? location.origin : '';
  const origin =
    /^https?:\/\/(www\.)?nocobase\.com$/i.test(currentOrigin)
      ? currentOrigin
      : 'https://www.nocobase.com';
  const params = new URLSearchParams();
  if (digits) params.set('c', digits);
  if (attr.first_source && attr.first_source !== '(direct)') {
    params.set('s', String(attr.first_source).slice(0, 40));
  }
  if (attr.first_medium && attr.first_medium !== '(none)') {
    params.set('m', String(attr.first_medium).slice(0, 24));
  }
  if (attr.first_version) params.set('v', String(attr.first_version).slice(0, 8));
  params.set('cv', 'v3');
  if (attr.first_landing && attr.first_landing !== '/') {
    params.set('lp', String(attr.first_landing).slice(0, 48));
  }
  if (Array.isArray(attr.milestones) && attr.milestones.length) {
    params.set('ms', attr.milestones.slice(0, 8).join(','));
  }
  if (attr.ga_client_id) {
    params.set('cid', String(attr.ga_client_id).slice(0, 32));
  }
  return `${origin}/zh-CN/wechat-connect/?${params.toString()}`;
}

function isMobileOrWechat() {
  const ua = navigator.userAgent || '';
  if (/MicroMessenger|Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
  if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) {
    return true;
  }
  return window.innerWidth > 0 && window.innerWidth < 768;
}

function bindCopyButton(btn, code, placement) {
  if (!btn) return;
  const orig = btn.textContent;
  btn.addEventListener('click', async () => {
    const ok = await copyText(code);
    btn.textContent = ok ? '已复制' : '复制失败';
    if (ok && window.nbTrack) {
      window.nbTrack('wechat_code_copy', { consult_code: code, placement });
    }
    setTimeout(() => {
      btn.textContent = orig;
    }, 1800);
  });
}

function initContactBoxes() {
  const boxes = document.querySelectorAll('[data-wechat-qr="contact"]');
  boxes.forEach((box) => {
    if (box.dataset.bound) return;
    box.dataset.bound = '1';

    const frame = box.querySelector('[data-wx-frame]');
    const meta = box.querySelector('[data-wx-meta]');
    const hintEl = box.querySelector('[data-wx-hint]');
    const codeEl = box.querySelector('[data-wx-code]');
    const copyBtn = box.querySelector('[data-wx-copy]');
    if (!frame) return;

    const code = getConsultCode();
    const attr = getAttr();
    const mobile = isMobileOrWechat();

    if (!mobile) {
      const scanUrl = buildScanUrl(code, attr);
      const svg = renderSVG(scanUrl, { ecc: 'M', border: 2 });
      const slot = document.createElement('div');
      slot.className = 'wx-qr-svg';
      slot.setAttribute('role', 'img');
      slot.setAttribute('aria-label', '微信扫码添加 NocoBase 顾问');
      slot.innerHTML = svg;
      frame.innerHTML = '';
      frame.appendChild(slot);
      if (hintEl) hintEl.textContent = '微信扫码添加顾问';
    } else {
      if (hintEl) hintEl.textContent = '长按二维码识别添加顾问微信';
      let trackedPress = false;
      frame.addEventListener('contextmenu', () => {
        if (trackedPress) return;
        trackedPress = true;
        if (window.nbTrack) {
          window.nbTrack('wechat_qr_scan', {
            consult_code: code,
            orig_source: attr.first_source || '(direct)',
            orig_medium: attr.first_medium || '(none)',
            orig_version: attr.first_version || 'v3',
            device_mode: 'mobile_longpress',
          });
        }
      });
    }

    if (codeEl) codeEl.textContent = code;
    if (meta) meta.hidden = false;
    bindCopyButton(copyBtn, code, 'contact_page');
  });
}

function initLandingPage() {
  const root = document.querySelector('[data-wechat-qr="landing"]');
  if (!root || root.dataset.bound) return;
  root.dataset.bound = '1';

  const q = new URLSearchParams(location.search || '');
  const rawDigits = (q.get('c') || '').replace(/[^0-9]/g, '').slice(0, 6);
  const code = rawDigits ? 'NB-' + rawDigits : getConsultCode();
  const origSource = (q.get('s') || '(direct)').slice(0, 60);
  const origMedium = (q.get('m') || '(none)').slice(0, 40);
  const origVersion = (q.get('v') || 'v3').slice(0, 12);
  const currentVersion = (q.get('cv') || 'v3').slice(0, 12);
  const origLanding = (q.get('lp') || '/').slice(0, 80);
  const origMilestones = (q.get('ms') || '').slice(0, 80);
  const origClientId = (q.get('cid') || '').slice(0, 40);

  if (window.nbTrack) {
    window.nbTrack('wechat_qr_scan', {
      consult_code: code,
      orig_source: origSource,
      orig_medium: origMedium,
      orig_version: origVersion,
      site_version: currentVersion,
      orig_landing: origLanding,
      orig_milestones: origMilestones,
      orig_client_id: origClientId,
    });
  }

  const codeEl = root.querySelector('[data-wx-code]');
  const copyBtn = root.querySelector('[data-wx-copy]');
  const codeBox = root.querySelector('[data-wx-code-box]');
  if (codeEl) codeEl.textContent = code;
  if (codeBox) codeBox.hidden = false;
  bindCopyButton(copyBtn, code, 'wechat_landing');
}

if (typeof document !== 'undefined') {
  initContactBoxes();
  initLandingPage();
}
