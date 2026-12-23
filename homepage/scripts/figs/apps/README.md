# Drawn screens of the NocoBase apps

The solution pages show the apps as HTML drawn for the size a figure has on the page. `index.mjs` places them: write `{{VIEW:<id>:<shape>}}` in a page source.

| Shape | Laid out at | Use |
| --- | --- | --- |
| `window` | 1280×800 | A whole window, for the figure at the top of a page |
| `panel` | 780×520 | One part of a window, for a section |
| `bit` | 380×230 | One detail of a screen, without a frame, for a third of the page |
| `slip` | 640×368 | One card, to be laid over another |

- `ui.mjs`: the small parts the screens share (buttons, tags, lists, timeline entries).
- `crm.mjs`, `itam.mjs`, `support.mjs`, `reach.mjs`: the NocoCRM, NocoITAM, NocoSupport and NocoReach screens. The NocoReach page exists in Chinese and English only, so its screens (`bilingual` in `index.mjs`) have no text in `text/`. Another app gets a file of its own, added to `views` in `index.mjs`.
- `text/<lang>.json`: the text in the other ten languages.
- `src/styles/app-views.css`: their styles; the class names start with `av-`.

A figure behaves like a picture. The screen is laid out once at the size above and scaled to the figure's width, so a phone shows the same screen, only smaller. Do not add breakpoints.

To draw or change a screen, open the running app with plenty of data and take screenshots to check against. Keep the app's names, colors and structure, but choose and size the content for the figure: a panel shows one thing, with every line readable. Text is written as `'中文~English'`. The other languages are in `text/<lang>.json`, keyed by the English text; a missing entry fails the build, so add or change it in all ten files. Keep translations about as long as the English, and look at the figure in German and Russian: the screen does not grow with its text. Use made-up companies and people, and only features the app has.
