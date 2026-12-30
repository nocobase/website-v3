// 官网的语言、站点地址和文档站的约定。语言表在 packages/shared/src/languages.mjs，和文档站共用。
import { readV2RedirectPrefixes } from '@nocobase/site-shared/config';
import { ALL } from '@nocobase/site-shared/languages';

export { ALL, BY_CODE, LANGS } from '@nocobase/site-shared/languages';

export const ORIGIN = (process.env.SITE_ORIGIN || 'https://www.nocobase.com').replace(/\/+$/, '');
export const ZH_EN = ['en', 'zh'];
// 联系页表单提交线索的 Customer Portal 地址（src/scripts/lead-form.js）；构建时用环境变量 LEADS_ENDPOINT 换成预览或本地调试的地址
export const LEADS_ENDPOINT = process.env.LEADS_ENDPOINT || 'https://customer.nocobase.com/api/leads/submissions';
// 微信扫码 / 邮箱点击的 6 位咨询码归因快照上报地址（src/scripts/consult-snapshot.js）；构建时用环境变量 ATTRIBUTION_ENDPOINT 替换
export const ATTRIBUTION_ENDPOINT = process.env.ATTRIBUTION_ENDPOINT || 'https://customer.nocobase.com/api/attribution/consult-codes';
// 中文、英文以外的语言，译文在 content/i18n/<组>.<语言>.yaml
export const TRANSLATED = ALL.filter(c => c !== 'en' && c !== 'zh');

// docs.nocobase.com 上 301 到 v2 文档 nocode.docs.nocobase.com 的一级路径（和文档站共用一份名单，在 packages/shared/v2-redirect-prefixes.txt）
export const V2_DOC_PREFIXES = readV2RedirectPrefixes();
// v3 文档站的一级目录（英文在根目录，简体中文在 zh-CN/，日文在 ja-JP/）：简体中文、日文页面上指向这些的链接补上该语言的目录
export const DOCS_V3 = new Set(['', 'core', 'start', 'studio', 'manual', 'develop', 'getting-started', 'guides', 'faq', 'apps']);
