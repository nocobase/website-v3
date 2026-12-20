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
import { getSite } from './src/lib/site.mjs';

// Output contract (the CDN's back-to-origin rules depend on it, see scripts/deploy-cdn/deploy-cdn.mjs): every page is <path>/index.html, addresses have no extension and end with /, English is at the root and other languages under /<dir>/, the root has one 404.html.
// DOCS_SITE_ORIGIN sets the site origin (docs.config.ts), DOCS_OUT_DIR the output directory (default doc/dist).
const site = getSite();
const { config } = site;
// Approvals: the guide is in the User Guide under Application foundation (manual/foundation/approvals/) and the developer reference under Develop (core/using-plugins/approvals/).
// Former URLs (core/using-plugins/collaboration/approval-flows/, .../approvals/ as linked from the plugin READMEs, and manual/collaboration/approval-flows/) and the retired Approvals and Task Center guides redirect there in every language.
const APPROVAL_PAGE_TARGETS: Record<string, string> = {
  '': 'manual/foundation/approvals/',
  'quickstart/': 'manual/foundation/approvals/quickstart/',
  'design-with-agent/': 'manual/foundation/approvals/design-with-agent/',
  'designer/': 'manual/foundation/approvals/designer/',
  'versions/': 'manual/foundation/approvals/versions/',
  'participate/': 'manual/foundation/approvals/participate/',
  'manage/': 'manual/foundation/approvals/manage/',
  'operations/': 'manual/foundation/approvals/operations/',
  'faq/': 'manual/foundation/approvals/faq/',
  'actions-and-extensions/': 'core/using-plugins/approvals/actions/',
  'form-pages/': 'core/using-plugins/approvals/form-pages/',
  'reference/': 'core/using-plugins/approvals/cli/',
};
const approvalRedirects = Object.fromEntries(
  ['', '/zh-CN', '/ja-JP'].flatMap(lang => {
    const from = `${lang}/core/using-plugins/collaboration`;
    const overview = `${lang}/${APPROVAL_PAGE_TARGETS['']}`;
    return [
      [`${from}/approval/`, overview],
      [`${from}/task-center/`, overview],
      ...Object.entries(APPROVAL_PAGE_TARGETS).flatMap(([page, target]) => [
        [`${from}/approval-flows/${page}`, `${lang}/${target}`],
        [`${from}/approvals/${page}`, `${lang}/${target}`],
        [`${lang}/manual/collaboration/approval-flows/${page}`, `${lang}/${target}`],
      ]),
    ];
  }),
);
const noindex = [...site.pages.filter(p => p.placeholder).map(p => p.url), '/404.html'];

export default defineConfig({
  site: config.site.origin,
  outDir: DIST,
  trailingSlash: 'always',
  redirects: {
    ...approvalRedirects,
    '/zh-CN/studio/quality/follow-ups/': '/zh-CN/studio/quality/reports/#follow-ups',
    '/zh-CN/studio/quality/metrics/': '/zh-CN/studio/quality/standards/',
    '/zh-CN/studio/quality/scenarios/': '/zh-CN/studio/quality/settings/#scenarios',
    '/studio/quality/follow-ups/': '/studio/quality/reports/#follow-ups',
    '/studio/quality/metrics/': '/studio/quality/standards/',
    '/studio/quality/scenarios/': '/studio/quality/settings/#scenarios',
    '/ja-JP/studio/quality/follow-ups/': '/ja-JP/studio/quality/reports/#follow-ups',
    '/ja-JP/studio/quality/metrics/': '/ja-JP/studio/quality/standards/',
    '/ja-JP/studio/quality/scenarios/': '/ja-JP/studio/quality/settings/#scenarios',
    '/ja-JP/core/multi-app/templates/': '/ja-JP/core/architecture/multi-app/artifacts/',
    '/ja-JP/core/multi-app/environments/': '/ja-JP/core/architecture/multi-app/nodes/',
    '/zh-CN/core/multi-app/templates/': '/zh-CN/core/architecture/multi-app/artifacts/',
    '/zh-CN/core/multi-app/environments/': '/zh-CN/core/architecture/multi-app/nodes/',
    '/core/multi-app/templates/': '/core/architecture/multi-app/artifacts/',
    '/core/multi-app/environments/': '/core/architecture/multi-app/nodes/',
    '/ja-JP/core/architecture/multi-app/environments/': '/ja-JP/core/architecture/multi-app/nodes/',
    '/ja-JP/core/architecture/multi-app/templates/': '/ja-JP/core/architecture/multi-app/artifacts/',
    '/zh-CN/core/architecture/multi-app/environments/': '/zh-CN/core/architecture/multi-app/nodes/',
    '/zh-CN/core/architecture/multi-app/templates/': '/zh-CN/core/architecture/multi-app/artifacts/',
    '/core/architecture/multi-app/environments/': '/core/architecture/multi-app/nodes/',
    '/core/architecture/multi-app/templates/': '/core/architecture/multi-app/artifacts/',
    '/core/multi-app/overview/': '/core/architecture/multi-app/overview/',
    '/core/multi-app/quickstart/': '/core/architecture/multi-app/quickstart/',
    '/core/multi-app/development/': '/core/architecture/multi-app/development/',
    '/core/multi-app/management/': '/core/architecture/multi-app/management/',
    '/core/multi-app/single-sign-on/': '/core/architecture/multi-app/single-sign-on/',
    '/core/multi-app/external-apps/': '/core/architecture/multi-app/external-apps/',
    '/core/multi-app/migration/': '/core/architecture/multi-app/external-apps/',
    '/core/multi-app/deployment/': '/core/architecture/multi-app/nodes/',
    '/zh-CN/core/multi-app/overview/': '/zh-CN/core/architecture/multi-app/overview/',
    '/zh-CN/core/multi-app/quickstart/': '/zh-CN/core/architecture/multi-app/quickstart/',
    '/zh-CN/core/multi-app/development/': '/zh-CN/core/architecture/multi-app/development/',
    '/zh-CN/core/multi-app/management/': '/zh-CN/core/architecture/multi-app/management/',
    '/zh-CN/core/multi-app/single-sign-on/': '/zh-CN/core/architecture/multi-app/single-sign-on/',
    '/zh-CN/core/multi-app/external-apps/': '/zh-CN/core/architecture/multi-app/external-apps/',
    '/zh-CN/core/multi-app/migration/': '/zh-CN/core/architecture/multi-app/external-apps/',
    '/zh-CN/core/multi-app/deployment/': '/zh-CN/core/architecture/multi-app/nodes/',
    '/ja-JP/core/multi-app/overview/': '/ja-JP/core/architecture/multi-app/overview/',
    '/ja-JP/core/multi-app/quickstart/': '/ja-JP/core/architecture/multi-app/quickstart/',
    '/ja-JP/core/multi-app/development/': '/ja-JP/core/architecture/multi-app/development/',
    '/ja-JP/core/multi-app/management/': '/ja-JP/core/architecture/multi-app/management/',
    '/ja-JP/core/multi-app/single-sign-on/': '/ja-JP/core/architecture/multi-app/single-sign-on/',
    '/ja-JP/core/multi-app/external-apps/': '/ja-JP/core/architecture/multi-app/external-apps/',
    '/ja-JP/core/multi-app/migration/': '/ja-JP/core/architecture/multi-app/external-apps/',
    '/ja-JP/core/multi-app/deployment/': '/ja-JP/core/architecture/multi-app/nodes/',
    '/core/architecture/multi-app/migration/': '/core/architecture/multi-app/external-apps/',
    '/core/architecture/multi-app/deployment/': '/core/architecture/multi-app/nodes/',
    '/zh-CN/core/architecture/multi-app/migration/': '/zh-CN/core/architecture/multi-app/external-apps/',
    '/zh-CN/core/architecture/multi-app/deployment/': '/zh-CN/core/architecture/multi-app/nodes/',
    '/ja-JP/core/architecture/multi-app/migration/': '/ja-JP/core/architecture/multi-app/external-apps/',
    '/ja-JP/core/architecture/multi-app/deployment/': '/ja-JP/core/architecture/multi-app/nodes/',
    '/studio/join/connect-computer/': '/studio/join/runner-agent/',
    '/zh-CN/studio/join/connect-computer/': '/zh-CN/studio/join/runner-agent/',
    '/ja-JP/studio/join/connect-computer/': '/ja-JP/studio/join/runner-agent/',
    '/studio/reference/agent-execution/': '/studio/intro/agent-team/',
    '/studio/reference/concepts/': '/studio/intro/concepts/',
    '/zh-CN/studio/reference/agent-execution/': '/zh-CN/studio/intro/agent-team/',
    '/zh-CN/studio/reference/concepts/': '/zh-CN/studio/intro/concepts/',
    '/ja-JP/studio/reference/agent-execution/': '/ja-JP/studio/intro/agent-team/',
    '/ja-JP/studio/reference/concepts/': '/ja-JP/studio/intro/concepts/',
    '/core/reference/compatibility/': '/core/developing-apps/compatibility/',
    '/core/reference/database-configuration/': '/core/developing-apps/database-configuration/',
    '/core/getting-started/create-app-with-database/': '/core/developing-apps/database-configuration/',
    '/studio/setup/first-request/': '/getting-started/collaborate-with-studio/',
    '/getting-started/quick-install-studio/': '/getting-started/collaborate-with-studio/',
    '/getting-started/from-v2/': '/faq/from-v2/',
    '/getting-started/glossary/': '/getting-started/what-is-nocobase/',
    '/core/getting-started/create-app/': '/getting-started/develop-your-first-app/#create-and-start-the-application',
    '/core/getting-started/build-your-first-app/': '/getting-started/develop-your-first-app/#describe-your-first-business-requirement',
    '/core/getting-started/develop-with-an-agent/': '/getting-started/develop-your-first-app/#refine-and-continue-developing',
    '/start/from-v2/': '/faq/from-v2/',
    '/start/glossary/': '/getting-started/what-is-nocobase/',
    '/zh-CN/core/reference/compatibility/': '/zh-CN/core/developing-apps/compatibility/',
    '/zh-CN/core/reference/database-configuration/': '/zh-CN/core/developing-apps/database-configuration/',
    '/zh-CN/core/getting-started/create-app-with-database/': '/zh-CN/core/developing-apps/database-configuration/',
    '/zh-CN/studio/setup/first-request/': '/zh-CN/getting-started/collaborate-with-studio/',
    '/zh-CN/getting-started/quick-install-studio/': '/zh-CN/getting-started/collaborate-with-studio/',
    '/zh-CN/getting-started/from-v2/': '/zh-CN/faq/from-v2/',
    '/zh-CN/getting-started/glossary/': '/zh-CN/getting-started/what-is-nocobase/',
    '/zh-CN/core/getting-started/create-app/': '/zh-CN/getting-started/develop-your-first-app/#创建并启动应用',
    '/zh-CN/core/getting-started/build-your-first-app/': '/zh-CN/getting-started/develop-your-first-app/#提出第一个业务需求',
    '/zh-CN/core/getting-started/develop-with-an-agent/': '/zh-CN/getting-started/develop-your-first-app/#调整功能并继续迭代',
    '/zh-CN/start/from-v2/': '/zh-CN/faq/from-v2/',
    '/zh-CN/start/glossary/': '/zh-CN/getting-started/what-is-nocobase/',
    '/ja-JP/core/reference/compatibility/': '/ja-JP/core/developing-apps/compatibility/',
    '/ja-JP/core/reference/database-configuration/': '/ja-JP/core/developing-apps/database-configuration/',
    '/ja-JP/core/getting-started/create-app-with-database/': '/ja-JP/core/developing-apps/database-configuration/',
    '/ja-JP/studio/setup/first-request/': '/ja-JP/getting-started/collaborate-with-studio/',
    '/ja-JP/getting-started/quick-install-studio/': '/ja-JP/getting-started/collaborate-with-studio/',
    '/ja-JP/getting-started/from-v2/': '/ja-JP/faq/from-v2/',
    '/ja-JP/getting-started/glossary/': '/ja-JP/getting-started/what-is-nocobase/',
    '/ja-JP/core/getting-started/create-app/': '/ja-JP/getting-started/develop-your-first-app/#アプリを作成して起動する',
    '/ja-JP/core/getting-started/build-your-first-app/': '/ja-JP/getting-started/develop-your-first-app/#最初の業務要件を伝える',
    '/ja-JP/core/getting-started/develop-with-an-agent/': '/ja-JP/getting-started/develop-your-first-app/#改善して開発を続ける',
    '/ja-JP/start/from-v2/': '/ja-JP/faq/from-v2/',
    '/ja-JP/start/glossary/': '/ja-JP/getting-started/what-is-nocobase/',
    '/start/what-is-nocobase/': '/getting-started/what-is-nocobase/',
    '/zh-CN/start/what-is-nocobase/': '/zh-CN/getting-started/what-is-nocobase/',
    '/ja-JP/start/what-is-nocobase/': '/ja-JP/getting-started/what-is-nocobase/',

    '/studio/setup/with-agent/': '/studio/setup/',
    '/zh-CN/studio/setup/with-agent/': '/zh-CN/studio/setup/',
    '/ja-JP/studio/setup/with-agent/': '/ja-JP/studio/setup/',

    '/core/getting-started/what-is-core/': '/core/',
    '/core/getting-started/what-is-core-2/': '/core/',
    '/core/getting-started/create-app-2/': '/getting-started/develop-your-first-app/#create-and-start-the-application',
    '/core/getting-started/project-structure/': '/core/developing-apps/project-structure/',
    '/core/tutorials/build-your-first-app/': '/getting-started/develop-your-first-app/#describe-your-first-business-requirement',
    '/core/tutorials/build-your-first-app-3/': '/getting-started/develop-your-first-app/#describe-your-first-business-requirement',
    '/core/tutorials/build-your-first-app-agent-first/': '/getting-started/develop-your-first-app/#describe-your-first-business-requirement',
    '/core/developing-apps/overview-2/': '/core/developing-apps/overview/',
    '/core/developing-apps/develop-with-an-agent/': '/getting-started/develop-your-first-app/#refine-and-continue-developing',
    '/core/developing-apps/develop-with-an-agent-2/': '/getting-started/develop-your-first-app/#refine-and-continue-developing',
    '/zh-CN/core/getting-started/what-is-core/': '/zh-CN/core/',
    '/zh-CN/core/getting-started/what-is-core-2/': '/zh-CN/core/',
    '/zh-CN/core/getting-started/create-app-2/': '/zh-CN/getting-started/develop-your-first-app/#创建并启动应用',
    '/zh-CN/core/getting-started/project-structure/': '/zh-CN/core/developing-apps/project-structure/',
    '/zh-CN/core/tutorials/build-your-first-app/': '/zh-CN/getting-started/develop-your-first-app/#提出第一个业务需求',
    '/zh-CN/core/tutorials/build-your-first-app-3/': '/zh-CN/getting-started/develop-your-first-app/#提出第一个业务需求',
    '/zh-CN/core/tutorials/build-your-first-app-agent-first/': '/zh-CN/getting-started/develop-your-first-app/#提出第一个业务需求',
    '/zh-CN/core/developing-apps/overview-2/': '/zh-CN/core/developing-apps/overview/',
    '/zh-CN/core/developing-apps/develop-with-an-agent/': '/zh-CN/getting-started/develop-your-first-app/#调整功能并继续迭代',
    '/zh-CN/core/developing-apps/develop-with-an-agent-2/': '/zh-CN/getting-started/develop-your-first-app/#调整功能并继续迭代',
    '/core/tutorials/build-your-first-feature/': '/getting-started/develop-your-first-app/#describe-your-first-business-requirement',
    '/core/tutorials/build-your-first-feature-agent-first/': '/getting-started/develop-your-first-app/#describe-your-first-business-requirement',
    '/zh-CN/core/tutorials/build-your-first-feature/': '/zh-CN/getting-started/develop-your-first-app/#提出第一个业务需求',
    '/zh-CN/core/tutorials/build-your-first-feature-agent-first/': '/zh-CN/getting-started/develop-your-first-app/#提出第一个业务需求',
    '/core/framework/services/client-services/': '/core/framework/services/integration/',
    '/core/framework/services/server-services/': '/core/framework/services/integration/',
    '/zh-CN/core/framework/services/client-services/': '/zh-CN/core/framework/services/integration/',
    '/zh-CN/core/framework/services/server-services/': '/zh-CN/core/framework/services/integration/',
    '/core/extension-development/initial-data/': '/core/extension-development/database-and-migrations/',
    '/zh-CN/core/extension-development/initial-data/': '/zh-CN/core/extension-development/database-and-migrations/',
    '/core/developing-apps/initial-data/': '/core/developing-apps/data-models-and-migrations/',
    '/zh-CN/core/developing-apps/initial-data/': '/zh-CN/core/developing-apps/data-models-and-migrations/',
    '/core/developing-apps/localization-and-themes/': '/core/developing-apps/localization/',
    '/zh-CN/core/developing-apps/localization-and-themes/': '/zh-CN/core/developing-apps/localization/',
    '/guides/prepare-environment/': '/manual/start/prepare-environment/',
    '/guides/choose-agent-and-model/': '/manual/start/prepare-environment/#choose-a-coding-tool',
    '/guides/prompts/': '/manual/agent/prompts/',
    '/guides/upgrade-core/': '/core/developing-apps/upgrade-nocobase-core/',
    '/zh-CN/guides/prepare-environment/': '/zh-CN/manual/start/prepare-environment/',
    '/zh-CN/guides/choose-agent-and-model/': '/zh-CN/manual/start/prepare-environment/#选择编码工具',
    '/zh-CN/guides/prompts/': '/zh-CN/manual/agent/prompts/',
    '/zh-CN/guides/upgrade-core/': '/zh-CN/core/developing-apps/upgrade-nocobase-core/',
    '/ja-JP/guides/prepare-environment/': '/ja-JP/manual/start/prepare-environment/',
    '/ja-JP/guides/choose-agent-and-model/': '/ja-JP/manual/start/prepare-environment/#コーディングツールを選ぶ',
    '/ja-JP/guides/prompts/': '/ja-JP/manual/agent/prompts/',
    '/ja-JP/guides/upgrade-core/': '/ja-JP/core/developing-apps/upgrade-nocobase-core/',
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
