# Feature page content

One file per feature page (`<id>.mjs`, ids from `../features.mjs`). Every text is a `[zh, en]` pair; HTML entities such as `&amp;` are allowed. `feature-pages.mjs` and `scripts/figs/features/product.mjs` turn a file into the page:

1. Hero: the topic title from `features.mjs`, `lead`, two buttons and the `hero` gallery.
2. `specs`: the full scope of the feature as a compact grid, one item per capability: `[lucideIcon, [zh, en] name, [zh, en] one clause]`. 6–9 items.
3. `sections`: story rows. `{ heading, body, views }`: a heading and one paragraph, no lists. `views` are product view keys from `scripts/figs/features/views/<id>.mjs`; several keys become a gallery with switch buttons, `[]` puts the section in a text-only block after the rows.
4. `agent`: the coding-agent panel. `{ heading, body, prompt, lines }`. `prompt` is what a person types; `lines` is the session that follows, each `['skill' | 'run' | 'edit' | 'ok', text]` where text is a string (same in both languages) or a `[zh, en]` pair.
5. `manual`: `[path, zh title, en title]` under `https://docs.nocobase.com/(zh-CN/)manual/`; only pages that exist.
6. `related`: three other feature ids.

Product view keys are lowercase letters only (`[a-z]+`), unique across all features, and every key needs a caption in its module's `screens`.
