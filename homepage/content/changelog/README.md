# Changelog entries

Each entry of the changelog at `/changelog/` (`src/lib/changelog.mjs`) is a group of Markdown files with YAML front matter: `<id>.md` in English (required), plus `<id>.zh-CN.md` and `<id>.ja-JP.md` when there is a translation. A missing translation shows the English version; a translation without its English file fails the build, and so does any entry that is not valid. `<id>` is the entry's anchor on the page (`/changelog/#<id>`), so do not rename a published entry. This `README.md` is not an entry.

NocoBase releases, NocoBase Studio releases and announcements share one timeline. On each page, entries of the same date form one group: the date shows once on the left of the group, and each card keeps its own dot and anchor.

## Release entries

The release pipeline of the nocobase repository writes one entry per v3 release, with `<id>` = `<channel>-<version>` (such as `beta-2026-11-12.1.md`). Do not write these by hand.

```markdown
---
type: release
tag: nocobase-v3-beta/2026-11-12.1
channel: beta
version: 2026-11-12.1
title: NocoBase · 2026-11-12.1
date: 2026-11-12
publishedAt: 2026-11-12T08:31:00Z
url: https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-12.1
---

### 🎉 New Features

- **[Server]** …
```

- The front matter comes from the English file (translations carry the same values). `channel` is `beta` or `stable`, and only `beta` shows a badge on the page; `date` is `YYYY-MM-DD`.
- The body is the release's section of `CHANGELOG.md` (`CHANGELOG.zh-CN.md`, `CHANGELOG.ja-JP.md` for the translations) and must not be empty in English. Raw HTML in it is shown as text, and pull request links (`([#1](…/pull/1))`) and a PR author credit at the end of a line (`by @user`) are not shown; the pipeline writes neither.
- `product` is optional and defaults to `nocobase`; the only other value is `studio` (see below).
- Order on the page: `date` (newest first); announcements of a day come first; then `publishedAt` (newest first); then, between NocoBase releases only, the `<n>` of `version`; then `<id>`.

## Pro release entries

The Pro release pipeline (`v3-pro-website-changelog.yml` in the nocobase repository) writes the changes of the commercial plugins into files of its own, named after Pro's own batch: `pro-<channel>-<version>.md` (such as `pro-beta-2026-11-24.1.md`), plus `.zh-CN.md` and `.ja-JP.md`. Do not write these by hand.

```markdown
---
type: "release"
source: "pro"
channel: "beta"
version: "2026-11-24.1"
batch: "2026-11-24.2"
title: "NocoBase · 2026-11-24.2"
date: "2026-11-24"
publishedAt: "2026-11-24T14:43:00Z"
url: "https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-24.2"
---

### 🎉 New Features

- **[Approvals Pro]** {{edition:professional}} …
- **[Audit logs]**
  - {{edition:enterprise}} …
  - {{edition:enterprise}} …
```

- `batch` is the batch the changes are shown under. For a release published together with NocoBase it is that NocoBase release's batch, which may differ from Pro's own `version`, and `url` is its public GitHub Release. For a release of Pro alone it is Pro's own batch, and there is no `url`.
- The build merges the entry into the NocoBase entry `<channel>-<batch>` (`src/lib/changelog-pro.mjs`); the files are never merged or edited. Several Pro entries may share a batch. Within each section NocoBase's items come first and Pro's follow, and modules of the same name become one group. A side without a translation contributes its English text.
- Without a NocoBase entry for the batch, the Pro entries form a card of their own with the same anchor, `#<channel>-<batch>`. Without a `url` its title is plain text and it has no "View release on GitHub" link. Once NocoBase publishes that batch, the two merge.
- Each item's text starts with the edition it needs, `{{edition:professional}}` (Professional+) or `{{edition:enterprise}}`; an item without a marker counts as Professional+. The page shows the badge before the module name when the module has a single item, otherwise before each Pro item in the module's list.
- The text is public. The pipeline leaves an entry that already exists alone, so correct its wording here, in all three languages; delete the entry's files before having the pipeline write it again.
- The body may contain only `### ` section headings (New Features, Improvements, Bug Fixes), `- **[Module]** …` and nested `  - …` lines. Any other line fails the build, and so does one in a NocoBase entry that Pro changes are merged into.

## Studio release entries

`v3-studio-release.yml` in the nocobase repository writes one entry per NocoBase Studio release, with `<id>` = `studio-<version>` (such as `studio-1.0.0-beta.90.md`, plus `studio-1.0.0-beta.90.zh-CN.md` and `studio-1.0.0-beta.90.ja-JP.md` when translated). Do not write these by hand.

```markdown
---
type: "release"
product: "studio"
tag: "v1.0.0-beta.90"
channel: "beta"
version: "1.0.0-beta.90"
title: "NocoBase Studio · v1.0.0-beta.90"
date: "2026-11-23"
publishedAt: "2026-11-23T09:12:00Z"
---

### 🎉 New Features

- **[Quality]** {{edition:enterprise}} …
- **[Quality]** {{edition:professional}}
  - …
```

- The rules of NocoBase release entries apply, except that there is no `url`: the Studio repository is private, so the card has no "View release on GitHub" link, and relative links in the body are shown as plain text.
- `{{edition:professional}}` and `{{edition:enterprise}}` in the body show as the docs site's edition badges (Professional+ / Enterprise, in the page's language). Only these two exact markers are replaced, and not inside code; any other `{{…}}` is shown as written. NocoBase release entries may use them too.

## Announcement entries

For a major release, add an entry by hand, such as `v3-0.md` (plus `v3-0.zh-CN.md` and `v3-0.ja-JP.md`). It shows as a highlighted card whose whole area links to `href`, ahead of the releases of the same day. The body is not used.

```markdown
---
type: announcement
date: 2026-12-01
title: NocoBase 3.0
summary: One or two sentences.
href: blog/nocobase-3-0.html
---
```

Each language file has its own `title` and `summary`; `type`, `date` and `href` come from the English file. `href` is a site source file name (`blog/<slug>.html`, rewritten to each language's address; the post must exist or the build fails) or an `https://` address.
