import { place } from './shots.mjs';
// Small product extracts on the home page (film cover and the three architecture figures).
// Structure, spacing and colors follow the product; styles are in src/styles/card-views.css.
const t = (zh, en) => '<t-zh>' + zh + '</t-zh><t-en>' + en + '</t-en>';
const icon = name => '<i data-lucide="' + name + '"></i>';
const badge = (text, tone = '') => '<span class="cv-badge ' + tone + '">' + text + '</span>';

// The film's cover is the film's own frame at 0:58: the coding agent beside the sales dashboard it built.
export function poster() {
  const player = lang => `<video controls playsinline preload="none" aria-labelledby="demo-link" src="https://static-docs.nocobase.com/nocobase-3-${lang}.mp4"></video>`;
  return `<div class="nb-film fit-in">${t(player('zh'),player('en'))}<div class="nb-film-art" aria-hidden="true">${place('poster','bare')}</div></div>`;
}

// The default template's AGENTS.md in an editor, condensed.
export function projectView() {
  const tree = [['chevron-down', '.agents'], ['', 'rules', 1], ['', 'skills', 1], ['chevron-right', 'client'], ['chevron-right', 'database'], ['chevron-right', 'server'], ['chevron-right', 'tests'], ['file-text', 'AGENTS.md', 0, 1]];
  const rules = [
    ['client/pages/', t('页面组件', 'Page components')],
    ['server/routes/', t('接口', 'API endpoints')],
    ['database/main/', t('迁移与初始数据', 'Migrations and seeds')],
    ['tests/', t('测试', 'Tests')],
  ];
  const lines = ['<b># ' + t('应用开发规范', 'Application development guidelines') + '</b>', '', ...rules.map(([path, desc]) => '- <code>' + path + '</code> ' + desc), '',
    '<b>## ' + t('加载开发技能', 'Load the development skills') + '</b>', '', '<code>.agents/skills/nocobase-app-development/</code>'];
  return `<div class="nb-preview fit-in cv cv-editor" aria-hidden="true">
    <div class="cv-files">${tree.map(([i, name, deep, hot]) => `<span class="${deep ? 'deep' : ''}${hot ? 'hot' : ''}">${icon(i || 'chevron-right')}${name}</span>`).join('')}</div>
    <div class="cv-code"><div>${icon('file-text')}AGENTS.md</div><ol>${lines.map(l => '<li>' + l + '</li>').join('')}</ol></div>
  </div>`;
}

// Enterprise multi-app portal, as in My Apps.
export function portalView() {
  const apps = [
    [t('订', 'O'), t('订单管理', 'Orders'), 'blue'],
    [t('库', 'I'), t('库存管理', 'Inventory'), 'violet'],
    [t('客', 'C'), t('客户管理', 'CRM'), 'amber', true],
    [t('费', 'E'), t('费用管理', 'Expenses'), 'red'],
  ];
  return `<div class="nb-preview fit-in cv cv-apps" aria-hidden="true">
    <div class="cv-title"><b>${t('我的应用', 'My Apps')}</b><small>${t('选择一个应用，开始工作。', 'Choose an application to start working.')}</small></div>
    ${apps.map(([letter, title, tone, external]) => `<div class="cv-app"><i class="${tone}">${letter}</i><span><b>${title}</b>
      ${badge(external ? t('外部', 'External') : t('托管', 'Hosted'))}${badge(external ? t('自有登录', 'Own sign-in') : t('平台登录', 'Platform sign-in'), 'blue')}</span>${icon('external-link')}${icon('arrow-right')}</div>`).join('')}
  </div>`;
}

// Ejecting one page: `nocobase plugin eject` copies a plugin's page or API into the app's overrides.
// The rest of the plugin keeps upgrading with NocoBase.
export function ejectView() {
  const files = [
    ['client/overrides/users/invite/', t('邀请页面', 'Invitation page'), true],
    ['client/pages/orders/', t('业务页面', 'Business pages')],
    ['server/routes/orders.ts', t('业务接口', 'Business API')],
    ['plugins/@summit/approval-rules', t('共用插件', 'Shared plugin')],
  ];
  return `<div class="nb-preview fit-in cv cv-term" aria-hidden="true">
    <div class="cv-bar"><i></i><i></i><i></i></div>
    <p><u>$</u> nocobase plugin eject users invite</p>
    <p><em>✓</em> ${t('已复制到', 'Copied to')} client/overrides/users/invite/</p>
    <p><em>✓</em> ${t('应用里的副本替代插件页面', 'Your copy replaces the plugin page')}</p>
    <p><em>✓</em> ${t('其余部分继续随 NocoBase 升级', 'Everything else keeps upgrading with NocoBase')}</p>
    <div>${files.map(([path, desc, hot]) => `<span class="${hot ? 'hot' : ''}">${path}<small>${desc}</small></span>`).join('')}</div>
  </div>`;
}
