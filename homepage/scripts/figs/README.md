# Product screens

The home, Studio and feature pages show the running product with sample data, as static HTML. `shots.mjs` places the screens:

- in page sources, `{{SHOT:<id>:<shape>}}`;
- on feature pages, a view key from `features/captions.mjs` (see `features/README.md`).

| Shape | Size | Use |
| --- | --- | --- |
| `window` | 1280×800 | A whole window, for the figure at the top of a page |
| `panel` | 900×600 | One part of a window, for a section |
| `device` | 390 wide | A phone screen, only when the subject is a mobile app |

Keep to these shapes: they are what makes figures line up from page to page. Phones show the same screen, scaled down. In a very small space, such as the feature cards on the home page, draw the figure instead (`feature-ui.mjs`).

Each screen is a page of its own in `public/ui/`, named `<id>.<zh|en>.<hash>.html`: the markup and styles the product rendered, with none of its scripts and no requests. Pages of one app share a style sheet holding only the rules in use. The figure shows the page in an inert, lazily loaded frame, laid out at `view` and scaled so that `clip` fills the figure; `shots.json` holds both. Chinese pages use the Chinese screen, all other languages the English one.

The pages carry `noindex`, and the build's page checks skip `/ui/`. They are generated from captures of the running product with a separate internal tool. Do not edit the pages by hand: a file name contains the hash of its content, because files are cached for good. When a screen changes in the product, capture it again in both languages with the sample company (远山科技 in Chinese, Summit Labs in English), without warnings, loading states or personal data, then run `pnpm homepage:test`, which reports missing and unused files.

The solution pages draw their screens instead (`{{VIEW:<id>:<shape>}}`); see `apps/README.md`. `home-sol-crm.html`, `home-sol-itam.html` and `home-sol-support.html` hold the NocoCRM, NocoITAM and NocoSupport figures in the apps overview, used by `home-sol.mjs`.
