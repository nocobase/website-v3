import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import siteFiles from '@nocobase/site-shared/integration';
import { noindexFilter, xDefaultSerializer } from '@nocobase/site-shared/sitemap';
import remarkCallouts from './plugins/remark-callouts.mjs';
import remarkFigures from './plugins/remark-figures.mjs';
import remarkLinks from './plugins/remark-links.mjs';
import rehypeDocs, { SPECIAL_LANGS, codeTitleTransformer } from './plugins/rehype-docs.mjs';
import docs from './src/integrations/docs.mjs';
import { docsFiles } from './src/lib/llms.mjs';
import { createAiProxy } from './src/lib/ai-proxy.mjs';
import { DIST } from './src/lib/paths.mjs';
import { isDeprecatedPage } from './src/lib/seo.mjs';
import { getSite } from './src/lib/site.mjs';

// Output contract (the CDN's back-to-origin rules depend on it, see scripts/deploy-cdn/deploy-cdn.mjs): every page is <path>/index.html, addresses have no extension and end with /, English is at the root and other languages under /<dir>/, the root has one 404.html.
// DOCS_SITE_ORIGIN sets the site origin (docs.config.ts), DOCS_OUT_DIR the output directory (default doc/dist).
const site = getSite();
const { config } = site;
// Approvals: the eight-page user guide lives in the User Manual (manual/foundation/approvals/) and the five-page developer reference lives under Develop (develop/app/approvals/).
// Pages renamed or merged inside active sections (and the guide's former manual/collaboration/approval-flows/ addresses) redirect there; retired /core/ addresses are redirected with a 301 by the CDN.
const RENAMED_MANUAL_APPROVAL_PAGES: Record<string, string> = {
  '': 'overview/',
  'form-and-flow/': 'config/',
  'designer/': 'config/',
  'versions/': 'config/',
  'versions-and-release/': 'config/',
  'design-with-agent/': 'agent/',
  'notifications-and-operations/': 'manage/',
  'participate/': 'center/',
  'delegations/': 'center/',
  'mechanisms-and-config/': 'config/',
  'reference/notifications/': 'config/',
};
// Pages of the guide at its former address, /manual/collaboration/approval-flows/.
const MOVED_APPROVAL_PAGES: Record<string, string> = {
  '': 'manual/foundation/approvals/overview/',
  'quickstart/': 'manual/foundation/approvals/quickstart/',
  'design-with-agent/': 'manual/foundation/approvals/agent/',
  'designer/': 'manual/foundation/approvals/config/',
  'versions/': 'manual/foundation/approvals/config/',
  'participate/': 'manual/foundation/approvals/center/',
  'manage/': 'manual/foundation/approvals/manage/',
  'operations/': 'manual/foundation/approvals/manage/',
  'faq/': 'manual/foundation/approvals/faq/',
  'actions-and-extensions/': 'develop/app/approvals/extensions/',
  'form-pages/': 'develop/app/approvals/form-pages/',
  'reference/': 'develop/app/approvals/definition/',
};
const approvalLangPrefixes = config.languages.map(l => (l.dir ? `/${l.dir}` : ''));
const approvalRedirects = Object.fromEntries([
  ...approvalLangPrefixes.flatMap(lang => [
    ...Object.entries(RENAMED_MANUAL_APPROVAL_PAGES).map(([page, target]) => [`${lang}/manual/foundation/approvals/${page}`, `${lang}/manual/foundation/approvals/${target}`]),
    [`${lang}/manual/foundation/approvals/reference/`, `${lang}/develop/app/approvals/definition/`],
    [`${lang}/manual/foundation/approvals/reference/files/`, `${lang}/develop/app/approvals/definition/`],
    [`${lang}/manual/foundation/approvals/reference/hooks/`, `${lang}/develop/app/approvals/hooks/`],
    [`${lang}/manual/foundation/approvals/reference/form-pages/`, `${lang}/develop/app/approvals/form-pages/`],
    [`${lang}/manual/foundation/approvals/reference/extensions/`, `${lang}/develop/app/approvals/extensions/`],
    [`${lang}/manual/foundation/approvals/reference/cli/`, `${lang}/develop/app/approvals/cli/`],
    [`${lang}/develop/app/server/approvals/`, `${lang}/develop/app/approvals/definition/`],
    [`${lang}/develop/app/approvals/`, `${lang}/develop/app/approvals/definition/`],
    [`${lang}/develop/app/approvals/files/`, `${lang}/develop/app/approvals/definition/`],
  ]),
  ...['', '/zh-CN', '/ja-JP'].flatMap(lang =>
    Object.entries(MOVED_APPROVAL_PAGES).map(([page, target]) => [`${lang}/manual/collaboration/approval-flows/${page}`, `${lang}/${target}`]),
  ),
]);
// Exclude placeholder pages and pages with front matter `deprecated: true` from sitemap-0.xml, without adding noindex to the deprecated ones before their 301 cutover.
const noindex = [...site.pages.filter(p => p.placeholder || isDeprecatedPage(p)).map(p => p.url), '/404.html'];

export default defineConfig({
  site: config.site.origin,
  outDir: DIST,
  trailingSlash: 'always',
  // Former addresses under /core/, /getting-started/, /start/, /guides/ and /faq/ are redirected with a 301 by the CDN (see notes/core-to-develop-redirects.md), not here.
  redirects: {
    ...approvalRedirects,
    '/apps/support/workflows/': '/apps/support/ticket-rules/',
    '/zh-CN/apps/support/workflows/': '/zh-CN/apps/support/ticket-rules/',
    '/ja-JP/apps/support/workflows/': '/ja-JP/apps/support/ticket-rules/',
    '/studio/configure/workload/': '/studio/use/my-tasks/#agent-queue',
    '/studio/project/progress/': '/studio/project/settings/#project-overview',
    '/studio/use/sessions/': '/studio/join/runner-agent/',
    '/zh-CN/studio/configure/workload/': '/zh-CN/studio/use/my-tasks/#agent-queue',
    '/zh-CN/studio/project/progress/': '/zh-CN/studio/project/settings/#project-overview',
    '/zh-CN/studio/use/sessions/': '/zh-CN/studio/join/runner-agent/',
    '/ja-JP/studio/configure/workload/': '/ja-JP/studio/use/my-tasks/#agent-queue',
    '/ja-JP/studio/project/progress/': '/ja-JP/studio/project/settings/#project-overview',
    '/ja-JP/studio/use/sessions/': '/ja-JP/studio/join/runner-agent/',
    // Consolidated & restructured Studio pages (3 languages)
    ...Object.fromEntries(
      ['', '/zh-CN', '/ja-JP'].flatMap(lang => [
        [`${lang}/studio/intro/what-is-studio/`, `${lang}/studio/`],
        [`${lang}/studio/intro/concepts/`, `${lang}/studio/`],
        [`${lang}/studio/setup/`, `${lang}/studio/setup/install/`],
        [`${lang}/studio/setup/license/`, `${lang}/studio/setup/install/`],
        [`${lang}/studio/setup/git/`, `${lang}/studio/configure/git/`],
        [`${lang}/studio/setup/shared-runtimes/`, `${lang}/studio/configure/runtimes/`],
        [`${lang}/studio/setup/agents/`, `${lang}/studio/configure/agents/`],
        [`${lang}/studio/setup/ci/`, `${lang}/studio/configure/checks/`],
        [`${lang}/studio/setup/invite/`, `${lang}/studio/admin/members-and-roles/`],
        [`${lang}/studio/join/`, `${lang}/studio/admin/members-and-roles/`],
        [`${lang}/studio/join/sign-in/`, `${lang}/studio/admin/members-and-roles/`],
        [`${lang}/studio/join/personal-runtime/`, `${lang}/studio/configure/runtimes/`],
        [`${lang}/studio/use/answer/`, `${lang}/studio/use/follow-progress/`],
        [`${lang}/studio/use/inbox/`, `${lang}/studio/use/my-tasks/`],
        [`${lang}/studio/project/checks-and-review/`, `${lang}/studio/use/accept/`],
        [`${lang}/studio/project/release/`, `${lang}/studio/release/overview/`],
        [`${lang}/studio/release/previews/`, `${lang}/studio/configure/pr-previews/`],
        [`${lang}/studio/release/versions/`, `${lang}/studio/release/overview/`],
        [`${lang}/studio/quality/standards/`, `${lang}/studio/quality/overview/`],
        [`${lang}/studio/reference/statuses-and-permissions/`, `${lang}/studio/admin/members-and-roles/`],
      ]),
    ),
    '/zh-CN/studio/quality/follow-ups/': '/zh-CN/studio/quality/reports/#follow-ups',
    '/zh-CN/studio/quality/metrics/': '/zh-CN/studio/quality/overview/',
    '/zh-CN/studio/quality/scenarios/': '/zh-CN/studio/quality/overview/#scenarios',
    '/studio/quality/follow-ups/': '/studio/quality/reports/#follow-ups',
    '/studio/quality/metrics/': '/studio/quality/overview/',
    '/studio/quality/scenarios/': '/studio/quality/overview/#scenarios',
    '/ja-JP/studio/quality/follow-ups/': '/ja-JP/studio/quality/reports/#follow-ups',
    '/ja-JP/studio/quality/metrics/': '/ja-JP/studio/quality/overview/',
    '/ja-JP/studio/quality/scenarios/': '/ja-JP/studio/quality/overview/#scenarios',
    '/studio/join/connect-computer/': '/studio/join/runner-agent/',
    '/zh-CN/studio/join/connect-computer/': '/zh-CN/studio/join/runner-agent/',
    '/ja-JP/studio/join/connect-computer/': '/ja-JP/studio/join/runner-agent/',
    '/studio/reference/agent-execution/': '/studio/intro/agent-team/',
    '/studio/reference/concepts/': '/studio/',
    '/zh-CN/studio/reference/agent-execution/': '/zh-CN/studio/intro/agent-team/',
    '/zh-CN/studio/reference/concepts/': '/zh-CN/studio/',
    '/ja-JP/studio/reference/agent-execution/': '/ja-JP/studio/intro/agent-team/',
    '/ja-JP/studio/reference/concepts/': '/ja-JP/studio/',
    '/studio/setup/first-request/': '/studio/admin/members-and-roles/',
    '/zh-CN/studio/setup/first-request/': '/zh-CN/studio/admin/members-and-roles/',
    '/ja-JP/studio/setup/first-request/': '/ja-JP/studio/admin/members-and-roles/',

    '/studio/setup/with-agent/': '/studio/setup/install/',
    '/zh-CN/studio/setup/with-agent/': '/zh-CN/studio/setup/install/',
    '/ja-JP/studio/setup/with-agent/': '/ja-JP/studio/setup/install/',

    '/manual/start/prepare-environment/': '/manual/start/create-and-start/#prerequisites',
    '/manual/agent/overview/': '/manual/agent/workflow/',
    '/manual/agent/local-agent/': '/manual/start/first-feature/',
    '/zh-CN/manual/start/prepare-environment/': '/zh-CN/manual/start/create-and-start/#环境要求',
    '/zh-CN/manual/agent/overview/': '/zh-CN/manual/agent/workflow/',
    '/zh-CN/manual/agent/local-agent/': '/zh-CN/manual/start/first-feature/',
    '/ja-JP/manual/start/prepare-environment/': '/ja-JP/manual/start/create-and-start/#環境要件',
    '/ja-JP/manual/agent/overview/': '/ja-JP/manual/agent/workflow/',
    '/ja-JP/manual/agent/local-agent/': '/ja-JP/manual/start/first-feature/',
    '/manual/foundation/mail/overview/': '/manual/foundation/mail/',
    '/manual/foundation/mail/workspace/': '/manual/foundation/mail/',
    '/manual/foundation/mail/team/': '/manual/foundation/mail/',
    '/manual/foundation/mail/accounts/': '/manual/foundation/mail/',
    '/manual/foundation/mail/admin/': '/manual/foundation/mail/',
    '/zh-CN/manual/foundation/mail/overview/': '/zh-CN/manual/foundation/mail/',
    '/zh-CN/manual/foundation/mail/workspace/': '/zh-CN/manual/foundation/mail/',
    '/zh-CN/manual/foundation/mail/team/': '/zh-CN/manual/foundation/mail/',
    '/zh-CN/manual/foundation/mail/accounts/': '/zh-CN/manual/foundation/mail/',
    '/zh-CN/manual/foundation/mail/admin/': '/zh-CN/manual/foundation/mail/',
    '/ja-JP/manual/foundation/mail/overview/': '/ja-JP/manual/foundation/mail/',
    '/ja-JP/manual/foundation/mail/workspace/': '/ja-JP/manual/foundation/mail/',
    '/ja-JP/manual/foundation/mail/team/': '/ja-JP/manual/foundation/mail/',
    '/ja-JP/manual/foundation/mail/accounts/': '/ja-JP/manual/foundation/mail/',
    '/ja-JP/manual/foundation/mail/admin/': '/ja-JP/manual/foundation/mail/',
    '/manual/foundation/departments/members/': '/manual/foundation/organization/',
    '/manual/foundation/departments/org-chart-and-reporting/': '/manual/foundation/organization/',
    '/zh-CN/manual/foundation/departments/members/': '/zh-CN/manual/foundation/organization/',
    '/zh-CN/manual/foundation/departments/org-chart-and-reporting/': '/zh-CN/manual/foundation/organization/',
    '/ja-JP/manual/foundation/departments/members/': '/ja-JP/manual/foundation/organization/',
    '/ja-JP/manual/foundation/departments/org-chart-and-reporting/': '/ja-JP/manual/foundation/organization/',
    '/manual/foundation/agents/overview/': '/manual/foundation/business-agents/',
    '/manual/foundation/agents/agents/': '/manual/foundation/business-agents/',
    '/manual/foundation/agents/chat/': '/manual/foundation/business-agents/',
    '/manual/agent/online-agent/': '/manual/foundation/business-agents/',
    '/manual/foundation/agents/models/': '/manual/foundation/models/',
    '/manual/foundation/agents/usage/': '/manual/foundation/usage/',
    '/manual/foundation/models-and-usage/': '/manual/foundation/models/',
    '/manual/foundation/agents/runtimes/': '/manual/foundation/runtimes/',
    '/manual/foundation/agents/skills/': '/manual/foundation/skills/',
    '/manual/foundation/runtimes-and-skills/': '/manual/foundation/runtimes/',
    '/manual/foundation/agents/cli-and-mcp/': '/manual/foundation/cli-and-mcp/',
    '/manual/agent/app-cli/': '/manual/foundation/cli-and-mcp/',
    '/zh-CN/manual/foundation/agents/overview/': '/zh-CN/manual/foundation/business-agents/',
    '/zh-CN/manual/foundation/agents/agents/': '/zh-CN/manual/foundation/business-agents/',
    '/zh-CN/manual/foundation/agents/chat/': '/zh-CN/manual/foundation/business-agents/',
    '/zh-CN/manual/agent/online-agent/': '/zh-CN/manual/foundation/business-agents/',
    '/zh-CN/manual/foundation/agents/models/': '/zh-CN/manual/foundation/models/',
    '/zh-CN/manual/foundation/agents/usage/': '/zh-CN/manual/foundation/usage/',
    '/zh-CN/manual/foundation/models-and-usage/': '/zh-CN/manual/foundation/models/',
    '/zh-CN/manual/foundation/agents/runtimes/': '/zh-CN/manual/foundation/runtimes/',
    '/zh-CN/manual/foundation/agents/skills/': '/zh-CN/manual/foundation/skills/',
    '/zh-CN/manual/foundation/runtimes-and-skills/': '/zh-CN/manual/foundation/runtimes/',
    '/zh-CN/manual/foundation/agents/cli-and-mcp/': '/zh-CN/manual/foundation/cli-and-mcp/',
    '/zh-CN/manual/agent/app-cli/': '/zh-CN/manual/foundation/cli-and-mcp/',
    '/ja-JP/manual/foundation/agents/overview/': '/ja-JP/manual/foundation/business-agents/',
    '/ja-JP/manual/foundation/agents/agents/': '/ja-JP/manual/foundation/business-agents/',
    '/ja-JP/manual/foundation/agents/chat/': '/ja-JP/manual/foundation/business-agents/',
    '/ja-JP/manual/agent/online-agent/': '/ja-JP/manual/foundation/business-agents/',
    '/ja-JP/manual/foundation/agents/models/': '/ja-JP/manual/foundation/models/',
    '/ja-JP/manual/foundation/agents/usage/': '/ja-JP/manual/foundation/usage/',
    '/ja-JP/manual/foundation/models-and-usage/': '/ja-JP/manual/foundation/models/',
    '/ja-JP/manual/foundation/agents/runtimes/': '/ja-JP/manual/foundation/runtimes/',
    '/ja-JP/manual/foundation/agents/skills/': '/ja-JP/manual/foundation/skills/',
    '/ja-JP/manual/foundation/runtimes-and-skills/': '/ja-JP/manual/foundation/runtimes/',
    '/ja-JP/manual/foundation/agents/cli-and-mcp/': '/ja-JP/manual/foundation/cli-and-mcp/',
    '/ja-JP/manual/agent/app-cli/': '/ja-JP/manual/foundation/cli-and-mcp/',
    '/manual/platform/multi-tenant/': '/manual/platform/multi-tenant/overview/',
    '/manual/platform/multi-tenant/deploy-and-nodes/': '/manual/platform/multi-tenant/deploy/',
    '/manual/platform/multi-tenant/setup-and-security/': '/manual/platform/multi-tenant/deploy/',
    '/manual/platform/multi-tenant/apps-and-releases/': '/manual/platform/multi-tenant/releases/',
    '/manual/platform/multi-tenant/tenants-and-releases/': '/manual/platform/multi-tenant/tenants/',
    '/manual/platform/multi-tenant/operations/': '/manual/platform/multi-tenant/nodes/',
    '/manual/platform/multi-tenant/upgrade-backup-ops/': '/manual/platform/multi-tenant/backups-and-alerts/',
    '/zh-CN/manual/platform/multi-tenant/': '/zh-CN/manual/platform/multi-tenant/overview/',
    '/zh-CN/manual/platform/multi-tenant/deploy-and-nodes/': '/zh-CN/manual/platform/multi-tenant/deploy/',
    '/zh-CN/manual/platform/multi-tenant/setup-and-security/': '/zh-CN/manual/platform/multi-tenant/deploy/',
    '/zh-CN/manual/platform/multi-tenant/apps-and-releases/': '/zh-CN/manual/platform/multi-tenant/releases/',
    '/zh-CN/manual/platform/multi-tenant/tenants-and-releases/': '/zh-CN/manual/platform/multi-tenant/tenants/',
    '/zh-CN/manual/platform/multi-tenant/operations/': '/zh-CN/manual/platform/multi-tenant/nodes/',
    '/zh-CN/manual/platform/multi-tenant/upgrade-backup-ops/': '/zh-CN/manual/platform/multi-tenant/backups-and-alerts/',
    '/ja-JP/manual/platform/multi-tenant/': '/ja-JP/manual/platform/multi-tenant/overview/',
    '/ja-JP/manual/platform/multi-tenant/deploy-and-nodes/': '/ja-JP/manual/platform/multi-tenant/deploy/',
    '/ja-JP/manual/platform/multi-tenant/setup-and-security/': '/ja-JP/manual/platform/multi-tenant/deploy/',
    '/ja-JP/manual/platform/multi-tenant/apps-and-releases/': '/ja-JP/manual/platform/multi-tenant/releases/',
    '/ja-JP/manual/platform/multi-tenant/tenants-and-releases/': '/ja-JP/manual/platform/multi-tenant/tenants/',
    '/ja-JP/manual/platform/multi-tenant/operations/': '/ja-JP/manual/platform/multi-tenant/nodes/',
    '/ja-JP/manual/platform/multi-tenant/upgrade-backup-ops/': '/ja-JP/manual/platform/multi-tenant/backups-and-alerts/',
  },
  build: { format: 'directory', assets: '_astro', inlineStylesheets: 'never' },
  vite: {
    build: { assetsInlineLimit: 0 },
    plugins: [{
      name: 'docs-local-ai-proxy',
      enforce: 'pre',
      configureServer(server) {
        const proxyAi = createAiProxy(process.env.DOCS_AI_PROXY_TARGET ?? 'http://127.0.0.1:3100');
        server.middlewares.use((req, res, next) => { if (!proxyAi(req, res)) next(); });
      },
    }],
  },
  markdown: {
    syntaxHighlight: { type: 'shiki', excludeLangs: SPECIAL_LANGS },
    shikiConfig: {
      theme: 'css-variables',
      // The theme colors come from CSS variables (src/styles/docs.css); the toolbar and block look come from rehype-docs
      transformers: [codeTitleTransformer, { pre(node) { delete node.properties.style; } }],
    },
    processor: unified({
      gfm: true,
      smartypants: false,
      remarkPlugins: [remarkFigures, remarkCallouts, remarkLinks],
      rehypePlugins: [rehypeDocs],
    }),
  },
  integrations: [
    sitemap({
      i18n: { defaultLocale: config.defaultLanguage.code, locales: Object.fromEntries(config.languages.map(l => [l.dir || l.code, l.hreflang])) },
      serialize: xDefaultSerializer({ dirs: config.languages.map(l => l.dir).filter(Boolean), defaultLang: config.defaultLanguage.hreflang }),
      filter: noindexFilter(noindex),
    }),
    siteFiles({ robots: { sitemap: 'sitemap-index.xml' }, ...docsFiles(site) }),
    docs(),
  ],
});
