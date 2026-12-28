---
title: Themes und Stile
metaDescription: "Gestalten Sie NocoBase-3-Oberflächen mit semantischen Theme-Tokens und Tailwind CSS v4, verstehen Sie die Unterschiede zwischen den Presets compact und default sowie Dichtekompensationen, registrieren Sie eigene Presets, synchronisieren Sie Kontoeinstellungen mit useAppTheme und konfigurieren Sie Branding und Layout-Erscheinungsbild."
---

Das Styling in NocoBase 3 basiert auf Tailwind CSS v4 und semantischen Laufzeit-CSS-Variablen. Farben, Abstände, Typografie, Radien und Schatten liegen zentral in Theme-Stylesheets, sodass Geschäftsseiten, shadcn-Primitives und Bausteine der NocoBase UI Library automatisch auf verschiedene Presets und Farbmodi reagieren.

## Farbmodi und Architektur der Theme-Presets

### Bestand semantischer Tokens und Tailwind-v4-Schattenabbildung

`client/styles.css` importiert Presets in strenger Reihenfolge – `@import './theme/themes/default.css'` **muss als Grundlage zuerst stehen**, gefolgt von `compact.css` und eigenen Presets. Zudem setzt die Datei innerhalb von `@theme` `--shadow-*: initial` zurück und bildet `@utility shadow-*` auf `shadow-(--shadow-*)` ab, damit Schatten Laufzeit-CSS-Variablen bleiben.

Vollständiger Token-Bestand je Preset:

| Bereich | Anzahl | Tokens |
| --- | --- | --- |
| Light-Block (insgesamt 79) | 32 Kernfarben + 4 Statusfarben + 3 Auth-Markenfarben + 40 Skalen-/Typografie-/Schatten-Tokens | 32 Kernfarben (einschließlich `--hover`, bereitgestellt als `bg-hover`), 4 Statusfarben (`--status-success`, `--status-success-background`, `--status-warning`, `--status-warning-background`), 3 Auth-Markenfarben (`--auth-brand-background`, `--auth-brand-highlight`, `--auth-brand-muted`), 4 Schriftarten-Stacks, `--spacing`, 26 `--text-*`-Größen-/Zeilenhöhen-Tokens, 7 `--shadow-*`-Tokens, `--app-content-max-width: 1440px`, `--radius: 0.5rem` |
| Dark-Block (insgesamt 36) | 32 Kernfarben + 4 Statusfarben | Dunkelmodus-Overrides für alle 32 Kernfarben (einschließlich `--hover`) sowie alle 4 Statusfarben |
| Globales Layout (`styles.css`) | Shell-Hilfsvariablen | `--app-header-height: calc(var(--spacing) * 16)` und Skalierungsvariablen für `.theme-preview` (`--preview-pad`, `--preview-gap`, `--preview-row`) |

### Unterschiede zwischen den Presets compact und default

Die Standardvorlage liefert `compact` (standardmäßiges kompaktes Layout) und `default` (großzügigeres Layout) mit:

- **Basisdichte**: `default.css` setzt `--spacing: 0.25rem`; `compact.css` setzt `--spacing: 0.225rem`.
- **Dichtekompensationen für Komponenten**: `compact.css` stellt `--spacing: 0.25rem` explizit für `[data-slot='switch']` und `[data-slot='chart']:has(.recharts-pie)` wieder her, damit Schalter und Kreisdiagramme saubere Proportionen behalten.
- **Testvertrag**: `tests/client/theme-tokens.test.ts` erlaubt Abweichungen bei `--spacing`, `--radius` und `--text-*` zwischen Presets (mit der Zusicherung `compact --spacing < default --spacing`), erzwingt jedoch identische Farb- und Schriftart-Tokens abseits der Dimensionen.

## Theme-fähige Komponenten schreiben

### Farben, Hover-Zustände, Status-Badges und interaktives Feedback

Verwenden Sie ausschließlich semantische Klassen – kodieren Sie niemals Tailwind-Palettenfarbtöne (`bg-blue-600`) oder Hex-Farben fest (wird automatisch durch `pnpm lint` gemeldet):

- **Flächen und Text**: `bg-background`, `bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border-border`.
- **Hover-Zustände**: Verwenden Sie `hover:bg-hover` (abgebildet auf `--hover`) für Tabellenzeilen, Menüeinträge und interaktive Karten.
- **Enum-Status**: Rendern Sie Statuswerte mit `<StatusBadge tone="neutral | info | warning | success" />` (`#components/status-badge`) statt mit einem vollfarbigen primären `<Badge>`.

### Abstände, Radien, Typografie und Scrollbalken

- Nutzen Sie reguläre Tailwind-Skalenklassen (`p-4`, `gap-3`, `rounded-md`, `text-sm`) statt beliebiger Pixelwerte (`p-[13px]`), damit Abstände und Typografie auf Presets reagieren.
- `client/styles.css` verwendet standardmäßig automatisch ausblendende Scrollbalken (`[data-scrolling]`); fügen Sie breiten Tabellen oder Code-Containern die Hilfsklasse `.scroll-shown` hinzu, wenn Scrollbalken sichtbar bleiben sollen.

## Theme-Presets anpassen und registrieren

### Bestehende Presets ändern und theme-tokens-Tests

Führen Sie nach Änderungen an `client/theme/themes/default.css` oder `compact.css` `pnpm test` aus, um `tests/client/theme-tokens.test.ts` zu verifizieren:

- Bestätigt, dass jedes registrierte Preset alle 32 Kernfarben, alle gemeinsamen Tokens und passende `.theme-preview`-Selektoren definiert.
- Bestätigt, dass Tailwind Farb-, Schrift-, Größen-, Abstands-, Schatten- und Radienklassen zu `var(--...)` kompiliert.

### Ein eigenes Preset und mobile theme-color registrieren

Fügen Sie ein neues Preset (zum Beispiel `brand`) in fünf Schritten hinzu (beachten Sie, dass es in `package.json#imports` **keinen Import-Alias `#theme/*`** gibt – verwenden Sie relative Pfade zu `client/theme/`):

1. Erstellen Sie `client/theme/themes/brand.css` mit `[data-theme='brand']`, `.dark[data-theme='brand']` und `.theme-preview[data-theme='brand']`.
2. Importieren Sie `@import './theme/themes/brand.css'` in `client/styles.css` nach `default.css`.
3. Tragen Sie das Preset in `client/theme/theme-presets.ts` ein (wird sowohl von den Client-Einstellungen als auch serverseitig von `server/config/client.ts` gelesen):

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;
```

4. Ergänzen Sie die Übersetzung `appearance.themes.brand` in `client/locales/en-US.ts`, `client/locales/zh-CN.ts` und `client/locales/ja-JP.ts`.
5. **Färbung der mobilen Browser-Symbolleiste**: `applyThemeColor()` in `client/theme/theme-preferences.ts` setzt `<meta name="theme-color">` derzeit auf `#002ad1` (hell) / `#070707` (dunkel); passen Sie `THEME_COLORS` dort an, wenn sich Ihre Markenfarbe ändert.

## Themes zur Laufzeit lesen und umschalten

### useAppTheme und Synchronisierung der Kontoeinstellungen verwenden

`AppThemeProvider` wird über `client/react-providers.ts` in der `'root'`-Schicht (`name: 'theme'`) eingebunden. Lesen und aktualisieren Sie Modus oder Preset über `useAppTheme()`:

```tsx
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <button
      type="button"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} / {mode}
    </button>
  );
}
```

- **Initialisierung vor dem ersten Render**: `client/index.tsx` führt `initializeTheme(base, presets)` synchron vor dem Mounten von React aus und liest `nocobase:<encodedBase>:theme:color-scheme` sowie `nocobase:<encodedBase>:theme:preset` aus `localStorage` oder den Laufzeit-Standards.
- **Synchronisierung nach Anmeldung**: `ThemeAccountSync` (eingebunden in `AppLayout`) synchronisiert `theme.mode` und `theme.preset` mit `@nocobase/app-plugin-users/client/preferences` (`useUserPreferenceStore`).

### Tab-übergreifende Isolation und Rollback bei Speicherfehlern

- **Tab-übergreifende Isolation für angemeldete Benutzer**: Solange eine Anmeldung besteht, unterdrückt `AppThemeProvider` die `localStorage`-Synchronisierung über `StorageEvent`, damit ein anderer Browser-Tab mit einem anderen Konto nicht das Erscheinungsbild des aktiven Tabs überschreibt; anonyme Tabs synchronisieren weiterhin.
- **Rollback bei Fehlern**: Schlägt das Speichern einer Konto-Theme-Einstellung fehl, meldet `ThemeAccountSync` einen Fehler-Toast über `useToaster()` und setzt die Oberfläche auf den vorherigen Modus und das vorherige Preset zurück.

## Branding- und Layout-Konfiguration

### Titel, mehrstufige Logo-Fallback-Kette und Wasserzeichen

Konfigurieren Sie das Branding unter `client.app` in `config/config.yaml`:

```yaml
client:
  app:
    title: Acme Commerce
    defaultColorScheme: system # light | dark | system
    defaultTheme: compact
    logo:
      light: /assets/logo-light.svg
      dark: /assets/logo-dark.svg
      mark: /assets/mark.svg
      markDark: /assets/mark-dark.svg
    favicon: /assets/favicon.png
    watermark: "" # '' blendet das Wasserzeichen aus; weglassen für die Standardgeometrie; unterstützt Pfad, https-URL, data:image/ oder Legacy-Boolean
```

Genaue Auflösungsregeln:

- **Logo-Fallback-Kette**: `base = light ?? mark ?? dark ?? markDark`; `light = base`, `dark = dark ?? base`, `mark = mark ?? base`, und **`markDark` wird über `markDark -> mark -> dark -> light` aufgelöst**. Sobald ein eigenes Logo gesetzt ist, wird `customLogo: true` aktiv und das NocoBase-Marketingpanel auf Authentifizierungsseiten ausgeblendet.
- **Serverseitige HTML-Injektion & `og:image`**: `runtime-html.ts` schreibt `<title>` um, ersetzt `<link rel="icon">` (unter Beibehaltung von `apple-touch-icon` und `mask-icon`) und befüllt `og:image` / `twitter:image` über **`mark -> light -> dark -> markDark`**. Inline-`data:image/` funktioniert für `favicon` und Client-Logos, **jedoch niemals für `og:image` / `twitter:image`**; Wurzel-relative Pfade werden nur dann zu absoluten URLs, wenn `app.publicOrigin` konfiguriert ist.

### Seitenleisten-Varianten, Fußzeilenoptionen und Grenzen öffentlicher Konfiguration

- **Seitenleisten-Varianten**: `client.layout.sidebarVariant` akzeptiert `'sidebar'`, `'floating'` oder `'inset'` (was die Oberflächenvariablen des Inhaltsbereichs neu zuordnet).
- **Fußzeile der Seitenleiste & Editionsgrenze**: `client.layout.sidebarFooter` akzeptiert `'default'`, `'compact'`, `false` oder `{ title, subtitle?, href? }`. Die **Objektform ist nur in der Pro- und Enterprise-Edition aktiviert**; die Community-Edition fällt stillschweigend auf `'default'` zurück.
- **Konfigurations-Namespace**: `client.app.*` und `client.layout.*` sind Schlüssel des Client-Abschnitts und werden über `app.config.get(...)` gelesen – getrennt von den serverseitig veröffentlichten Werten unter `app.config.public.get(...)` (siehe [Services und Container](services-and-container.md)).

## Theme-Verhalten verifizieren

Führen Sie nach Änderungen an Themes oder Branding drei Prüfungen durch:

1. Führen Sie `pnpm test` aus, um `tests/client/theme-tokens.test.ts` zu verifizieren.
2. Führen Sie `pnpm lint` aus, um sicherzustellen, dass Geschäftsseiten keine fest kodierten Farben oder willkürlichen Abstandswerte enthalten.
3. Prüfen Sie den Hell- und Dunkelmodus über `compact`, `default` und eigene Presets hinweg an Tabellen, Schaltern, Dialogen, Status-Badges und Anmelde-Branding-Panels.

## Weiterführende Dokumentation

- Komponentenkonventionen, geschützte Basis-Komponenten und UI Library: [Frontend-Komponenten](components.md)
- Laufzeitkonfiguration `client.app.*` für Branding und Standard-Theme lesen: [Konfiguration](configuration.md)
- Seitenleisten-Varianten, Seitenlayouts und Navigationsstruktur konfigurieren: [Seiten und Menüs](pages-and-menus.md)
- Admin-Handbuch für Logos, Wasserzeichen, Standard-Themes und Seitenleisten: [Handbuch › Erscheinungsbild](../../../manual/foundation/appearance.md)
