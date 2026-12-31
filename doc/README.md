# NocoBase 3 Documentation

The source of the NocoBase 3 docs site (`docs.nocobase.com`): an Astro static site in the pnpm workspace, sharing its header, footer, styles and fonts with the website through `packages/shared/`.

```
doc/
├── docs.config.ts   Site config: origin, languages (and their interface strings), sections, links, analytics
├── content/         The pages, one Markdown file per page; menus in meta.json files
│   ├── index.md, manual/, develop/, studio/, apps/   English, mirroring the URLs (served at the site root)
│   ├── zh-CN/       Simplified Chinese (served under /zh-CN/)
│   ├── ja-JP/       Japanese (served under /ja-JP/), with the same pages and menus
│   ├── de-DE/       German (served under /de-DE/), with the same pages and menus
│   ├── fr-FR/       French (served under /fr-FR/), with the same pages and menus
│   ├── id-ID/       Indonesian (served under /id-ID/), with the same pages and menus
│   └── vi-VN/       Vietnamese (served under /vi-VN/), with the same pages and menus
├── figures/         Figure fragments (HTML), referenced from content with ::figure name | caption; figures/en/, figures/ja-JP/, figures/de-DE/, figures/fr-FR/, figures/id-ID/, and figures/vi-VN/ hold localized versions
├── plugins/         remark and rehype plugins (figures, callouts, links, code blocks, tables, images)
├── public/assets/   Files copied as they are, served under /assets/. Pages load their images from https://static-docs.nocobase.com/v3/<section>/... instead: upload a new image before referencing it, and give a retaken one a new name
├── src/             The Astro app: pages/, layouts/, components/, lib/ (menus, config, checks), scripts/, styles/, integrations/
├── scripts/         The preview server and the v2 redirect prefix check
├── notes/           Tutorial verification, Skill review records, and unpublished drafts (not published)
└── dist/            The generated site (not committed)
```

## Commands

Run them from the repository root (`pnpm install` once), or inside `doc/` without the `doc:` prefix.

```bash
pnpm doc:dev       # Astro dev server on http://localhost:4321/ (no search index)
pnpm doc:build     # writes doc/dist/ and the search index; fails on any content problem
pnpm doc:preview   # serves doc/dist/ on http://localhost:4321/ the way the CDN rules map addresses
pnpm doc:test      # vitest: menus, links, plugins, llms.txt and the output checks
```

`dist/` has the layout of the live site: every page is `<path>/index.html`, addresses have no extension and end with `/` (for example `/manual/start/create-and-start/`), and internal links and assets are root-relative, so use the preview server rather than opening files directly. Besides the pages, the root has `404.html` (English only, the CDN serves a single 404 page), `sitemap-index.xml` and `sitemap-0.xml` (with `hreflang` alternates and `x-default`; placeholder pages and the 404 are left out), `robots.txt`, `llms.txt`, `zh-CN/llms.txt` and `ja-JP/llms.txt`, a `.md` copy of every page (`/manual/index.md`, front matter stripped, title and description added, a `::figure` line replaced by its caption), the search index in `pagefind/`, and the bundled CSS, JavaScript and fonts in `_astro/`. `DOCS_SITE_ORIGIN` sets the site origin (default `https://docs.nocobase.com`), `DOCS_OUT_DIR` the output directory, and `GITHUB_STARS` the star count in the header (a raw number; the default is in `packages/shared/src/config.mjs`).

The Markdown content cache of Astro does not notice changes to figures, menus or plugins; `pnpm doc:build` always starts from a clean, build-only cache in `doc/node_modules/.astro-build/`. Builds preserve `doc/.astro/`, which holds the running dev server's content store, so building while developing does not remove its page entries. In the dev server, titles, descriptions and menus update on the next request; restart after editing figures or plugins. To save memory, the dev server renders only the default language at first and renders another language when one of its pages is first requested, which takes a moment. Language menus, alternates and content checks still cover every language. Invalid content is reported in the terminal while pages keep using the last valid menus and titles.

CI (`.github/workflows/docs.yml`) runs `pnpm install --frozen-lockfile`, `pnpm doc:test` and `pnpm doc:build` on every pull request and push that touches `doc/`, `packages/shared/`, the lockfile or the workflow; a failed build shows up as a failed `Docs build` check. After a change lands on `main`, `Docs publish` runs in the `production` Environment: it uploads `dist/` to a timestamped directory in OSS, switches the CDN back-to-origin rules of `docs.nocobase.com` to it, refreshes the cache, and keeps only the newest two versions (the script is in `scripts/deploy-cdn/`). The Alibaba Cloud keys, bucket, region and CDN domains are secrets of that Environment; see "CI and publishing" in the root `AGENTS.md`.

Old addresses of the v2 documentation (top-level paths and language prefixes such as `/guide/`, `/api/` and `/cn/`) are redirected with a 301 to `nocode.docs.nocobase.com`, so the output root must not have a directory with one of those names. The list is `packages/shared/v2-redirect-prefixes.txt`, kept in sync with the CDN EdgeScript rule `v2_paths_to_nocode_301`; the build fails on a clash (it also rejects `en` and `api` at the root). If you really need one of the names, remove it from both the list and the EdgeScript rule.

## CI and publishing

### AI search Markdown sync

[Docs AI sync](../.github/workflows/docs-ai-sync.yml) sends the Markdown sources to the Linux host running `docs-ai-service`, independently of the static site's OSS/CDN release. It runs on pushes to `main` that change `doc/content/`, `scripts/docs-ai-sync/` or the workflow itself. To run it manually, select **Actions → Docs AI sync → Run workflow → main**. Runs are serialized and check out the current `main` when they execute; they do not wait for the static site to publish.

In the repository's **Settings → Environments → production**, configure these secrets before the first sync. Missing required configuration fails the sync job:

| Type | Name | Value |
| --- | --- | --- |
| Secret | `DOCS_AI_HOST` | SSH hostname or IPv4 address reachable from the GitHub-hosted runner. |
| Secret | `DOCS_AI_USER` | SSH deployment user. |
| Secret | `DOCS_AI_PORT` | SSH port; optional, defaults to `22`. |
| Secret | `DOCS_AI_PATH` | Dedicated absolute directory, for example `/srv/docs-ai-service/markdown`. Use at least two path components, without spaces or `.`/`..` components. |
| Secret | `DOCS_AI_SSH_KEY` | Private key without a passphrase; install the matching public key in the deployment user's `authorized_keys`. |
| Secret | `DOCS_AI_KNOWN_HOSTS` | Verified server host-key records in OpenSSH `known_hosts` format; for a non-default port, use `[host]:port` records. |

The server needs Bash, tar and GNU mv. Give the deployment user write access to the dedicated directory and the service user read access. Configure the service's document reader to use `DOCS_AI_PATH/current`, for example `/srv/docs-ai-service/markdown/current`.

The [sync script](../scripts/docs-ai-sync/sync.sh) uploads a complete snapshot into `releases/<commit>-<timestamp>-<suffix>/`, then atomically switches the `current` symlink after the upload succeeds. It preserves `.md` files under `doc/content/` (including front matter, placeholder pages and language directories) while skipping pages whose front matter sets `deprecated: true`; menus, figures and other assets are excluded. Deleted, renamed, or deprecated documents disappear from the new snapshot. A failed upload leaves `current` unchanged, and an existing ordinary directory named `current` is not replaced.

After a run, check its summary for the synced commit and confirm that the service can read the files through `current`. This workflow does not rebuild search indexes or restart the service; connect those operations according to the service's loading mechanism. Old snapshots and incomplete uploads are retained under `releases/`; clean them up only after the service no longer uses them.

## docs.config.ts

```ts
export default defineDocsConfig({
  site: { origin, title: { en, 'zh-CN', 'ja-JP' }, logo },
  languages: [{ code: 'en', dir: '', hreflang: 'en', label: 'English', website: 'https://www.nocobase.com/', ui: { ... } }, { code: 'zh-CN', dir: 'zh-CN', ... }, { code: 'ja-JP', dir: 'ja-JP', hreflang: 'ja-JP', label: '日本語', ... }],
  sections: [{ id: 'manual', dir: 'manual', extra: ['index'], home: 'manual/index', title: { en: 'Manual', 'zh-CN': '使用手册', 'ja-JP': 'マニュアル' } }, { id: 'develop', dir: 'develop', home: 'develop/index', ... }, ...],
  nav: { github, website, versionSwitch },
  search: { provider: 'pagefind' },
  analytics: { ga4, clarity },
});
```

- `languages`: the first one is the default; it is served at the site root (`dir: ''`) and its content is at the root of `content/`. The others are served under `/<dir>/` and their content is in `content/<dir>/`. The language menu, `hreflang`, the sitemap and one `llms.txt` per language all derive from this list. `ui` holds the interface strings of the language (previous/next, "on this page", search, callout labels, the footer columns, the "not translated yet" hint, ...); a string a language does not set falls back to the first language's.
- Japanese (`ja-JP`), German (`de-DE`), French (`fr-FR`), Indonesian (`id-ID`), and Vietnamese (`vi-VN`) match the homepage language codes. The legacy `/ja/`, `/de/`, `/fr/`, `/id/`, and `/vi/` prefixes redirect to the v2 documentation and must remain reserved. Keep non-default language UI strings explicit to avoid English fallbacks.
- `sections`: the tabs in the header. `dir` is the directory (inside each language's content) with the section's `meta.json` and all its pages; `extra` lists pages outside `dir` that the menu may include (Manual assigns the standalone docs home through `extra: ['index']`); `home` is the page the tab opens. Set `showInNav: false` to omit a section from desktop and mobile header navigation while retaining its pages and sidebar. A section with `menu` is a dropdown instead of a plain tab (Apps lists each app, and its `home` is the first app's page): each item opens a page (`page`, which marks the item current on it and, for an `index` in a directory below the section's own, on the pages below it), is shown greyed out with the `menu.soon` label (`soon: true`), or is a separator (`sep: true`); texts are by language code. The tab stays marked current within the section, through a `.mi > button.on` rule in `src/styles/docs.css`, so the shared header's output for the website does not change. On a page an item covers this way (an app's), the sidebar and the previous / next links show only that item's pages (`menuEntryDir` and `scopeTree` in `src/lib/chrome.mjs`), so the section's single `meta.json` can hold every app's menu.
- The language home pages use `HomeAsk.astro` above the module cards in each `content/.../index.md`. They have no article sidebar or table of contents. The logo opens the site home. The home page is not listed in the sidebar; `index` remains assigned to the section through `extra`.
- `ask.endpoint` is the public base URL of [docs-ai-service](https://github.com/nocobase/docs-ai-service), disabled by default in production builds. After verifying browser access from the deployed site origin, set `DOCS_AI_API_URL` when building to enable the home question form and chat entry points. An empty string hides those entry points and leaves documentation search available. It is public configuration; model credentials stay on the service. The frontend posts to `/v3/answers/stream` with `X-Docs-AI-Session`, `question` (up to 500 characters), the service language (`en-US`, `zh-CN`, `ja-JP`), `productVersion: "3"`, and the official current-page URL. NDJSON progress, answer and error messages follow the service's `src/model.rs` contract. For follow-ups, the frontend sends the previous response’s `continuationId` as `previousAnswerId` in the same session.
- For local testing, run both `DOCS_AI_PROXY_TARGET=http://127.0.0.1:3100 pnpm doc:build` and `DOCS_AI_PROXY_TARGET=http://127.0.0.1:3100 PORT=4322 pnpm doc:preview`. `pnpm doc:dev` uses `/docs-ai` and the local service at `http://127.0.0.1:3100` by default; `DOCS_AI_PROXY_TARGET` can override that target. It selects `/docs-ai` as the frontend URL (unless `DOCS_AI_API_URL` overrides it) and enables a streaming proxy in the local server. Only the docs port needs forwarding to the browser; do not compile a server-loopback address into a page viewed on another machine. Browser Origin and Fetch Metadata headers are preserved, so allow the actual preview origin in the service. The preview proxy is disabled without this variable; the development proxy defaults to the local service. Neither proxy is part of the static production output.
- The service must allow the exact website origin in `DOCS_AI_ALLOWED_ORIGINS`, including local preview origins when needed. If using a same-origin proxy such as `/docs-ai`, preserve browser Origin/Fetch Metadata headers and disable response buffering. Do not create an `/api/` output directory: it is reserved by the CDN. The backend must retrieve NocoBase 3 documentation with current URL mappings; setting `productVersion` alone does not replace its source corpus. References are restricted to verified citations for published pages in this build. Answers marked as answered without a current-site verified reference are withheld; insufficient-evidence responses show the status and requested details. No model HTML or images are rendered. Transport tests use protocol fixtures and do not verify the deployed model or its corpus.
- `analytics` has its own IDs (the same as the website for now), so the docs can change them without touching the website.

## Menus: meta.json

The sidebar of a section is the `meta.json` in the section's directory (`content/manual/meta.json`, `content/zh-CN/manual/meta.json`, `content/ja-JP/manual/meta.json`). It has a `pages` array of entries, and every entry is an object with a `type`:

| type | fields | meaning |
| --- | --- | --- |
| `page` | `path`, optional `title` | A page. `path` is relative to the directory of this `meta.json`, without `.md`; it may contain subdirectories and `../`. `title` is the sidebar text and may differ from the page's own title; when omitted the page's front matter `title` is used. |
| `folder` | `path` | A directory with its own `meta.json` (`{ "title": "...", "defaultOpen": true, "minimumEdition": "enterprise", "pages": [...] }`). At the sidebar's top level it renders as an always-visible group heading, with any `index` page listed first beneath it. Nested folders are collapsible: if `pages` includes `path: "index"`, the folder title links to that page and the chevron toggles; otherwise the title only toggles. Optional `minimumEdition` (`community`, `professional` or `enterprise`) badges the folder heading and propagates to child pages that do not declare their own. |
| `group` | `title`, `pages`, optional `minimumEdition` | A non-collapsible heading with entries below it. A group cannot contain a group, but a folder can contain groups. Optional `minimumEdition` badges the group heading and propagates to child pages that do not declare their own. |
| `planned` | `title` | A "coming soon" entry that is not a link and has no file. |

```json
{
  "pages": [
    { "type": "page", "path": "index" },
    {
      "type": "group",
      "title": "Getting started",
      "pages": [
        { "type": "page", "path": "start/create-and-start" },
        { "type": "page", "path": "start/first-feature" },
        { "type": "planned", "title": "Backup and restore" }
      ]
    },
    { "type": "folder", "path": "setup" }
  ]
}
```

`content/studio/setup/meta.json`:

```json
{
  "title": "Install and configure",
  "defaultOpen": true,
  "pages": [
    {
      "type": "page",
      "path": "index"
    },
    {
      "type": "page",
      "path": "hardware"
    },
    {
      "type": "page",
      "path": "install"
    },
    {
      "type": "page",
      "path": "git"
    },
    {
      "type": "page",
      "path": "shared-runtimes"
    },
    {
      "type": "page",
      "path": "agents"
    },
    {
      "type": "page",
      "path": "new-project"
    },
    {
      "type": "page",
      "path": "ci"
    },
    {
      "type": "page",
      "path": "invite"
    }
  ]
}
```

There are two ways to use subdirectories:

1. A directory **without** `meta.json` is only a storage folder. Its pages are listed by path from the section menu, without adding a sidebar level. Studio uses this for task development, project management, Agent management, quality management, release management, administration and reference. Administrator setup lives in the `setup/` folder. Its hardware guide follows the installation overview and covers Studio servers, runners, and preview capacity. Member access includes joining, sign-in, local Coding Agent integration, Runner Agent conversations and personal runtimes. Studio retains its home and introduction pages, including the request walkthrough, Agent teamwork, and core concepts. Getting started provides the first-request tutorial; operational manuals remain in Studio. Detailed settings remain in `configure/`: Agents and runtimes under Agent management, checks under Quality management, Git under Administration. CI is an optional check source alongside Agent self-checks. Studio command references separate `reference/cli` from execution-machine operations in `reference/runner`; deployment settings and file storage have their own references. The installation overview starts with the one-command install, then includes prerequisites, the Agent setup prompt and links to each setup operation. Deploy Studio covers the one-command install, then the manual Docker Compose deployment.
2. A directory **with** a `meta.json`, referenced by a `folder` entry, creates a menu category. First-level categories render as non-collapsible groups in both desktop and mobile navigation; nested folders remain collapsible. Nested folders containing the current page are open, and `defaultOpen: true` opens a nested folder by default.

Use each article's front matter `title` as the default sidebar label, so navigation and the page heading stay consistent. Choose a title that reflects the article's actual scope. Add a `page.title` in `meta.json` only when a long article title needs a shorter label with the same meaning; do not use it to promise a different topic or narrower coverage.

Rules, all checked by the build (the error names the file and the entry):

- Every article is listed exactly once, directly or through a folder, in each language. The standalone language home (`index.md`) can be assigned through `extra` without appearing in the sidebar.
- A `path` must point to an existing file or directory, and a `folder` needs a `meta.json`.
- A path cannot leave the section (`dir`, plus the section's `extra` pages); there are no references between sections.
- Folders cannot form a cycle, and a directory can be the folder of only one entry.
- The `meta.json` files of the languages have the same structure (the same `type`, `path`, nesting and `defaultOpen`; only titles may differ), and all languages have the same pages.
- A page whose front matter sets `status` is a placeholder: it is shown lighter in the menu, skipped by previous / next, kept out of the sitemap, `llms.txt` and search, and marked `noindex`. An English placeholder with an empty body shows a hint that points to the other language's version (or says the page is not written yet).
- A page whose front matter sets `deprecated: true` must match across every language: use it when sunsetting a previously published page (never mark a retired public page as a draft). It is kept out of the sitemap, `llms.txt`, Pagefind search, AI chat citation allowlists, previous / next navigation and the `docs-ai-sync` snapshot, while still building its HTML without `noindex` so existing internal links stay valid and pending 301 redirects transfer SEO equity cleanly.

## Writing

- Japanese follows the terminology and tone in `homepage/content/i18n/*.ja.yaml`: foundation is 基盤, agent team is エージェントチーム, and a Studio issue is タスク. Product names, identifiers and English product UI labels stay unchanged; example screenshots and interface figures use English, while explanatory diagrams and captions are Japanese. Studio member guides cover Runner Agent conversations, local Coding Agents with the CLI, and personal runtimes. The removed computer-connection guide redirects to Runner Agent conversations.
- All wording follows the NocoBase Product Definition and Standard Wording (in the [nocobase/nocobase-v3-standard](https://github.com/nocobase/nocobase-v3-standard) repository).
- Pages are `.md` (not `.mdx`; some contain handwritten HTML) with YAML front matter: `title`, `description`, optionally `metaDescription`, `deprecated`, `minimumEdition`, and `status` for a placeholder. `description` supplies the page's meta description and its summary in `llms.txt` and the `.md` copy; `metaDescription`, when set, overrides it. Neither field is rendered in the visible article, in any language. Do not copy the summary into the body; write an introduction only when it helps the reader. The front matter must be valid YAML, so quote a value that contains a colon. The title becomes the `<h1>`; body headings start at `##`.
- Code fences accept an optional quoted title, such as `bash title="Server · installation directory"`. The title replaces the language label in the code toolbar; syntax highlighting and copied code are unchanged. Omit the title to keep the language label. Titles are plain text.
- Write internal links as relative `.md` paths (`[My tasks](../use/my-tasks.md#views)`); the build turns them into final addresses, and a link to a page that does not exist fails the build. Heading anchors are the default Astro (GitHub-style) slugs; the build checks every in-site link and anchor on the generated pages.
- `> [!NOTE]`, `> [!TIP]`, `> [!WARNING]` and `> [!PENDING]` blockquotes become callouts (`> [!NOTE] Own title` replaces the default title), and a paragraph starting with `**Done when**:` (`**完成的标志**：` in Chinese, `**完了の条件**：` in Japanese) is highlighted.
- `::figure name | caption` on a line of its own inlines `figures/name.html` (or `figures/<code>/name.html` when a localized fragment exists; `a+b` joins two figures, extra words after the names become classes).
- Code blocks are highlighted by Shiki with a theme driven by CSS variables (`src/styles/docs.css`). Use the real language name. `text`, `plaintext`, `txt` and unlabeled blocks use a monospace font and wrap; `prompt` uses a font suited to natural-language instructions; `tree` (or a plain block containing `├──` or `└──`) is a directory tree that keeps indentation, scrolls horizontally and colors directories, files, connectors and `#` comments. Every block has a copy button.
- Temporarily unpublished pages live in `notes/drafts/`, with the same relative paths as `content/` (English at the root, Chinese under `zh-CN/`). They are not built and appear in no menu, sitemap, `llms.txt` or search. Keep their source-relative links for restoration; to publish them again, move both languages back to `content/`, add them to both `meta.json` files, and restore incoming links.

## Search

`pnpm doc:build` indexes the generated pages with [Pagefind](https://pagefind.app/) (one index per `<html lang>`, only what is inside `data-pagefind-body`, placeholder pages excluded, the section as a filter). The header's search box and Cmd/Ctrl+K (or `/`) open the dialog in `src/scripts/search.js`; the index does not exist in the dev server. Chinese and Japanese pages are indexed character by character (`src/lib/cjk.mjs`): Pagefind segments these languages with a dictionary when indexing but with the browser's `Intl.Segmenter` when searching, and the two disagree, so a page containing 创建插件 would not be found by searching it. The build hands Pagefind a copy of each such page with its characters spaced apart (the files in `dist/` are unchanged), the dialog spaces the query the same way, searches it as an exact phrase first and then as all of its characters, puts pages whose title matches first, and removes the spaces again before showing titles and excerpts. Code block toolbars and the breadcrumb are left out of the index.

## How to add things

- **A page**: create the `.md` file at the same path in `content/`, `content/zh-CN/` and `content/ja-JP/` (an untranslated English page contains only front matter and `status: placeholder`), then add a `page` entry to each language’s `meta.json` (with a `title` for the sidebar when it should differ). Moving or renaming a page means updating the menus in every language and every link to it.
- **A collapsible level**: create a directory with a `meta.json` in every language and add a `folder` entry above it.
- **A language**: add an entry to `languages` in `docs.config.ts` (with its `ui` strings and `website` URL) and a directory `content/<dir>/` with the same structure; its name must not clash with a content directory (`manual`, `studio`, ...), the retired sections or the v2 redirect prefixes. If it has its own figures, put them in `figures/<code>/`. Add `@nocobase/site-shared`'s `inter.css` import in `src/layouts/Layout.astro` for languages that need Inter (Russian).
- **A section**: add it to `sections` with a `dir`, create `content/<dir>/meta.json` (and the same for every other language) and the section's pages. Sections are tabs in the header, so keep their number small. Check that `dir` is not one of the v2 prefixes or a retired section (`core`, `getting-started`, `start`, `guides`, `faq`): the CDN redirects those addresses before a request reaches the site.

## Manual

The Manual tab (`manual/`, served at `/manual/`, `/zh-CN/manual/`, `/ja-JP/manual/`, `/de-DE/manual/`, `/fr-FR/manual/`, `/id-ID/manual/` and `/vi-VN/manual/`) leads the header navigation. It uses `manual` to avoid v2 redirect prefixes (`guide`, `handbook`). Its sidebar opens at `manual/index` ("What is NocoBase 3") and groups the product manual into five sections: Quick Start, Using Agents, Application Foundation, Deployment & Operations, and Platform Capabilities. Application Foundation includes the Approvals folder (`manual/foundation/approvals/`), which starts at `overview.md` like the other manual folders and documents the Community plugin `@nocobase/app-plugin-approvals` and the commercial `@nocobase/app-plugin-approvals-pro` in nine pages (overview, quick start, approval configuration, node types, approval management, approval center, approval delegations with `minimumEdition: professional`, working with Agents, and FAQ). Pro-only sections carry an `edition-badge professional` span under their heading and Pro-only pages declare `minimumEdition: professional`. Approval definition structure, events, custom form pages (`minimumEdition: professional`), extension development, and CLI reference live in Develop under Developing apps as a five-page Approvals folder (`develop/app/approvals/`: `definition`, `hooks`, `form-pages`, `extensions`, and `cli`). All seven languages are written. The screenshots show the English interface in every language and load from `https://static-docs.nocobase.com/v3/manual/foundation/`. Those under `approvals/` are reproduced with the docs-examples-v3 `apps/approvals-expense-claim` Community application, and the Pro ones with the same package on a Pro application; see [approvals verification](notes/approvals-verification-20261220.md). `RENAMED_MANUAL_APPROVAL_PAGES`, `MOVED_APPROVAL_PAGES`, and `approvalRedirects` in `astro.config.ts` redirect pages renamed inside `manual/foundation/approvals/`, former `manual/collaboration/approval-flows/` addresses, and earlier `develop/app/server/approvals/` and `manual/foundation/approvals/reference/` paths. Environment setup and agent/model selection are merged into `manual/start/prepare-environment`, and common prompts moved to `manual/agent/prompts`; unwritten chapters use `status: placeholder` across all three languages.

### Retired addresses

`astro.config.ts` generates static HTML browser redirects for pages that were renamed or merged inside the active sections. The retired sections (`/core/`, `/getting-started/`, `/start/`, `/guides/` and `/faq/`) have no pages and no static redirects: the CDN EdgeScript rule returns a 301 for them in every language. The mapping and the publishing steps are in [the redirect notes](notes/core-to-develop-redirects.md).

## Studio content

Studio setup links to commercial license activation (`setup/license`) after deployment. Studio usage documentation follows member onboarding, task development, project management, Agent management, Insights, quality management, release management, administration, and reference. The Agent queue is part of My issues (`use/my-tasks#agent-queue`), project progress is part of Manage projects (`project/settings#project-overview`), and conversation history is covered in `join/runner-agent`. The former standalone pages redirect to those destinations. Core scenarios are covered in `quality/overview#scenarios`. Insights includes delivery efficiency (`insights/efficiency`) and retains the existing URL for usage (`project/usage`). In all three languages, task development covers PR review, opening the task’s PR preview, task acceptance, and inbox decisions before closing with project and task workflows, including requester acceptance. Project management has separate guides for repository checks and PR preview builds. Release management covers the lifecycle of preview applications under Hosted environments. Quality management covers test types, testing issues, reports and acceptance, core scenarios, follow-ups, metrics, and trigger/dimension settings. Japanese follows the English article structure and command/configuration examples. Configuration and CLI references use command and configuration examples; interface guides use full 1440 × 900 viewport screenshots at device scale factor 2 (2880 × 1800 WebP) from separate English and Chinese instances with Demo Mode disabled and ordinary account sign-in. Japanese reuses the English screenshots with Japanese captions; keep each Japanese page’s image URLs and order identical to its English counterpart. The 2026-11-11 refresh is checked against Studio EE `1.0.0-beta.77` at `71be9234`. Studio deployment examples keep application settings in `config.yml`; the configuration reference groups fields by feature and lists environment overrides separately. The public screenshot inventory is `notes/studio-screenshots-20261111.json`; local verification, fixture scope, and outstanding external-service checks are recorded in `notes/studio-docs-refresh-plan-20261111.md`.

### Quality documentation organization

The Studio Quality section has five pages in English, Simplified Chinese, and Japanese: Quality overview (`quality/overview`), Run tests (`quality/runs`), Test reports (`quality/reports`, including follow-ups and metric trends), Quality standards (`quality/standards`), and Configure quality tests (`quality/settings`, including core scenario maintenance). The overview opens with the testing workflow diagram and shows the dashboard under Getting started; the standards page lists one metric per row with its pass criterion, tool, and method. Public pages describe only decided behavior and standards: undecided thresholds, planned dimensions, and evaluated-but-unadopted tools stay out. The former metrics, follow-ups, and scenarios URLs redirect to standards, reports, and settings.

All nine existing screenshots per language are retained. The overview adds localized editable SVG diagrams under `https://static-docs.nocobase.com/v3/studio/quality/`. Source references and the screenshot inventory are recorded in [the internal reorganization record](notes/quality-reorganization-20261123.md).
