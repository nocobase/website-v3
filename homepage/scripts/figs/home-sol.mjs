// 首页 Solutions：六款应用各一张专属图，组合成 <template>，插到首页 Solutions 段里。
// 已上线的 NocoCRM、NocoITAM、NocoReach、NocoSupport 取自各自内页（content/pages/solution-*.body.html，经 lib/pages.mjs 的 renderBilingual 展开）里最核心的图；还没上线的两款在这里直接画。
// 首页按 880 宽排（和 Studio 段的图同一字号），图要和 Studio 段的图差不多高，放不下的内容在这里删减，内页不受影响。
// 写进 content/pages/home.html 的 <!-- SOLTPL --> 标记之间（<template id="tpl-…">），同一批图也写成 content/pages/snips/sol*.html。
// 用法（在 html 目录下）：node scripts/figs/home-sol.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENT } from '../../src/lib/paths.mjs';
import { renderBilingual } from '../../src/lib/pages.mjs';

const here = join(CONTENT, 'pages');
const rd = page => renderBilingual(page.slice(0, -'.html'.length));
const T = (zh, en) => `<t-zh>${zh}</t-zh><t-en>${en}</t-en>`;

// 同 Python 的 str.rfind(sub, start, end)：只找完整落在 s[start:end] 里的位置
function rfind(s, sub, start, end) {
  if (end < 0) end += s.length;
  const k = s.lastIndexOf(sub, end - sub.length);
  return end - sub.length < 0 || k < start ? -1 : k;
}
// 同 Python 的 str.index：找不到就报错
function index(s, sub) {
  const k = s.indexOf(sub);
  if (k < 0) throw new Error(`substring not found: ${sub}`);
  return k;
}

function balanced(s, k) {
  let depth = 0;
  for (const m of s.slice(k).matchAll(/<div\b|<\/div>/g)) {
    depth += m[0] === '<div' ? 1 : -1;
    if (depth === 0) return s.slice(k, k + m.index + m[0].length);
  }
}

// 内页「wow」段大图里 .sx-body 的内容（不含外层）
function wow_body(page) {
  const s = rd(page);
  const i = s.indexOf('<section class="sec wow');
  const sec = s.slice(i, s.indexOf('</section>', i));
  const body = balanced(sec, sec.indexOf('<div class="sx-body">'));
  return body.slice('<div class="sx-body">'.length, -'</div>'.length);
}

// 删掉时间线里这些时刻的行（每行是 <time> 所在的那个 div）
function drop_tl(html, times) {
  for (const t of times) {
    const k = rfind(html, '<div class="', 0, index(html, `<time>${t}</time>`));
    const row = balanced(html, k);
    const j = html.indexOf(row);
    html = html.slice(0, j) + html.slice(j + row.length);
  }
  return html;
}

function section_fig(page, label, cls = '<div class="sx-body">') {
  const s = rd(page);
  const i = s.indexOf('class="label"><b><t-zh>' + label);
  const sec = s.slice(rfind(s, '<section', 0, i), s.indexOf('</section>', i));
  return balanced(sec, sec.indexOf(cls));
}

// NocoSupport's logo is not hosted on static-docs yet: its official lockup (the mark, "Noco" and "Support"), copied from the NocoSupport app's
// client/components/brand-logo.tsx and filled as the hosted CRM and ITAM logos are.
const SUPPORT_LOGO = '<svg class="crm-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 121.868 16.090" fill="#18181b" role="img" aria-label="NocoSupport"><g transform="translate(22.4233 12.9784) scale(0.285168)"><path transform="translate(-78.6318 -49.2651) scale(0.586318)" d="M99.876 55.369c-.025-.045-.076-.072-.109-.111-.066-.078-.125-.168-.217-.221l-.014-.008-.001-.002h-.001L80.368 43.648v-24.67a.92.92 0 0 0-.124-.459c-.026-.045-.075-.072-.108-.111-.066-.08-.126-.168-.218-.221l-.014-.008-.001-.002h-.002L60.286 6.531a.92.92 0 0 0-.94 0L20.099 29.834h-.002l-.001.002-.014.006c-.092.055-.151.143-.218.221-.033.041-.082.068-.108.113a.907.907 0 0 0-.124.457v1.361L.466 43.373H.465l-.001.002c-.098.055-.162.143-.23.227-.034.041-.084.068-.109.113a.898.898 0 0 0-.125.457v25.195c0 .324.171.625.45.791l39.264 23.311c.002.002.006 0 .008.002l.007.008a.924.924 0 0 0 .911 0c.003-.002.004-.006.008-.008.001-.002.005 0 .007-.002l19.161-11.377 19.162 11.377c.002.002.006 0 .008.002.004.002.004.006.007.008a.924.924 0 0 0 .911 0c.003-.002.004-.006.008-.008.002-.002.005 0 .007-.002L99.55 81.812a.916.916 0 0 0 .45-.791V55.828a.92.92 0 0 0-.124-.459zM41.104 65.867V42.812l37.424-22.219v23.055L41.104 65.867zM59.815 8.391l17.83 10.588L59.82 29.561 40.185 41.219l-17.83-10.586 37.46-22.242zM39.264 42.812V65.866L21.472 55.305V32.248l17.792 10.564z"/><path transform="translate(-3.7442 0.0000) scale(0.852515)" d="M49.176-47.520L36.288-47.520L36.288-26.928L36.576-17.496L36.504-17.496L33.408-23.976L20.448-47.520L4.392-47.520L4.392 0L17.208 0L17.208-20.592L16.920-30.024L17.064-30.024L20.088-23.544L33.048 0L49.176 0ZM73.181-36.720C60.797-36.720 53.597-29.808 53.597-18.000C53.597-6.192 60.797 0.720 73.181 0.720C85.565 0.720 92.765-6.192 92.765-18.000C92.765-29.808 85.565-36.720 73.181-36.720ZM73.181-26.712C76.781-26.712 78.149-24.552 78.149-18.000C78.149-11.448 76.781-9.288 73.181-9.288C69.581-9.288 68.213-11.448 68.213-18.000C68.213-24.552 69.581-26.712 73.181-26.712ZM114.394-36.720C102.082-36.720 94.954-29.880 94.954-18.000C94.954-6.120 101.938 0.720 115.114 0.720C126.058 0.720 132.178-4.320 132.610-10.440L119.578-14.544C119.146-11.160 117.778-9.288 115.042-9.288C111.730-9.288 109.570-11.160 109.570-17.856C109.570-24.264 111.370-26.712 115.114-26.712C117.634-26.712 119.074-24.840 119.218-20.880L132.682-24.984C132.034-30.816 127.642-36.720 114.394-36.720ZM154.022-36.720C141.638-36.720 134.438-29.808 134.438-18.000C134.438-6.192 141.638 0.720 154.022 0.720C166.406 0.720 173.606-6.192 173.606-18.000C173.606-29.808 166.406-36.720 154.022-36.720ZM154.022-26.712C157.622-26.712 158.990-24.552 158.990-18.000C158.990-11.448 157.622-9.288 154.022-9.288C150.422-9.288 149.054-11.448 149.054-18.000C149.054-24.552 150.422-26.712 154.022-26.712Z"/><path transform="translate(145.9499 0.0000) scale(0.852515)" d="M4.74 -13.51L7.37 -13.51L7.38 -11.16L7.62 -9.44L8.11 -7.90L8.85 -6.54L9.82 -5.39L10.36 -4.88L11.26 -4.19L12.96 -3.25L14.89 -2.55L17.40 -2.01L20.09 -1.73L22.93 -1.73L25.64 -1.99L28.17 -2.52L30.11 -3.21L31.16 -3.75L31.81 -4.18L32.71 -4.90L33.26 -5.44L34.22 -6.66L34.96 -8.10L35.44 -9.75L35.59 -10.65L35.70 -12.08L35.65 -13.81L35.47 -14.95L35.28 -15.66L34.74 -16.96L34.38 -17.56L33.75 -18.35L32.80 -19.29L31.71 -20.13L30.50 -20.85L28.82 -21.60L27.05 -22.26L25.17 -22.85L17.28 -24.94L15.39 -25.52L12.91 -26.49L11.58 -27.13L10.66 -27.66L9.54 -28.47L8.55 -29.40L7.68 -30.44L6.96 -31.60L6.43 -32.92L6.16 -34.03L6.00 -35.25L5.94 -36.56L6.07 -38.48L6.47 -40.21L7.13 -41.74L8.05 -43.10L8.90 -44.02L9.53 -44.58L10.90 -45.59L12.05 -46.23L12.87 -46.61L15.11 -47.38L17.48 -47.91L19.96 -48.18L21.50 -48.23L23.11 -48.18L25.67 -47.91L28.07 -47.40L30.29 -46.65L31.10 -46.28L32.23 -45.63L32.92 -45.14L33.88 -44.33L34.74 -43.41L35.48 -42.39L36.08 -41.26L36.40 -40.44L36.76 -39.09L36.92 -38.12L37.02 -37.08L37.05 -35.57L34.51 -35.57L34.50 -37.02L34.40 -38.13L34.16 -39.17L33.80 -40.14L33.31 -41.03L32.69 -41.84L31.97 -42.56L30.90 -43.41L30.01 -43.96L29.03 -44.44L27.99 -44.84L26.88 -45.18L24.54 -45.64L22.01 -45.82L20.71 -45.81L19.05 -45.70L17.46 -45.48L16.31 -45.25L14.84 -44.84L13.80 -44.44L12.85 -43.96L11.98 -43.41L11.19 -42.77L10.48 -42.05L9.87 -41.22L9.39 -40.31L9.14 -39.65L8.87 -38.59L8.72 -37.44L8.70 -36.25L8.81 -35.17L9.03 -34.17L9.38 -33.24L9.85 -32.39L10.45 -31.63L11.13 -30.96L11.89 -30.34L13.00 -29.60L14.58 -28.81L17.37 -27.79L19.24 -27.23L26.33 -25.32L28.26 -24.72L30.09 -24.02L32.16 -23.05L33.74 -22.12L34.86 -21.26L36.08 -20.02L36.72 -19.19L37.28 -18.29L37.73 -17.30L37.97 -16.59L38.25 -15.43L38.41 -14.17L38.47 -12.80L38.43 -11.57L38.15 -9.32L37.90 -8.30L37.58 -7.34L37.19 -6.45L36.73 -5.62L36.20 -4.86L35.30 -3.81L34.29 -2.88L33.56 -2.32L32.38 -1.58L31.53 -1.16L30.17 -0.61L28.72 -0.16L27.21 0.19L25.65 0.45L24.03 0.62L22.35 0.70L20.61 0.69L18.90 0.58L16.18 0.20L14.63 -0.14L13.13 -0.58L11.30 -1.31L10.46 -1.76L9.29 -2.52L8.58 -3.10L7.60 -4.06L6.48 -5.51L6.02 -6.33L5.63 -7.22L5.31 -8.18L5.06 -9.21L4.77 -11.48ZM58.57 0.71L56.60 0.60L54.77 0.28L53.09 -0.24L52.05 -0.71L51.06 -1.27L49.70 -2.28L48.55 -3.52L47.62 -5.02L47.14 -6.18L46.76 -7.46L46.49 -8.88L46.28 -11.24L46.27 -35.15L48.88 -35.15L48.89 -12.42L49.04 -10.36L49.25 -9.11L49.53 -7.96L49.90 -6.90L50.62 -5.50L51.20 -4.69L52.24 -3.67L53.43 -2.86L54.32 -2.42L55.77 -1.94L57.38 -1.65L59.14 -1.56L61.15 -1.71L62.68 -2.05L64.13 -2.58L65.84 -3.51L67.35 -4.68L68.41 -5.78L69.53 -7.35L70.24 -8.74L70.85 -10.61L71.06 -11.79L71.15 -13.02L71.16 -35.15L73.77 -35.15L73.77 -4.38L73.85 -3.45L74.03 -2.80L74.35 -2.26L74.87 -1.83L75.50 -1.60L76.19 -1.56L77.16 -1.69L78.26 -1.98L79.22 -2.35L79.22 -0.41L78.40 0.03L77.62 0.33L76.65 0.58L75.78 0.69L74.72 0.69L73.90 0.59L73.23 0.39L72.70 0.10L72.28 -0.29L71.85 -0.86L71.60 -1.38L71.43 -1.95L71.19 -3.81L71.15 -6.48L69.78 -4.49L68.72 -3.28L67.47 -2.21L66.04 -1.28L64.43 -0.50L62.36 0.21L60.69 0.55ZM85.96 -35.15L87.44 -35.15L88.33 -28.86L89.31 -30.29L90.11 -31.33L90.97 -32.26L91.90 -33.07L92.89 -33.78L93.96 -34.38L95.08 -34.88L96.28 -35.28L97.97 -35.64L99.32 -35.80L100.73 -35.85L102.15 -35.79L103.51 -35.60L104.81 -35.28L106.07 -34.84L107.27 -34.26L108.77 -33.30L110.11 -32.06L111.31 -30.55L112.35 -28.75L113.22 -26.66L113.72 -24.88L114.19 -22.22L114.39 -20.01L114.45 -16.13L114.27 -13.47L113.85 -11.03L113.55 -9.90L113.00 -8.29L112.56 -7.29L111.80 -5.88L111.25 -5.02L110.35 -3.84L109.71 -3.12L108.67 -2.16L107.92 -1.60L106.74 -0.85L105.51 -0.26L104.24 0.20L102.91 0.51L102.00 0.64L100.59 0.71L99.23 0.65L97.93 0.50L96.29 0.12L95.13 -0.28L94.03 -0.79L93.00 -1.39L91.75 -2.30L90.91 -3.06L90.15 -3.90L88.57 -6.10L88.57 12.80L85.96 12.80ZM100.64 -1.56L102.21 -1.71L103.33 -1.95L104.41 -2.31L105.79 -2.95L106.76 -3.58L107.67 -4.33L108.50 -5.21L109.24 -6.21L109.91 -7.33L110.49 -8.57L110.98 -9.94L111.36 -11.43L111.62 -13.04L111.78 -14.77L111.81 -18.84L111.69 -20.87L111.46 -22.73L111.12 -24.43L110.83 -25.47L110.50 -26.44L109.91 -27.75L109.25 -28.92L108.50 -29.95L107.67 -30.85L106.76 -31.61L105.78 -32.22L104.76 -32.72L103.69 -33.10L102.58 -33.37L101.43 -33.54L99.85 -33.58L98.31 -33.45L96.84 -33.12L95.43 -32.61L94.41 -32.11L93.43 -31.47L92.53 -30.69L91.71 -29.77L90.97 -28.71L90.31 -27.51L89.72 -26.15L89.40 -25.15L89.00 -23.49L88.80 -22.29L88.60 -20.34L88.51 -18.22L88.51 -15.98L88.60 -14.15L88.80 -12.45L89.11 -10.87L89.38 -9.89L89.88 -8.52L90.48 -7.29L91.16 -6.18L91.93 -5.19L92.77 -4.32L93.70 -3.57L94.71 -2.95L95.74 -2.45L96.82 -2.06L97.93 -1.78L99.46 -1.58ZM122.75 -35.15L124.23 -35.15L125.12 -28.86L126.10 -30.29L126.90 -31.33L127.76 -32.26L128.69 -33.07L129.68 -33.78L130.75 -34.38L131.87 -34.88L133.07 -35.28L134.76 -35.64L136.11 -35.80L137.52 -35.85L138.94 -35.79L140.30 -35.60L141.60 -35.28L142.86 -34.84L144.06 -34.26L145.56 -33.30L146.90 -32.06L148.10 -30.55L149.14 -28.75L150.01 -26.66L150.51 -24.88L150.98 -22.22L151.18 -20.01L151.24 -16.13L151.06 -13.47L150.64 -11.03L150.34 -9.90L149.79 -8.29L149.35 -7.29L148.59 -5.88L148.04 -5.02L147.14 -3.84L146.50 -3.12L145.46 -2.16L144.71 -1.60L143.53 -0.85L142.30 -0.26L141.03 0.20L139.70 0.51L138.79 0.64L137.38 0.71L136.02 0.65L134.72 0.50L133.08 0.12L131.92 -0.28L130.82 -0.79L129.79 -1.39L128.54 -2.30L127.70 -3.06L126.94 -3.90L125.36 -6.10L125.36 12.80L122.75 12.80ZM137.43 -1.56L139.00 -1.71L140.12 -1.95L141.20 -2.31L142.58 -2.95L143.55 -3.58L144.46 -4.33L145.29 -5.21L146.03 -6.21L146.70 -7.33L147.28 -8.57L147.77 -9.94L148.15 -11.43L148.41 -13.04L148.57 -14.77L148.60 -18.84L148.48 -20.87L148.25 -22.73L147.91 -24.43L147.62 -25.47L147.29 -26.44L146.70 -27.75L146.04 -28.92L145.29 -29.95L144.46 -30.85L143.55 -31.61L142.57 -32.22L141.55 -32.72L140.48 -33.10L139.37 -33.37L138.22 -33.54L136.64 -33.58L135.10 -33.45L133.63 -33.12L132.22 -32.61L131.20 -32.11L130.22 -31.47L129.32 -30.69L128.50 -29.77L127.76 -28.71L127.10 -27.51L126.51 -26.15L126.19 -25.15L125.79 -23.49L125.59 -22.29L125.39 -20.34L125.30 -18.22L125.30 -15.98L125.39 -14.15L125.59 -12.45L125.90 -10.87L126.17 -9.89L126.67 -8.52L127.27 -7.29L127.95 -6.18L128.72 -5.19L129.56 -4.32L130.49 -3.57L131.50 -2.95L132.53 -2.45L133.61 -2.06L134.72 -1.78L136.25 -1.58ZM172.16 0.70L170.62 0.58L169.16 0.31L167.76 -0.11L166.01 -0.89L164.38 -1.92L163.27 -2.85L162.25 -3.91L161.34 -5.10L160.51 -6.43L159.79 -7.89L159.19 -9.47L158.72 -11.18L158.39 -13.01L158.19 -14.96L158.12 -17.04L158.15 -19.52L158.25 -20.88L158.50 -22.81L158.89 -24.61L159.42 -26.28L160.09 -27.82L160.87 -29.23L161.75 -30.51L162.73 -31.66L163.80 -32.66L164.97 -33.54L166.23 -34.28L168.00 -35.05L169.40 -35.46L170.86 -35.72L172.38 -35.84L174.16 -35.82L175.68 -35.65L177.12 -35.33L178.49 -34.87L180.21 -34.02L181.42 -33.22L182.53 -32.29L183.55 -31.23L184.47 -30.04L185.29 -28.71L186.01 -27.25L186.61 -25.67L187.08 -23.97L187.41 -22.14L187.61 -20.18L187.68 -18.10L187.65 -15.64L187.56 -14.30L187.30 -12.38L186.91 -10.58L186.38 -8.91L185.72 -7.36L184.93 -5.93L184.05 -4.64L183.08 -3.49L182.02 -2.48L180.86 -1.60L179.61 -0.86L178.30 -0.26L176.92 0.19L175.47 0.51L173.95 0.67ZM173.32 -1.56L174.95 -1.72L176.13 -1.97L177.27 -2.34L178.71 -3.02L179.74 -3.66L180.69 -4.43L181.56 -5.32L182.58 -6.69L183.25 -7.86L183.84 -9.14L184.31 -10.54L184.67 -12.05L184.84 -13.12L185.01 -14.81L185.06 -19.15L184.96 -20.94L184.76 -22.61L184.44 -24.16L184.17 -25.13L183.65 -26.48L183.04 -27.72L182.34 -28.83L181.56 -29.83L180.69 -30.72L179.74 -31.48L178.71 -32.13L177.64 -32.65L176.52 -33.06L175.35 -33.36L174.15 -33.53L172.48 -33.58L170.85 -33.43L169.67 -33.17L168.53 -32.80L167.09 -32.13L166.06 -31.48L165.11 -30.72L164.25 -29.83L163.22 -28.47L162.55 -27.32L161.96 -26.05L161.49 -24.65L161.14 -23.14L160.96 -22.06L160.79 -20.35L160.74 -16.00L160.84 -14.24L161.04 -12.58L161.36 -11.03L161.64 -10.06L162.15 -8.70L162.76 -7.46L163.46 -6.33L164.24 -5.32L165.11 -4.43L166.06 -3.66L167.09 -3.02L168.17 -2.49L169.29 -2.08L170.45 -1.79L171.66 -1.61ZM196.04 -0.00L196.04 -35.15L197.52 -35.15L198.46 -28.71L199.93 -31.39L200.49 -32.13L201.24 -32.96L202.00 -33.64L202.72 -34.15L203.78 -34.75L204.72 -35.18L205.78 -35.51L206.96 -35.73L208.28 -35.84L209.92 -35.83L211.25 -35.70L212.47 -35.45L213.58 -35.10L214.60 -34.64L215.81 -33.86L217.11 -32.69L218.18 -31.33L218.86 -30.09L219.51 -28.41L219.91 -26.64L220.08 -24.78L220.01 -23.19L217.61 -23.19L217.58 -24.59L217.37 -26.16L216.93 -27.78L216.37 -29.16L215.74 -30.18L214.74 -31.34L213.76 -32.16L212.57 -32.83L211.54 -33.19L210.00 -33.49L208.28 -33.59L206.65 -33.48L205.18 -33.14L204.12 -32.70L203.18 -32.12L202.15 -31.28L201.43 -30.52L200.96 -29.90L200.42 -29.02L199.86 -27.90L199.41 -26.76L199.13 -25.83L198.73 -23.63L198.66 -22.42L198.66 -0.00ZM233.54 0.71L232.59 0.66L231.48 0.46L230.44 0.12L229.50 -0.36L228.70 -1.01L228.15 -1.64L227.58 -2.59L227.24 -3.49L226.95 -4.79L226.83 -6.32L226.82 -32.88L222.86 -32.88L222.86 -35.15L226.77 -35.15L228.04 -46.67L229.44 -46.67L229.44 -35.15L237.85 -35.15L237.85 -32.88L229.44 -32.88L229.44 -6.79L229.52 -5.31L229.70 -4.38L230.11 -3.35L230.39 -2.93L230.74 -2.59L231.65 -2.06L232.78 -1.68L233.76 -1.56L234.70 -1.62L236.08 -1.91L237.85 -2.46L237.85 -0.28L236.90 0.14L235.83 0.45L234.72 0.64Z"/></g></svg>';

function top(icon, app, crumb_zh, crumb_en, right = '') {
  // NocoCRM and NocoITAM have their real logos (static-docs.nocobase.com/noco*-logo.svg), NocoSupport its lockup inline (SUPPORT_LOGO); other apps an icon and their name.
  const brand = app === 'CRM' ? '<img class="crm-logo" src="https://static-docs.nocobase.com/nococrm-logo.svg" alt="NocoCRM">'
    : app === 'ITAM' ? '<img class="crm-logo" src="https://static-docs.nocobase.com/nocoitam-logo.svg" alt="NocoITAM">'
    : app === 'Support' ? SUPPORT_LOGO
    : `<span class="mk"><i data-lucide="${icon}"></i></span>Noco<span>${app}</span>`;
  return `<div class="sx-top"><span class="sx-brand" style="padding:0">${brand}</span><span>/</span><b>${T(crumb_zh, crumb_en)}</b>` +
    `<span class="r">${right}<span class="ai"><i data-lucide="sparkles"></i></span><span class="av">${T('陈', 'A')}</span></span></div>`;
}

function win(icon, app, czh, cen, body, right = '') {
  // NocoITAM's figure takes its own green (`.itam-theme` in site.css), NocoSupport's its blue (`.support-theme`).
  return `<div class="sx solo${app === 'ITAM' ? ' itam-theme' : app === 'Support' ? ' support-theme' : ''}">` + '<div class="sx-main">' + top(icon, app, czh, cen, right) + '<div class="sx-body">' + body + '</div></div></div>';
}

// NocoCRM：一支 7×24 小时的销售 Agent 团队——「Agent 做了 37 件事，你只拍板 6 件」
// 底部一行：今天在岗的 7 个 Agent 各做了几件事（合计 37，和右侧数字对上）
const ROSTER = [['公司信号 Agent', 'Company signals Agent', 'building-2', 4], ['线索跟进 Agent', 'Lead follow-up Agent', 'radar', 11], ['商机跟进 Agent', 'Opportunity follow-up Agent', 'bell', 5],
  ['任务准备 Agent', 'Task preparation Agent', 'list-checks', 8], ['审批辅助 Agent', 'Approval review Agent', 'stamp', 3], ['表单整理 Agent', 'Form capture Agent', 'clipboard-pen', 2], ['销售专家 Agent', 'Sales Expert Agent', 'sparkles', 4]];
const crm_roster = '<div class="sx-sec" style="color:var(--agent-ink)"><i data-lucide="zap" style="color:var(--agent)"></i>' + T('今天在岗的 7 个 Agent', '7 agents on duty today') + '<span class="r">' + T('合计 37 件', '37 tasks in total') + '</span></div>' +
  '<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px">' + ROSTER.map(([zh, en, ic, n]) =>
    '<div style="display:grid;grid-template-columns:24px minmax(0,1fr);gap:2px 8px;align-items:center;padding:9px 10px;border:1px solid var(--rule);border-radius:9px">' +
    `<span class="ag" style="grid-row:span 2;width:24px;height:24px"><i data-lucide="${ic}"></i></span><b style="font-size:12px;font-weight:600;color:var(--agent-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${T(zh, en)}</b>` +
    `<span style="font-size:11.5px;color:var(--muted)">${T(`今天 ${n} 件`, `${n} today`)}</span></div>`).join('') + '</div>';
const crm = win('handshake', 'CRM', 'Agents', 'Agents', drop_tl(wow_body('solution-crm.html'), ['08:30', '11:30', '18:20']),
  '<span class="tag violet"><span class="spin" style="width:10px;height:10px;border-width:1.5px"></span>' + T('7 个 Agent 在岗', '7 agents on duty') + '</span>');

// NocoITAM：省下的每一笔钱，都说得清来龙去脉
// 底部补一条「等你确认」：Agent 只提建议，负责人确认后才执行
function ask(id_, zh, en, dzh, den, save) {
  return '<div class="sg on" style="grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 12px;padding:10px 12px">' +
    `<div style="display:grid;gap:2px;min-width:0"><b><span class="id" style="color:var(--muted);font-weight:400;font-size:12px">${id_}</span> ${T(zh, en)}</b><p>${T(dzh, den)}<span style="margin-left:8px;font-family:var(--f-mono);color:var(--pass-ink);white-space:nowrap">${save}</span></p></div>` +
    `<div class="acts" style="margin:0;flex-wrap:nowrap"><span class="b p sm">${T('同意', 'Approve')}</span><span class="b sm">${T('修改', 'Edit')}</span></div></div>`;
}
const itam_ask = '<div class="sx-sec"><i data-lucide="user-check"></i>' + T('等你确认', 'Waiting on you') + '<span class="r">' + T('确认后才会执行', 'Nothing runs until you confirm') + '</span></div>' +
  '<div class="duo2" style="gap:12px">' +
  ask('PO-000052', '设计部申请 3 台显示器', '3 monitors for Design', '库存有 2 台同型号，建议只买 1 台', '2 same-model units in stock; buy just 1', T('少花 ¥ 3,198', 'Saves ¥3,198')) +
  ask('Adobe CC', '5 个席位 90 天未登录', '5 seats unused for 90 days', '下月续订前回收，续订减少 5 个', 'Reclaim before next month’s renewal', T('少花 ¥ 6,450/年', 'Saves ¥6,450/yr')) +
  '</div>';
const itam = win('monitor-smartphone', 'ITAM', '价值', 'Value', wow_body('solution-itam.html').replace(/<tr><td class="id">(DP-000003|PO-000045|Zoom Pro)<\/td>[\s\S]*?<\/tr>/g, '') + itam_ask,
  '<span class="tag grey">' + T('本季度', 'This quarter') + '</span>');

// NocoReach: the Insights page itself, as the Reach page shows it (on static-docs, shot by homepage/scripts/reach-shoot.mjs into assets/reach/ and uploaded; drawn by homepage/content/reach/figs.html with the
// product's own stylesheet and the Acme example of the NocoReach film); today's daily analysis and the decisions it asks for
const reach = '<div class="sx solo" style="padding:0;overflow:hidden">' +
  T('<img src="https://static-docs.nocobase.com/insights-zh.webp" alt="NocoReach 洞察页" width="1280" height="720" style="display:block;width:100%;height:auto">',
    '<img src="https://static-docs.nocobase.com/insights-en.webp" alt="NocoReach Insights" width="1280" height="720" style="display:block;width:100%;height:auto">') + '</div>';

// ---------- 还没上线的三款：没有内页可取，按前三款的思路画——Agent 做了什么，留给人拍板的是哪几件 ----------
const BOT = '<span class="ag"><i data-lucide="bot"></i></span>';
const av = (zh, en) => `<span class="av">${T(zh, en)}</span>`;
const who_agent = (zh, en) => '<span class="cell">' + BOT + '<span style="color:var(--agent-ink);font-weight:500">' + T(zh, en) + '</span></span>';
const who_person = (zh, en, i_zh, i_en) => '<span class="cell">' + av(i_zh, i_en) + T(zh, en) + '</span>';
function stat4(items) {
  // c 是 class 名；空串不加；null 表示 Agent 的数字，用紫色
  return `<div class="stat" style="--n:${items.length}">` + items.map(([k, v, d, c]) =>
    `<div><small>${k}</small><b${c ? ` class="${c}"` : c === null ? ' style="color:var(--agent-ink)"' : ''}>${v}</b><span class="d">${d}</span></div>`).join('') + '</div>';
}
function decide(id_, zh, en, dzh, den, btns) {
  // 紧凑排法：文字在左，按钮竖排在右，每张卡只占两三行高
  const acts = btns.map((b, i) => `<span class="b sm${i === 0 ? ' p' : ''}" style="justify-content:center">${T(...b)}</span>`).join('');
  return '<div class="sg on" style="grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 12px;padding:9px 12px"><div style="display:grid;gap:2px;min-width:0">' +
    `<b><span class="id" style="color:var(--muted);font-weight:400;font-size:12px">${id_}</span> ${T(zh, en)}</b><p>${T(dzh, den)}</p></div>` +
    `<div style="display:grid;gap:5px">${acts}</div></div>`;
}
function table(head, rows) {
  return '<div class="tblw"><table class="tbl"><thead><tr>' + head.map(h => `<th>${T(...h)}</th>`).join('') + '</tr></thead><tbody>' +
    rows.map(rows_i => '<tr>' + rows_i.join('') + '</tr>').join('') + '</tbody></table></div>';
}
const td = (x, cls = '') => `<td${cls ? ` class="${cls}"` : ''}>${x}</td>`;
const tag = (c, zh, en) => `<span class="tag ${c}">${T(zh, en)}</span>`;
const SPIN = '<span class="spin" style="width:10px;height:10px;border-width:1.5px"></span>';

// NocoSupport: one ticket as its page's Investigate & Draft figure shows it (the agent's findings with sources, the draft waiting for a person),
// and beside it what its Same Problem figure shows: the same problem from other companies, followed up as one task. In the product's blue (.support-theme).
const sup_inv = section_fig('solution-support.html', '调查与起草');
const sup_part = cls => balanced(sup_inv, sup_inv.indexOf(cls));
const sup_row = (id, zh, en, ch) => `<div><b>${id}</b><span>${T(zh, en)}</span><small>${ch}</small></div>`;
const sup_body = sup_part('<div class="sx-h">') +
  '<div class="duo2" style="grid-template-columns:minmax(0,1fr) 300px;gap:14px;align-items:start">' +
    '<div style="display:grid;gap:12px">' + sup_part('<div class="rvw">') + sup_part('<div class="sg on">') + '</div>' +
    '<div class="pnl" style="gap:10px;align-content:start"><div class="sx-sec" style="margin:0"><i data-lucide="layers"></i>' + T('同类工单', 'Same problem') + '<span class="r">' + T('近 30 天', 'Last 30 days') + '</span></div>' +
      '<div class="sp-grp">' + sup_row('#128', '华川精密', 'Harbor Precision', 'Slack') + sup_row('#131', '恒远物流', 'Evergreen Logistics', T('邮件', 'Email')) +
        sup_row('#133', '青禾医疗', 'Greenfield Medical', T('工单中心', 'Portal')) + '</div>' +
      '<div class="sg" style="gap:3px"><b>' + T('B12 批次复检与校准', 'Recheck and recalibrate batch B12') + '</b><p>' + T('Jira · 负责人 周航', 'Jira · Owner Ethan Zhou') + '</p>' +
        '<p>' + T('关联工单：#128、#131、#133', 'Linked tickets: #128, #131, #133') + '</p>' +
        '<p style="color:var(--muted)">' + T('任务完成后，通知每张工单的负责人', 'When it is done, each ticket’s owner is told') + '</p></div>' +
    '</div>' +
  '</div>';
const support = win('headset', 'Support', '工单', 'Tickets', sup_body, '<span class="tag violet">' + SPIN + T('Agent 调查中', 'Agent investigating') + '</span>');

// NocoProject：目标交给 Agent 拆解推进，风险提前冒出来——项目推进表 + Agent 发现的风险 + 等你验收的交付物
function prog(p) {
  return `<span class="usage"><i style="--w:${p}%"></i><span>${p}%</span></span>`;
}
const proj_body =
  '<div class="sx-h"><div><h5>' + T('东南亚出海 · 第 3 周', 'SEA Expansion · Week 3') + '</h5><p>' + T('目标：10 月底前签下 3 家渠道伙伴 · 负责人 王磊', 'Goal: sign 3 channel partners by end of October · Owner Leo Walker') + '</p></div><span class="r">' + tag('grey', '里程碑 2 / 5', 'Milestone 2 of 5') + '</span></div>' +
    table([['任务', 'Task'], ['执行', 'Owner'], ['进度', 'Progress'], ['截止', 'Due'], ['状态', 'Status']], [
      [td(T('潜在代理商名单（20 家）', 'Distributor shortlist (20)'), 'w'), td(who_agent('调研 Agent', 'Research Agent')), td(prog(60)), td('10/12 → 10/14', 'id'), td(tag('red', '晚 2 天', '2 days late'))],
      [td(T('分销合作协议初稿', 'Distribution agreement draft'), 'w'), td(who_agent('文书 Agent', 'Docs Agent')), td(prog(100)), td('10/15', 'id'), td(tag('amber', '待你验收', 'Needs sign-off'))],
      [td(T('渠道政策与返点方案', 'Channel policy and rebates'), 'w'), td(who_person('王磊', 'Leo Walker', '王', 'L')), td(prog(30)), td('10/18', 'id'), td(tag('blue', '进行中', 'In progress'))],
      [td(T('首轮伙伴接洽邮件', 'First outreach emails'), 'w'), td(who_agent('文书 Agent', 'Docs Agent')), td(prog(0)), td('10/20', 'id'), td(tag('grey', '等名单', 'Blocked'))]]) +
    '<div class="duo2" style="gap:14px;align-items:start">' +
      '<div class="rvw"><div class="h"><i data-lucide="triangle-alert"></i>' + T('调研 Agent 提前发现风险', 'Research Agent flagged a risk') + '</div>' +
        '<div class="q" style="font-size:14px">' + T('代理商名单晚 2 天，会推迟 10/20 的首轮接洽', 'The shortlist is 2 days late and will push back outreach on 10/20') + '</div>' +
        '<ul><li>' + T('已确认 4 家，另外 16 家还在核实联系人', '4 confirmed; 16 still verifying contacts') + '</li><li>' + T('建议：先给已确认的 4 家发接洽邮件，其余并行补齐', 'Suggestion: email the 4 confirmed now, fill in the rest in parallel') + '</li></ul>' +
        '<div class="acts" style="margin-top:2px"><span class="b p sm">' + T('采纳调整', 'Apply change') + '</span><span class="b sm">' + T('查看影响', 'See impact') + '</span></div></div>' +
      decide('MKT-58', '待你验收：分销合作协议初稿', 'For your sign-off: agreement draft', '文书 Agent 标出 3 处需要你拍板的条款：独家区域、首年最低提货额、争议仲裁地。', 'Docs Agent flagged 3 clauses for you: exclusivity, first-year minimum, and governing law.', [['打开文档', 'Open draft'], ['退回修改', 'Request changes']]) +
    '</div>';
const project = win('folder-kanban', 'Project', '东南亚出海', 'SEA Expansion', proj_body, '<span class="tag violet">' + SPIN + T('2 个 Agent 推进中', '2 agents working') + '</span>');

// NocoHR：新人入职前一天，一切已经就绪——入职 Agent 办好的清单，只有一项等人批；右边是 7×24 的制度问答
function check(zh, en, dzh, den, t) {
  return '<div style="display:grid;grid-template-columns:18px minmax(0,1fr) auto;gap:10px;align-items:start;padding:9px 0;border-top:1px solid var(--rule)">' +
    `<i data-lucide="circle-check" style="width:16px;height:16px;margin-top:2px;color:var(--pass)"></i><div><b style="font-size:13px;font-weight:600">${T(zh, en)}</b>` +
    `<small style="display:block;font-size:11.5px;color:var(--muted)">${T(dzh, den)}</small></div><span class="id">${t}</span></div>`;
}
function ask_me(i_zh, i_en, zh, en) {
  return `<div style="display:flex;justify-content:flex-end;gap:8px;align-items:flex-start"><span style="max-width:84%;padding:7px 11px;border-radius:10px 10px 3px 10px;background:var(--paper-2);border:1px solid var(--rule);font-size:12.5px">${T(zh, en)}</span>${av(i_zh, i_en)}</div>`;
}
function ask_ag(zh, en, extra) {
  return '<div style="display:flex;gap:8px;align-items:flex-start">' + BOT + `<div style="display:grid;gap:5px;max-width:88%"><span style="padding:7px 11px;border-radius:3px 10px 10px 10px;background:var(--agent-tint);font-size:12.5px">${T(zh, en)}</span>${extra}</div></div>`;
}
const hr_body =
  '<div class="sx-h"><div><h5>' + T('赵一鸣 · 明天入职', 'Liam Hayes · starts tomorrow') + '</h5><p>' + T('研发部 · 高级后端工程师 · 导师 周航', 'Engineering · Senior Backend Engineer · Buddy Ethan Cole') + '</p></div><span class="r">' + tag('green', '5 项已就绪', '5 ready') + tag('amber', '1 项等你', '1 needs you') + '</span></div>' +
  '<div class="duo2" style="grid-template-columns:minmax(0,1fr) 400px;gap:14px;align-items:start">' +
    '<div class="pnl" style="gap:0;align-content:start"><div class="h" style="padding-bottom:8px">' + BOT + '<span style="color:var(--agent-ink)">' + T('入职 Agent', 'Onboarding Agent') + '</span><span style="font-weight:400;color:var(--muted)">' + T('已办好', 'has handled') + '</span></div>' +
      check('合同与入职资料核对完成', 'Contract and paperwork checked', '身份证、学历、离职证明逐项核对', 'ID, degree, and release letter verified', '10-07') +
      check('企业邮箱、Git、VPN 账号已开通', 'Email, Git, and VPN accounts ready', '按研发岗位模板开通，权限与组内一致', 'Provisioned from the engineering template', '10-07') +
      check('导师与首周日程已确认', 'Buddy and first-week plan confirmed', '周航确认带教；周一 9:30 欢迎会已发日历', 'Ethan confirmed; Monday 9:30 welcome sent', '10-09') +
      '<div class="sg on" style="margin-top:10px;gap:4px;padding:10px 12px"><b>' + T('开发机：标准 16G 内存不够用', 'Laptop: the standard 16 GB isn’t enough') + '</b><p>' + T('他要在本地跑多容器联调，需要高配开发机 ¥18,000；库房有 1 台现货，批准后今天就能配好。', 'He runs multi-container setups locally; a ¥18,000 high-spec laptop is in stock and can be set up today.') + '</p>' +
        '<div class="acts" style="margin-top:4px"><span class="b p sm">' + T('批准调配', 'Approve') + '</span><span class="b sm">' + T('维持标准配置', 'Keep standard') + '</span></div></div>' +
    '</div>' +
    '<div class="pnl" style="gap:10px;align-content:start;background:var(--paper)"><div class="h"><i data-lucide="messages-square"></i>' + T('制度问答 · 7×24', 'Policy Q&amp;A · 24/7') + '<span class="r">' + T('本月 214 问 · 转人工 9', '214 this month · 9 to HR') + '</span></div>' +
      ask_me('梅', 'M', '年假还剩几天？能和调休连着用吗？', 'How much leave do I have left? Can I combine it with comp days?') +
      ask_ag('你今年还剩 6 天年假、2 天调休，可以连着用。连休 5 天以上需提前 2 周提交申请。', 'You have 6 days of leave and 2 comp days left, and yes, you can combine them. Breaks over 5 days need 2 weeks’ notice.',
        '<div class="mini-chips"><span>' + T('来源：《休假管理制度》第 4 条', 'Source: Leave Policy §4') + '</span></div>') +
      ask_me('李', 'R', '想了解一下明年的调薪规则', 'How do raises work next year?') +
      ask_ag('薪酬问题涉及个人信息，已转给 HR 何晴，她今天内回复你。', 'Pay questions involve personal data, so I’ve passed this to Claire in HR. She’ll reply today.',
        '<div>' + tag('amber', '已转人工', 'Handed to HR') + '</div>') +
    '</div>' +
  '</div>';
const hr = win('users', 'HR', '入职', 'Onboarding', hr_body, '<span class="tag violet">' + SPIN + T('入职与制度问答 Agent', 'Onboarding & policy agents') + '</span>');

const tpls = [['crm', crm], ['itam', itam], ['reach', reach], ['support', support], ['project', project], ['hr', hr]].map(([k, v]) => `<template id="tpl-${k}">${v}</template>`).join('');
const p = join(here, 'home.html');
let s = readFileSync(p, 'utf8'), n = 0;
if (s.includes('<!-- SOLTPL -->')) {
  s = s.replace(/<!-- SOLTPL -->[\s\S]*?<!-- \/SOLTPL -->/g, () => (n++, '<!-- SOLTPL -->' + tpls + '<!-- /SOLTPL -->'));
  writeFileSync(p, s, 'utf8');
}
// Solution 页的应用列表用同一批图：写成 snips/solCrm.html 等，正文里用 {{SNIP:solCrm:880}} 引用
const snipdir = join(here, 'snips');
for (const [k, v] of [['Crm', crm], ['Itam', itam], ['Reach', reach], ['Support', support], ['Project', project], ['Hr', hr]])
  writeFileSync(join(snipdir, `sol${k}.html`), v, 'utf8');
// 长度按字符数算（同 Python 的 len），不是 UTF-16 码元数
const len = v => [...v].length;
console.log('templates', len(crm), len(itam), len(reach), len(support), len(project), len(hr));
