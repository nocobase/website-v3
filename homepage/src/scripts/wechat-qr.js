/* 中文官网微信咨询二维码（方案三 + 6 位数字咨询码）：
   1. 联系页（data-wechat-qr="contact"）：
      - 桌面端直接渲染清晰可扫的动态 SVG 二维码，指向 /zh-CN/wechat-connect/?c=<6位数字咨询码>&s=<首次来源>&m=<媒介>&v=<首次版本>...，
        访客举起手机直接扫即可完成归因，联系页本身不展示咨询码；
      - 手机端 / 微信内渲染「添加顾问微信」按钮，点击直接跳转到 /zh-CN/wechat-connect/，免去在手机上截屏扫码的步骤。
   2. 扫码落地页（data-wechat-qr="landing"，即 /zh-CN/wechat-connect/）：
      - 手机扫码或点击按钮打开后立即上报 wechat_qr_scan（携带首次来源、V2/V3 版本、着陆页、站内里程碑与咨询码）；
      - 将 6 位数字咨询码与一键复制按钮置于顶部第一步高亮展示，紧随其后展示高清个人微信二维码引导长按识别。 */
import { renderSVG } from 'uqr';
import { sendConsultSnapshot } from './consult-snapshot.js';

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
  const num = 100000 + Math.floor(Math.random() * 900000);
  return String(num);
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

function getJourney() {
  if (typeof window !== 'undefined' && typeof window.nbJourney === 'function') {
    return window.nbJourney();
  }
  return [];
}

export function buildScanUrl(code, attr = {}) {
  const digits = String(code || '').replace(/[^0-9]/g, '').slice(0, 6);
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

export function isMobileOrWechat(uaOverride) {
  const ua =
    typeof uaOverride === 'string'
      ? uaOverride
      : typeof navigator !== 'undefined'
        ? navigator.userAgent || ''
        : '';
  return /MicroMessenger|Android|iPhone|iPad|iPod|Mobile/i.test(ua);
}

function bindCopyButton(btn, code, placement) {
  if (!btn) return;
  const orig = btn.textContent;
  btn.addEventListener('click', async () => {
    const ok = await copyText(code);
    btn.textContent = ok ? '已复制 ✓' : '复制失败';
    if (ok) btn.dataset.copied = '1';
    if (ok && window.nbTrack) {
      window.nbTrack('wechat_code_copy', { consult_code: code, placement });
    }
    setTimeout(() => {
      btn.textContent = orig;
      delete btn.dataset.copied;
    }, 2000);
  });
}

export function buildLandingSnapshotPayload(search, localAttr = {}, pageUrl = '', localJourney = []) {
  const q = new URLSearchParams(search || '');
  const rawDigits = (q.get('c') || '').replace(/[^0-9]/g, '').slice(0, 6);
  const code = rawDigits || (localAttr.consult_code && /^\d{6}$/.test(String(localAttr.consult_code)) ? String(localAttr.consult_code) : '');
  const sameDevice = Boolean(code && localAttr.consult_code && String(localAttr.consult_code) === code);

  const urlMilestones = (q.get('ms') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const localMilestones = sameDevice && Array.isArray(localAttr.milestones) ? localAttr.milestones : [];
  const milestones = [...new Set([...urlMilestones, ...localMilestones, 'ws'])];

  const origClientId = (q.get('cid') || '').slice(0, 40);
  const deviceMode = (q.get('dm') || '').slice(0, 24);
  const attribution = {
    first_source: (q.get('s') || (sameDevice ? localAttr.first_source : '') || '(direct)').slice(0, 60),
    first_medium: (q.get('m') || (sameDevice ? localAttr.first_medium : '') || '(none)').slice(0, 40),
    first_version: (q.get('v') || (sameDevice ? localAttr.first_version : '') || 'v3').slice(0, 12),
    first_landing: (q.get('lp') || (sameDevice ? localAttr.first_landing : '') || '/').slice(0, 80),
    milestones,
    consult_code: code,
    ga_client_id: origClientId || (sameDevice ? String(localAttr.ga_client_id || '') : ''),
  };

  let journey;
  // 仅同设备直点（如手机端点击「添加顾问微信」）时补充本地扩展字段；
  // 桌面扫码到手机的跨设备场景不携带手机端无关的 journey/first_seen，避免覆盖桌面端 qr_shown 已上传的完整路径。
  if (sameDevice) {
    if (localAttr.first_campaign) attribution.first_campaign = localAttr.first_campaign;
    if (localAttr.first_seen) attribution.first_seen = localAttr.first_seen;
    if (localAttr.last_source) attribution.last_source = localAttr.last_source;
    if (localAttr.last_medium) attribution.last_medium = localAttr.last_medium;
    if (Array.isArray(localAttr.visited_versions) && localAttr.visited_versions.length) {
      attribution.visited_versions = localAttr.visited_versions;
    }
    const candidateJourney = Array.isArray(localJourney) && localJourney.length ? localJourney : localAttr.journey;
    if (Array.isArray(candidateJourney) && candidateJourney.length) {
      journey = candidateJourney;
    }
  }

  return {
    consult_code: code,
    channel: 'wechat',
    stage: 'qr_scanned',
    ...(deviceMode ? { device_mode: deviceMode } : {}),
    ...(pageUrl ? { page_url: pageUrl } : {}),
    attribution,
    ...(journey ? { journey } : {}),
  };
}

function initContactBoxes() {
  const boxes = document.querySelectorAll('[data-wechat-qr="contact"]');
  boxes.forEach((box) => {
    if (box.dataset.bound) return;
    box.dataset.bound = '1';

    const stage = box.querySelector('.wx-qr-stage');
    const frame = box.querySelector('[data-wx-frame]');
    const meta = box.querySelector('[data-wx-meta]');
    const hintEl = box.querySelector('[data-wx-hint]');
    if (!frame) return;

    const code = getConsultCode();
    const attr = getAttr();
    const scanUrl = buildScanUrl(code, attr);
    const mobile = isMobileOrWechat();

    if (!mobile) {
      const svg = renderSVG(scanUrl, { ecc: 'M', border: 2 });
      const slot = document.createElement('div');
      slot.className = 'wx-qr-svg';
      slot.setAttribute('role', 'img');
      slot.setAttribute('aria-label', '微信扫码添加 NocoBase 顾问');
      slot.innerHTML = svg;
      frame.innerHTML = '';
      frame.appendChild(slot);
      if (hintEl) hintEl.textContent = '微信扫码添加顾问';
      if (meta) meta.hidden = false;
      sendConsultSnapshot(
        {
          consult_code: code,
          channel: 'wechat',
          stage: 'qr_shown',
          page_url: location.href,
          attribution: attr,
          journey: getJourney(),
        },
        { dedupKey: `qr_shown:${code}` },
      );
    } else {
      if (stage) stage.hidden = true;
      if (meta) meta.hidden = true;
      const btn = document.createElement('a');
      btn.className = 'wx-mobile-btn';
      btn.href = `${scanUrl}&dm=mobile_btn`;
      btn.textContent = '添加顾问微信';
      box.appendChild(btn);
    }
  });
}

function initLandingPage() {
  const root = document.querySelector('[data-wechat-qr="landing"]');
  if (!root || root.dataset.bound) return;
  root.dataset.bound = '1';

  const q = new URLSearchParams(location.search || '');
  const rawDigits = (q.get('c') || '').replace(/[^0-9]/g, '').slice(0, 6);
  const code = rawDigits || getConsultCode();
  const origSource = (q.get('s') || '(direct)').slice(0, 60);
  const origMedium = (q.get('m') || '(none)').slice(0, 40);
  const origVersion = (q.get('v') || 'v3').slice(0, 12);
  const currentVersion = (q.get('cv') || 'v3').slice(0, 12);
  const origLanding = (q.get('lp') || '/').slice(0, 80);
  const origMilestones = (q.get('ms') || '').slice(0, 80);
  const origClientId = (q.get('cid') || '').slice(0, 40);
  const deviceMode = (q.get('dm') || '').slice(0, 24);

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
      ...(deviceMode ? { device_mode: deviceMode } : {}),
    });
  }

  sendConsultSnapshot(
    buildLandingSnapshotPayload(location.search, getAttr(), location.href, getJourney()),
    { dedupKey: `qr_scanned:${code}` },
  );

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
