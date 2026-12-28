---
title: Appearance
metaDescription: White-label your NocoBase app with your own brand name, logos, default language, themes, and sidebar layout online, or ask your coding agent for custom brand colors, layouts, and themes.
---

**Appearance** lets you white-label your app with your own brand assets (app name, logos, favicon, watermark, and sign-in branding), set site-wide default language and light/dark themes, and configure sidebar styles and entry placement. Day-to-day branding updates apply live from System settings without restarts; deeper brand colors, layouts, or custom theme presets can be tailored directly by your coding agent.

- **Admin entry**: **System settings › Appearance** (`/main/settings/appearance`)

## Brand assets and site-wide defaults

![System settings › Appearance: 1 app name and default language, 2 logos, favicon and watermark, 3 live preview](https://static-docs.nocobase.com/v3/manual/foundation/appearance-settings-v2.webp)

1. **App name & default language**: App name appears in browser tabs, the sign-in screen, and the sidebar header; default language sets the initial language for new visitors and members who have not set a personal preference.
2. **Logos, favicon & watermark**: Upload light/dark expanded and collapsed logos as needed (omitted variants fall back automatically); **configuring a custom logo automatically hides the NocoBase promo panel on the sign-in page**. Replace the favicon and watermark too (up to 2 MB on the default [File storage](file-storage.md) disk, or `public/` paths / HTTPS URLs).
3. **Live preview**: Previews light/dark modes and expanded/collapsed sidebar live before saving with no code edits or restarts. Below, set the default color scheme (Light / Dark / System) and theme preset (built-in **Compact** / **Spacious** plus any custom themes added by your coding agent).

> [!NOTE] Personal preferences take precedence
> Changing site-wide defaults never overrides language, color scheme, or theme choices saved by members under **Personal settings › Preferences**.

## Sidebar style, entry placement, and footer

- **Sidebar style**: Choose **Inset**, **Floating**, or **Flush** on desktop (mobile always uses a drawer).
- **Entry placement**: Place System settings in the bottom-left sidebar, top-right bar, or hide it (note `/main/settings` before hiding); open Personal settings as a full page or an overlay dialog.
- **Sidebar footer**: Community displays the default NocoBase footer; **Professional and Enterprise** can set custom title, subtitle, and link text.

Every online override supports one-click **Reset to default** back to `config.yml` or built-in defaults, and concurrent edits prompt before overwriting. Read-only fields indicate view-only permissions, disabled database config store, environment-variable / `config.locked` locks, or shorthand syntax in `config.yml` (such as a single-line `logo: /logo.svg`).

## Ask your Coding Agent to customize colors, layouts, or themes

When you want to **change the brand primary color, adjust typography or border radius, reshape the default layout, or add a custom theme preset**, tell your coding agent directly:

```prompt
Change the primary brand color to deep forest green across both light and dark modes, ensuring crisp contrast on buttons and active navigation items.
```

```prompt
Add a custom theme preset called "Warm Slate" with larger border radii and light/dark palettes so I can select it under Appearance and Personal preferences.
```

## Related documentation

- Organize menus and customize layout: [Pages and menus](pages-and-menus.md)
- Default disk for uploaded brand assets: [File storage](file-storage.md)
- Config precedence and locks: [Configuration](../operations/configuration.md)
- Developer reference: [Develop › Themes and styles](../../develop/app/client/themes-and-styles.md)
