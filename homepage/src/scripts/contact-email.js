/* 联系页 / 伙伴页商业邮箱点击归因（mailto:hello@nocobase.com / partner@nocobase.com）：
   - 不改页面文案、不展示额外验证码或复制框；
   - 点击或键盘触发时静默把 6 位咨询码注入邮件主题（如 NocoBase Inquiry [482913]），让运营在收件箱即可看到追踪码；
   - 同步上报 GA4 事件 email_contact_click，并把当前 nbAttr()（含 journey 路径）快照发给 Customer Portal。 */
import { sendConsultSnapshot } from './consult-snapshot.js';

const COMMERCIAL_MAIL_RE = /^(hello|partner)@nocobase\.com$/i;

export function parseCommercialMailto(href) {
  const raw = String(href || '').trim();
  if (!/^mailto:/i.test(raw)) return null;
  const rest = raw.slice(7);
  const qIdx = rest.indexOf('?');
  const email = (qIdx >= 0 ? rest.slice(0, qIdx) : rest).trim().toLowerCase();
  if (!COMMERCIAL_MAIL_RE.test(email)) return null;
  const query = qIdx >= 0 ? rest.slice(qIdx + 1) : '';
  const params = new URLSearchParams(query);
  return {
    email,
    hasSubject: params.has('subject'),
  };
}

export function buildTrackedMailto(href, code, lang = 'en') {
  const parsed = parseCommercialMailto(href);
  const digits = String(code || '').replace(/[^0-9]/g, '');
  if (!parsed || parsed.hasSubject || !/^\d{6}$/.test(digits)) return String(href || '');
  const isZh = lang === 'zh';
  const subject =
    parsed.email === 'partner@nocobase.com'
      ? isZh
        ? `NocoBase 合作伙伴咨询 [${digits}]`
        : `NocoBase Partner Inquiry [${digits}]`
      : isZh
        ? `NocoBase 商业咨询 [${digits}]`
        : `NocoBase Inquiry [${digits}]`;
  const sep = String(href).includes('?') ? '&' : '?';
  return `${href}${sep}subject=${encodeURIComponent(subject)}`;
}

function getConsultCode() {
  if (typeof window !== 'undefined' && typeof window.nbConsultCode === 'function') {
    return window.nbConsultCode();
  }
  return String(100000 + Math.floor(Math.random() * 900000));
}

function getAttr() {
  if (typeof window !== 'undefined' && typeof window.nbAttr === 'function') {
    return window.nbAttr();
  }
  return {};
}

function getJourney() {
  if (typeof window !== 'undefined' && typeof window.nbJourney === 'function') {
    return window.nbJourney();
  }
  return [];
}

function initContactEmails() {
  const links = document.querySelectorAll('a[href^="mailto:"]');
  const lang = window.__lang === 'zh' ? 'zh' : 'en';

  links.forEach((a) => {
    if (a.dataset.nbMailBound) return;
    const origHref = a.getAttribute('href') || '';
    const parsed = parseCommercialMailto(origHref);
    if (!parsed) return;
    a.dataset.nbMailBound = '1';

    const prepare = () => {
      const code = getConsultCode();
      const nextHref = buildTrackedMailto(origHref, code, lang);
      if (nextHref && a.getAttribute('href') !== nextHref) {
        a.setAttribute('href', nextHref);
      }
      return code;
    };

    a.addEventListener('pointerdown', prepare);
    a.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') prepare();
    });
    a.addEventListener('click', () => {
      const code = prepare();
      if (window.nbTrack) {
        window.nbTrack('email_contact_click', {
          consult_code: code,
          email_to: parsed.email,
        });
      }
      sendConsultSnapshot({
        consult_code: code,
        channel: 'email',
        stage: 'email_clicked',
        email_to: parsed.email,
        page_url: location.href,
        attribution: getAttr(),
        journey: getJourney(),
      });
    });
  });
}

if (typeof document !== 'undefined') {
  initContactEmails();
}
