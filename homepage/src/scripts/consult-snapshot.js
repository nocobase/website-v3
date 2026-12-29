/* 微信扫码 / 邮箱点击的 6 位咨询码归因快照上报（Customer Portal：POST /api/attribution/consult-codes）。
   仅在正式生产域名上发往默认生产地址，避免 localhost 或预览环境污染生产库；若构建时通过 ATTRIBUTION_ENDPOINT 指向非生产地址，则允许测试发送。
   所有网络错误静默吞掉，绝不阻塞页面渲染、二维码展示或邮件客户端拉起。 */
export const DEFAULT_ATTRIBUTION_ENDPOINT = 'https://customer.nocobase.com/api/attribution/consult-codes';

const PROD_HOSTS = new Set([
  'www.nocobase.com',
  'nocobase.com',
  'docs.nocobase.com',
  'nocode.nocobase.com',
  'nocobase.ru',
]);

export function resolveAttributionEndpoint(override) {
  if (typeof override === 'string' && override.trim()) return override.trim();
  if (typeof window !== 'undefined' && typeof window.NB_ATTRIBUTION_ENDPOINT === 'string' && window.NB_ATTRIBUTION_ENDPOINT.trim()) {
    return window.NB_ATTRIBUTION_ENDPOINT.trim();
  }
  return DEFAULT_ATTRIBUTION_ENDPOINT;
}

export function canSendSnapshot(endpoint, hostname) {
  if (!endpoint) return false;
  const host = String(hostname || (typeof location !== 'undefined' ? location.hostname : '')).toLowerCase();
  if (PROD_HOSTS.has(host)) return true;
  try {
    const targetHost = new URL(endpoint).hostname.toLowerCase();
    return targetHost !== 'customer.nocobase.com';
  } catch {
    return false;
  }
}

export function sendConsultSnapshot(payload, options = {}) {
  const code = String(payload && payload.consult_code ? payload.consult_code : '').replace(/[^0-9]/g, '');
  if (!/^\d{6}$/.test(code)) return false;

  const endpoint = resolveAttributionEndpoint(options.endpoint);
  if (!canSendSnapshot(endpoint, options.hostname)) return false;

  const dedupKey = options.dedupKey ? `nb_snap:${options.dedupKey}` : '';
  if (dedupKey) {
    try {
      if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(dedupKey)) return false;
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(dedupKey, '1');
    } catch {
      // sessionStorage 不可用时继续正常发送
    }
  }

  const fetchImpl = options.fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!fetchImpl) return false;

  try {
    Promise.resolve(
      fetchImpl(endpoint, {
        method: 'POST',
        credentials: 'omit',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, consult_code: code }),
      }),
    ).catch(() => {});
    return true;
  } catch {
    return false;
  }
}
