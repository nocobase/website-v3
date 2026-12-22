import { place } from './shots.mjs';
// Small extracts of product screens for the home page, where a full screenshot would be unreadable.
// Structure, spacing and colors follow the product; styles are in src/styles/card-views.css.
const t = (zh, en) => '<t-zh>' + zh + '</t-zh><t-en>' + en + '</t-en>';
const icon = name => '<i data-lucide="' + name + '"></i>';
const badge = (text, tone = '') => '<span class="cv-badge ' + tone + '">' + text + '</span>';
const on = text => badge(text, 'on');
const check = (text, checked = true) => '<span class="cv-check"><i class="' + (checked ? 'yes' : '') + '">' + (checked ? icon('check') : '') + '</i>' + text + '</span>';
const select = text => '<span class="cv-select">' + text + icon('chevron-down') + '</span>';
const two = (title, note) => '<b>' + title + '</b><small>' + note + '</small>';
const row = cells => '<div>' + cells.map(c => '<span>' + c + '</span>').join('') + '</div>';
const table = (cols, rows, widths) => '<div class="cv-table" style="--cols:' + widths + '">' + [cols, ...rows].map(row).join('') + '</div>';

const authentication = () => {
  const enabled = on(t('已开启', 'On'));
  return table([t('方式', 'Method'), t('状态', 'Status')], [
    [two(t('账号密码', 'Password'), t('邮箱或用户名', 'Email or username')), enabled],
    [two(t('企业 SSO', 'Single sign-on'), t('飞书、钉钉、Okta', 'Okta, Entra ID')), enabled],
    [two(t('两步验证', 'Two-factor'), t('验证器应用', 'Authenticator app')), enabled],
    [two(t('通行密钥', 'Passkeys'), t('指纹、面容', 'Fingerprint, face')), enabled],
  ], 'minmax(0,1fr) auto');
};

const organization = () => {
  const node = (name, count, cls = '') =>
    '<div class="cv-node ' + cls + '"><b>' + name + '</b><small>' + icon('users') + count + t(' 人', ' people') + '</small></div>';
  const branch = (name, count, teams) => '<div class="cv-branch">' + node(name, count) + node(...teams) + '</div>';
  const sales = t('销售部', 'Sales');
  return '<div class="cv-org">' + node(t('远山科技', 'Summit Labs'), 56, 'root') + '<div class="cv-branches">' +
    branch(t('华东分公司', 'East'), 17, [sales, 8]) + branch(t('华南分公司', 'South'), 17, [sales, 8]) +
    branch(t('华北分公司', 'North'), 17, [sales, 8]) + '</div></div>';
};

const permissions = () => {
  const view = t('查看', 'View'), create = t('新建', 'Create'), edit = t('编辑', 'Edit');
  return table([t('模块', 'Module'), t('操作', 'Operation')], [
    ['<b>' + t('订单', 'Orders') + '</b>', check(view) + select(t('本部门及以下', 'My dept. and below')) + check(edit) + check(t('审批', 'Approve'), false) + badge(t('敏感', 'Sensitive'), 'amber')],
    ['<b>' + t('客户', 'Customers') + '</b>', check(view) + select(t('我负责的', 'Records I own')) + check(create) + check(edit)],
    ['<b>' + t('库存', 'Inventory') + '</b>', check(view) + check(create, false) + check(edit, false)],
  ], '5.6em minmax(0,1fr)');
};

// Part of the flow designer on the approvals page.
const approvals = () => {
  const node = (name, note, cls = '', mark = 'stamp') => '<div class="cv-step ' + cls + '"><i>' + icon(mark) + '</i><span><b>' + name + '</b><small>' + note + '</small></span></div>';
  const branch = (n, rule, note, cls) => '<div class="cv-branch"><div class="cv-rule"><i>' + n + '</i>' + rule + '</div>' + node(t('价格复核', 'Price review'), note, cls) + '</div>';
  return '<div class="cv-flow">' + node(t('申请人', 'Applicant'), t('所有用户', 'All users'), 'line start', 'play') +
    node(t('销售经理审批', 'Sales manager'), t('部门负责人', 'Dept. head'), 'line') +
    '<div class="cv-split">' + icon('split') + t('按折扣率', 'By discount') + '</div><div class="cv-branches">' +
    branch(1, t('折扣超过 15%', 'Over 15%'), t('财务中心', 'Finance Center'), 'hot') + branch(2, t('折扣超过 8%', 'Over 8%'), t('韩梅', 'Megan Hall')) + '</div></div>';
};

const database = () => {
  const tree = [['customers'], ['orders', 1], ['order_items'], ['products'], ['shipments']];
  return '<div class="cv-db"><div><span>' + icon('database') + 'main</span>' + tree.map(([n, hot]) => '<span class="' + (hot ? 'hot' : '') + '">' + icon('table-2') + n + '</span>').join('') + '</div>' +
    table([t('字段', 'Field'), t('类型', 'Type')], [
      ['id' + icon('key-round'), 'bigint'], ['order_no', 'varchar(20)'], ['customer_id', '→ customers'], ['amount', 'decimal(14,2)'], ['status', 'varchar(16)'],
    ], '1fr 1.05fr') + '</div>';
};

const agents = () => {
  const enabled = on(t('已启用', 'Enabled'));
  const who = (letter, tone, name, note) => '<span class="cv-who"><i class="' + tone + '">' + letter + '</i><span>' + two(name, note) + '</span></span>';
  return table(['Agent', t('状态', 'Status')], [
    [who(t('销', 'S'), 'blue', t('销售助理', 'Sales Assistant'), t('通义千问', 'GPT')), enabled],
    [who(t('审', 'A'), 'violet', t('审批助理', 'Approval Assistant'), 'DeepSeek'), enabled],
    [who(t('经', 'B'), 'teal', t('经营分析', 'Business Analyst'), t('Kimi', 'Claude')), enabled],
    [who(t('客', 'C'), 'amber', t('客服助理', 'Support Assistant'), t('通义千问', 'GPT')), enabled],
  ], 'minmax(0,1fr) auto');
};

const views = { authentication, organization, permissions, approvals, database, agents };
export const preview = id => '<div class="nb-preview fit-in cv" data-view="' + id + '" aria-hidden="true">' + views[id]() + '</div>';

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
