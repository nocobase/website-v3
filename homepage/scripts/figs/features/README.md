# Feature illustrations

The 20 feature pages are built from the per-topic files in `src/lib/feature-content/` (aggregated by `src/lib/feature-details.mjs`) and rendered by `product.mjs`: one hero view, the capability grid, one story row per section and the coding-agent panel.

A view is named by a key of lowercase letters, unique across topics, and is one of two kinds:

- **Product screens** (`captions.mjs`) show the running product. See `../README.md` for how they are stored and replaced.
- **Drawn views** (`drawn.mjs`) are HTML, for what has no screen: code, terminals and architecture. `drawn(id, lang)` returns the localized markup and `src/styles/feature-views.css` holds the styles. Keep names, commands and configuration identical to the product and its documentation. Sizes are relative to the figure's width, so on phones it scales down like a screenshot.

Every key declared must appear in exactly one topic, as `hero` or in a section's `views`. A hero uses the window shape (16:10), a section the panel shape (3:2), whichever kind it is, so figures line up from page to page.
