---
title: Appearance
metaDescription: "Customize your app's brand, default language and theme, sidebar style, and footer online under System settings › Appearance, understand personal preference precedence and read-only locks, and ask your agent for custom brand themes."
---

Open **System settings › Appearance** (`/settings/appearance`) to brand your application, set default look-and-feel options for all members, and adjust shell layout online. The **Live preview** on the right updates as you edit (with toggles for Light/Dark and Expanded/Collapsed sidebar), and clicking **Save** applies your changes right away with an automatic page reload after about two seconds—no code edits or server restarts needed. Opening this page requires **Appearance** page access; saving changes requires the **Change** action permission (**View** alone keeps the form read-only).

## Make the brand yours

![Upper half of System settings › Appearance showing Basics, Brand image fields, and the sticky Live preview on the right](/assets/manual/foundation/appearance-brand-preview.webp)

- **Application title**: shown in the browser tab, sign-in pages, and the sidebar header (also used as fallback text when no logo is set).
- **Logos (4 variants, fill only what you need)**: set full logos for the expanded sidebar (**Logo (light mode)** / **Logo (dark mode)**) and square marks for the collapsed sidebar and sign-in pages (**Logo mark (light mode)** / **Logo mark (dark mode)**, with a dark preview swatch on dark variants). You do not need all four—setting even one fills in the rest automatically (dark and mark fall back to the light logo; dark mark falls back to light mark, then dark logo). Once any custom logo is set, **the NocoBase promo panel on the sign-in page is automatically hidden**, and your logo mark also becomes the link preview image when pages are shared (resolved to a full URL once `app.publicOrigin` is configured).
- **Browser tab icon and brand watermark**: **Browser tab icon (Favicon)** replaces the browser tab icon. **Brand watermark** shows the built-in NocoBase geometry by default; upload your own image or click the clear button inside the field to hide it (click **Reset to default** anytime to restore the built-in watermark).
- **Uploading vs. paths**: click **Upload** (PNG, JPEG, WebP, SVG, or ICO, up to 2 MB), or enter a path under `public/` (for example, `public/logo.svg` becomes `/logo.svg`) or an `https://` URL. Uploaded files are stored on the default [File storage](file-storage.md) disk and served publicly so sign-in pages and browser tabs can load them without signing in. **Uploads do not go live until you click Save**, and previously uploaded files are never auto-deleted. If no default storage disk is configured, use a local path or HTTPS URL instead.

## Set default language, color scheme, and theme

![Lower half of System settings › Appearance showing Color scheme and theme cards, Sidebar style, entry options, and Sidebar footer](/assets/manual/foundation/appearance-theme-layout.webp)

- **Default language**: the interface language shown to new visitors and members who have not picked one yet, chosen from the languages bundled with your app.
- **Default color scheme**: **Follow the system**, **Light**, or **Dark**.
- **Default theme**: ships with **Compact** (default) and **Spacious** density presets. Any custom theme preset added later by your agent automatically appears here so you can make it the site-wide default.

> [!NOTE]
> **Why didn't my own screen change after updating defaults?**
> Settings here define site-wide defaults for new visitors and members who have never picked their own preferences. Personal preferences always take precedence and sync across devices with each signed-in account. If you previously chose a language, color scheme, or theme from the account menu or **Personal settings › Preferences** (`/me/preferences`), click **Go to Preferences** on the page to update your own view.

## Adjust sidebar, entries, and footer

- **Sidebar style**: **Against the edge** (default), **Floating** (detached card), or **Inset** (page raised in a rounded card). Mobile viewports always keep the drawer menu.
- **System settings entry**: place the entry at **Sidebar, bottom left** (default), **Header, beside the avatar**, or **Hidden**. Hiding the entry does not disable System settings—save the direct address shown under the control (such as `/settings`) before hiding it so administrators can still open it directly.
- **Personal settings open mode**: choose whether clicking **Personal settings** in the account menu opens a dedicated **Page** (`/me`, default) or a **Dialog** over the current screen—handy when users want to tweak preferences without losing their place in an approval or table.
- **Sidebar footer**: Community edition keeps the built-in NocoBase footer. **Professional and Enterprise** editions show **Title**, optional **Subtitle**, and an optional `http://` / `https://` **Link** so you can replace it with your own brand text (setting a subtitle or link also requires a title).

To reorder, group, or hide menu items, or promote frequent settings pages into the main menu, see [Pages & menus](pages-and-menus.md).

## Saving, resetting, and read-only fields

- **Instant apply, reset, and conflict handling**: the live preview reflects unsaved drafts immediately, and leaving with unsaved changes prompts for confirmation. Clicking **Save** reloads the page after about two seconds to apply changes; other members see them on their next reload. Any saved field displays **Reset to default** beside its label to revert to `config.yml` or the built-in default. If two administrators save at the same time, a conflict notice keeps your draft intact so you can save again without silently overwriting someone else's work.
- **Why a field is grayed out or read-only**:
  - **Missing change permission**: your role only has **View** access—grant **Change** in [Roles & permissions](roles-and-permissions.md).
  - **Runtime config store disabled**: a notice at the top indicates database config storage is turned off; update `config.yml` or environment variables and restart instead.
  - **Locked by environment variable or ops**: a lock badge with an env var name (such as `APP_DEFAULT_LOCALE`) or **Read-only** means the value is pinned at the deployment layer.
  - **Shorthand set in `config.yml`**: if `config.yml` uses a single-value shorthand such as `logo: /logo.svg` or `sidebarFooter: compact`, the page hides the individual subfields and tells you which line to remove in `config.yml` to unlock online editing.

## Ask your agent for custom brand colors and themes

The Appearance page covers everyday branding assets, defaults, and shell layout. When you want to **change your app's primary brand color, adjust typography or corner radius, or add a brand-new theme preset**, describe what you want to your local agent in plain language:

```prompt
Change the app's primary brand color to deep forest green across both light and dark modes, keeping strong, readable contrast on buttons and active menu items.
```

```prompt
Add a new theme preset called "Warm Brand" with rounder corners and both light and dark palettes, so I can select it right from Appearance and Personal preferences.
```

Once your agent registers a new theme preset, it automatically shows up under **Default theme** in **System settings › Appearance** and in every member's **Personal settings › Preferences**, ready to be set as the site-wide default.

## Related docs

- Compose menus, groups, and page permissions: [Pages & menus](pages-and-menus.md)
- Configure the default storage disk used for brand image uploads: [File storage](file-storage.md)
- Understand config precedence, ops locks, and `config.yml`: [Configuration](../operations/configuration.md)
- Developer reference for theme tokens and custom presets: [Themes and styles](../../core/developing-apps/themes-and-styles.md)
