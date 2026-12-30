---
title: Themes und Stile
metaDescription: "Beherrschen Sie das Frontend-Theming und Tailwind CSS v4 in NocoBase 3: Theme-Presets und Laufzeitvariablen, semantische Farben und Oberflächenebenen, Marken-Primärfarbe und eigene Presets, Laufzeitsteuerung per useAppTheme sowie Theme-Vertragstests."
---

Das Frontend-Styling von NocoBase 3 basiert auf Tailwind CSS v4 und semantischen CSS-Laufzeitvariablen. Farben, Abstände, Typografie, Zeilenhöhen, Radien und Schatten werden zentral in Theme-Stylesheets gepflegt, sodass Geschäftsseiten, shadcn-Primitives und NocoBase-UI-Library-Blöcke ohne Rebuild zwischen Hell-/Dunkelmodus und Presets wechseln.

> [!TIP]
> Wenn Sie lediglich Anwendungstitel, Logo, Favicon, Wasserzeichen, Standarddarstellung oder Seitenleisten-Stil anpassen möchten, ist kein Code erforderlich: Administratoren konfigurieren dies direkt im Backend (siehe [Benutzerhandbuch › Erscheinungsbild](../../../manual/foundation/appearance.md)) oder unter `client.*` in `config.yml` (siehe [Konfigurationsreferenz](../../reference/configuration.md)). Diese Seite konzentriert sich auf Komponenten-Styling, Theme-Anpassungen im Code und die Laufzeit-API.

## Theme-Architektur und Funktionsweise

`client/styles.css` bindet die Preset-Variablen in Tailwind CSS v4 ein:

- **Laufzeitumschaltung**: `AppThemeProvider` setzt das aktive Preset über `data-theme="<id>"` auf `<html>`, während `next-themes` die Klasse `.light` / `.dark` sowie `color-scheme` verwaltet. `@theme inline` bildet semantische Klassen direkt auf CSS-Laufzeitvariablen ab (z. B. `bg-card` auf `var(--card)` und `p-4` auf `calc(var(--spacing) * 4)`).
- **Laufzeit-Schattenadapter**: Tailwind kompiliert benannte Schatten standardmäßig zu statischen Werten. `client/styles.css` setzt `--shadow-2xs` bis `--shadow-2xl` in `@theme` auf `initial` zurück und definiert sie über `@utility shadow-*` (`@apply shadow-(--shadow-*)`) neu, sodass Schatten dynamisch bleiben und weiterhin mit `ring-*` kombinierbar sind.
- **Importreihenfolge der Presets**: `client/styles.css` muss `@import './theme/themes/default.css'` vor allen anderen Presets importieren. Nur `default.css` enthält die unqualifizierten `:root`- und `:root.dark`-Fallback-Regeln; alle übrigen Presets folgen danach.

Die Standardvorlage liefert zwei Presets aus, die sämtliche Farben, Schriftarten und Schatten teilen und sich nur in Dichte und Zeilenhöhe unterscheiden:

| Preset-ID | UI-Bezeichnung | Rolle | `--spacing` | Zeilenhöhe |
| --- | --- | --- | --- | --- |
| `compact` | Kompakt (Compact) | Erster Eintrag in `themePresets`; Standard und integrierter Fallback | `0.225rem` | Kompakter als Tailwind-Standard |
| `default` | Großzügig (Spacious) | Luftigere Alternative | `0.25rem` | Tailwind-Standardzeilenhöhen |

`default` behält aus Kompatibilitätsgründen zu Browser-Speichern und `config.yml` seine historische ID, heißt in der Oberfläche jedoch **Spacious / Großzügig** und nicht „Standard“ — benennen Sie es nicht wieder in „Standard“ um. Über `--spacing` und `--text-*--line-height` hinaus kompensiert `compact.css` zwei Komponenten mit festen Pixelmaßen: `[data-slot='switch']` berechnet Bahnbreite und -höhe für die Größen `default` und `sm` über `calc(var(--spacing) * ...)` neu, und `[data-slot='chart']:has(.recharts-pie)` stellt lokal `--spacing: 0.25rem` wieder her, damit Kreisdiagramme mit festem Radius nicht zu dünn wirken.

## Komponenten mit semantischen Variablen gestalten

### Semantische Farben und Oberflächenebenen

Verwenden Sie in Geschäftsseiten und Komponenten ausschließlich semantische Klassen statt fest kodierter Tailwind-Paletten (wie `bg-blue-600` oder `text-gray-500`) oder Hex-Farben:

| Zweck | Empfohlene semantische Klasse oder Variable | Vermeiden |
| --- | --- | --- |
| Seitenhintergrund | `bg-background` | `bg-white`, `bg-gray-50` |
| Karten und Panels | `bg-card text-card-foreground` | `bg-white` |
| Overlays (Dialoge, Drawer, Menüs) | `bg-popover text-popover-foreground` | Feste Hintergrundfarben |
| Gedämpfte Flächen und Sekundärtext | `bg-muted`, `text-muted-foreground` | `bg-gray-100`, `text-gray-500` |
| Fließtext und Primäraktionen | `text-foreground`, `bg-primary text-primary-foreground`, `text-primary` | `text-black`, `bg-blue-600` |
| Hover und hervorgehobene Einträge | `hover:bg-hover`, `bg-accent text-accent-foreground` | `hover:bg-gray-100` |
| Destruktive Aktionen und Fehler | `text-destructive`, `bg-destructive/10` (`/20` im Dunkelmodus) | `bg-red-500` |
| Rahmen, Eingabefelder und Fokus | `border` (`border-border`), `border-input`, `ring-ring` | `border-gray-200` |
| Diagrammreihen | `fill-chart-1` bis `fill-chart-5`, `var(--chart-1)` bis `var(--chart-5)` | Feste Hex-Farben |
| Seitenleiste | `bg-sidebar`, `text-sidebar-foreground`, `border-sidebar-border` | Überschreiben von `--card` in der Seitenleiste |

Beachten Sie vier wesentliche Farbkonventionen:

- **Oberflächen nach Ebene wählen**: `bg-background` (Seite) -> `bg-card` (Panels und Karten) -> `bg-popover` (Dialoge und Menüs). Bei der Seitenleisten-Variante `inset` bildet das Layout `--background` innerhalb der Inhaltskarte automatisch auf `var(--card)` ab, sodass semantische Klassen ohne manuelle `dark:`-Präfixe auf alle Modi und Varianten reagieren.
- **Kein `--destructive-foreground`-Token**: Destruktive Schaltflächen und Hinweise rendern `text-destructive` auf einem halbtransparenten `bg-destructive/10`-Hintergrund (`/20` im Dunkelmodus); `--destructive` selbst muss daher auf Seiten-, Karten- und Popover-Flächen gut lesbar sein.
- **Trennlinien und Eingaberahmen unterscheiden**: `--border` ist bewusst dezenter als `--input` für Karten, Tabellen und Trennlinien; behalten Sie `border-input` an Formularfeldern bei, damit Eingabebereiche klar erkennbar bleiben.
- **Status-Badges und Diagramme**: Stellen Sie Aufzählungsstatus über `<StatusBadge>` aus `#components/status-badge` dar (`tone`: `'neutral'`, `'info'`, `'warning'` oder `'success'`, gestützt auf `--status-success*` und `--status-warning*`) statt über ein vollflächiges Primär-`<Badge>`. Weisen Sie in Recharts-`ChartConfig` `'var(--chart-1)'` bis `'var(--chart-5)'` zu (`--chart-1` folgt automatisch `var(--primary)`).

### Abstände, Typografie, Radien, Schatten und globale Stile

- **Innerhalb der Theme-Skalen bleiben**: Nutzen Sie reguläre Tailwind-Klassen (`p-4`, `gap-3`, `h-8`, `text-sm`, `rounded-md`, `shadow-sm`), die automatisch `--spacing`, `--text-*`, `--radius` (`rounded-sm` bis `rounded-4xl` leiten sich per Faktor `0.6x` bis `2.6x` ab) und `--shadow-*` folgen. Die in `pnpm lint` integrierte UI-Prüfung beanstandet feste Farben und beliebige Pixelwerte (wie `text-[13px]` oder `p-[7px]`) auf Geschäftsseiten; ist ein fixer Wert wirklich nötig, setzen Sie `// ui-component-exception: <Begründung>` in die Zeile davor.
- **Schriften und Inhaltsbreite**: `body`, `h1`–`h6` sowie `code`/`pre` sind bereits an `--font-sans`, `--font-heading` und `--font-mono` gebunden. Die maximale Inhaltsbreite steuert `--app-content-max-width` (Standard `1440px`, unabhängig von `--spacing`); Seiten über die volle Breite deklarieren `layout: 'fullWidth'` in ihrer Route (siehe [Seiten und Menüs](pages-and-menus.md)).
- **Globale Vorgaben aus `client/styles.css` nutzen**: Das Stylesheet vereinheitlicht bereits Zeiger-Cursor auf klickbaren Elementen (außer deaktivierten), einen dezenten 2px-Fokusring (überschreiben Sie einzelne Steuerelemente nicht mit `focus-visible:ring-*`), Tabellenkopf- und Hover-Zeilen (`--hover`), kompakte Badge-Größen sowie Scrollbalken, die erst beim Scrollen erscheinen (`[data-scrolling]`). Für breite Tabellen oder Boards mit dauerhaft sichtbarem Scrollbalken fügen Sie `.scroll-shown` hinzu.

## Marken-Primärfarbe anpassen und eigene Presets anlegen

### Marken-Primärfarbe oder bestehende Presets ändern

Wenn Sie lediglich das Standardblau durch Ihre eigene Markenfarbe ersetzen möchten, benötigen Sie kein neues Preset:

1. **Beide Standard-Presets gemeinsam anpassen**: Ändern Sie `--primary` und `--primary-foreground` (bei Bedarf auch `--accent` und `--accent-foreground`) in den Hell- und Dunkelregeln von `client/theme/themes/compact.css` und `client/theme/themes/default.css`. `--ring`, `--chart-1`, `--sidebar-primary` und `--sidebar-primary-foreground` referenzieren `var(--primary)` und passen sich automatisch an.
2. **Paritätsvertrag der beiden Presets einhalten**: `tests/client/theme-tokens.test.ts` verlangt, dass `compact.css` und `default.css` im Hell- wie im Dunkelmodus abgesehen von Maß-Tokens (`--spacing`, `--radius`, `--text-*`) **identisch** bleiben. Änderungen an Farben, Schriften, Schatten oder `--app-content-max-width` müssen daher stets in beiden Dateien erfolgen; beim Ändern von Schriftstapeln behalten Sie `--font-heading` in jeder Preset-Regel bei und sorgen für passende Fallback-Schriften.
3. **Browser-Titelleiste auf Mobilgeräten und Ladescreen abgleichen**: Aktualisieren Sie nach einer Primärfarbänderung `THEME_COLORS` in `client/theme/theme-preferences.ts`, `<meta name="theme-color">` in `index.html` sowie die Startfarben von `.app-bootstrap-loading`.

### Ein benutzerdefiniertes Theme-Preset hinzufügen

Um ein weiteres auswählbares Preset (z. B. `brand`) hinzuzufügen, führen Sie fünf Schritte aus. Beachten Sie, dass `package.json#imports` **keinen Alias `#theme/*`** definiert; importieren Sie Dateien unter `client/theme/` über relative Pfade.

1. **Stylesheet mit allen vier exakten Selektoren anlegen**: Kopieren Sie `compact.css` oder `default.css` (passend zur gewünschten Dichte) nach `client/theme/themes/brand.css` (Dateiname muss exakt der Preset-ID aus Kleinbuchstaben, Ziffern und Bindestrichen entsprechen). Wenn Sie `default.css` kopiert haben, **entfernen Sie unbedingt die unqualifizierten Selektoren `:root` und `:root.dark`**. Definieren Sie im Hellmodus alle 32 Kernfarben, 4 Statusfarben sowie Typografie-, Abstands-, Radius-, Schatten- und Breiten-Tokens, und im Dunkelmodus alle 32 Kernfarben plus 4 Statusfarben. Behalten Sie die vier Selektoren exakt bei (einschließlich einfacher Anführungszeichen, da `theme-tokens.test.ts` wörtlich abgleicht):

```css
/* client/theme/themes/brand.css */
:root[data-theme='brand'],
.theme-preview[data-theme='brand'] {
  /* Vollständige Variablen aus compact.css oder default.css kopieren, dann Farben und Radius anpassen */
  --primary: oklch(0.45 0.12 150);
  --primary-foreground: oklch(0.985 0.005 150);
  /* ... übrige Kernfarben, Statusfarben, Schriften, Textgrößen, Abstände, Schatten und --app-content-max-width */
}

:root.dark[data-theme='brand'],
:root.dark .theme-preview[data-theme='brand'] {
  --primary: oklch(0.72 0.13 150);
  --primary-foreground: oklch(0.18 0.02 150);
  /* ... alle 32 Dunkelmodus-Kernfarben und 4 Statusfarben */
}
```

2. **In `client/styles.css` importieren**: Hängen Sie den Import nach `default.css` und `compact.css` an:

```css
@import './theme/themes/default.css';
@import './theme/themes/compact.css';
@import './theme/themes/brand.css';
```

3. **In `client/theme/theme-presets.ts` registrieren**: Fügen Sie den Eintrag hinzu und lassen Sie `compact` an erster Stelle (erster Eintrag ist der von Vorlagentests erwartete Fallback). Sowohl die UI-Umschalter als auch `server/config/client.ts` lesen dieses Array, sodass `ThemePresetId` und die Validierung von `client.app.defaultTheme` automatisch greifen:

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;

export type ThemePresetId = (typeof themePresets)[number]['id'];
```

4. **Bezeichnungen in `client/locales/*.ts` ergänzen**: Erweitern Sie `appearance.themes` in `en-US.ts`, `zh-CN.ts` und allen weiteren Sprachdateien. **Entpacken Sie immer zuerst die Systemgruppe**, um die übrigen Erscheinungsbild-Texte nicht zu überschreiben (siehe [Internationalisierung](i18n.md)):

```ts
// client/locales/en-US.ts
const enUS = {
  ...systemEnUS,
  ...fileUi,
  appearance: {
    ...systemEnUS.appearance,
    themes: {
      ...systemEnUS.appearance.themes,
      brand: 'Brand Green',
    },
  },
};
```

5. **Integrierte Umschalter nutzen und ggf. Browserfarbe abgleichen**: Nach der Registrierung erscheint das neue Preset automatisch im Theme-Untermenü des Kontomenüs sowie als Vorschaukarte unter **Persönliche Einstellungen › Präferenzen** (über `.theme-preview[data-theme='brand']`), ohne eigenen Umschalter. Wird das Preset zum neuen Standard mit anderer Hauptfarbe, passen Sie `THEME_COLORS` und `index.html` entsprechend an.

### Ein benutzerdefiniertes Preset entfernen

Entfernen Sie vier Stellen gemeinsam: den Eintrag in `client/theme/theme-presets.ts`, den `@import` in `client/styles.css`, die Datei `client/theme/themes/<id>.css` sowie die Einträge `appearance.themes.<id>` in den Sprachdateien. Falls `config.yml` oder die Erscheinungsbild-Einstellungen noch auf diese ID verweisen, passen Sie sie an; im Browser zwischengespeicherte alte IDs werden beim Start automatisch ignoriert und fallen ohne Datenmigration auf das Standard-Preset zurück. Entfernen oder sortieren Sie die integrierten Presets `compact` und `default` nicht um.

## Darstellung zur Laufzeit lesen und umschalten

### useAppTheme und Auflösungsreihenfolge nutzen

`AppThemeProvider` wird über `client/react-providers.ts` in der Ebene `'root'` (`name: 'theme'`) eingehängt. Komponenten lesen und ändern die Darstellung über `useAppTheme()`:

```tsx
import { Button } from '#components/ui/button';
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <Button
      variant="outline"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} ({mode})
    </Button>
  );
}
```

- **`useAppTheme()` statt `useTheme()` verwenden**: `client/theme/index.ts` re-exportiert auch `useTheme()` aus `next-themes`, doch `useTheme().setTheme()` ändert nur den lokalen Browserzustand und speichert nicht im angemeldeten Konto. Nutzen Sie für Änderungen stets `useAppTheme()` und greifen Sie nie direkt auf Storage-Schlüssel oder `<html>`-Attribute zu.
- **Kein `defaultTheme`-Prop direkt an `AppThemeProvider` übergeben**: `initializeTheme()` läuft vor dem React-Mount und kennt keine React-Props, was beim Mounten zu einem sichtbaren Flackern führt. Standardwerte gehören in `client.app.defaultColorScheme` / `client.app.defaultTheme` in `config.yml` oder in **Systemeinstellungen › Erscheinungsbild**.

Farbmodus und Preset werden jeweils unabhängig in dieser Reihenfolge aufgelöst:

| Priorität | Farbmodus (`mode`) | Theme-Preset (`preset`) |
| --- | --- | --- |
| 1. Einstellung des angemeldeten Kontos | Benutzereinstellung `theme.mode` | Benutzereinstellung `theme.preset` |
| 2. Browser-Cache (abgemeldet oder First Paint) | Gültiger Modus in `localStorage` | Registrierte Preset-ID in `localStorage` |
| 3. Anwendungsstandards | `client.app.defaultColorScheme` | `client.app.defaultTheme` |
| 4. Integrierter Fallback | `system` | Erster Eintrag in `themePresets` (`compact`) |

### Flackerfreier Start, Kontosynchronisation und Tab-Isolation

- **Flackerfreie Initialisierung**: `client/index.tsx` ruft noch vor dem React-Mount synchron `initializeTheme(resolveAppBase(), presetIds)` auf, liest pfadbezogene Speicherkeys (`nocobase:<scope>:theme:color-scheme` und `nocobase:<scope>:theme:preset`, sodass mehrere Apps auf derselben Origin getrennt bleiben), setzt sofort die `<html>`-Attribute sowie `<meta name="theme-color">` und bereinigt ungültige Werte.
- **Bidirektionale Kontosynchronisation**: Das in `AppLayout` eingebundene `ThemeAccountSync` synchronisiert `theme.mode` und `theme.preset` mit `@nocobase/app-plugin-users/client/preferences` (`useUserPreferenceStore`). Ein Konto ohne gespeicherte Präferenz erhält die Anwendungsstandards statt der Wahl eines zuvor im selben Browser angemeldeten Benutzers.
- **Tab-Isolation im angemeldeten Zustand und Rollback bei Fehler**: Solange jemand angemeldet ist, blockiert `AppThemeProvider` tabübergreifende `StorageEvent`-Listener, damit ein anderer Tab mit anderem Konto das Erscheinungsbild der aktiven Seite nicht über gemeinsames `localStorage` überschreibt (Gastsitzungen synchronisieren weiter). Schlägt das Speichern der Kontopräferenz fehl, zeigt `ThemeAccountSync` per `useToaster()` eine Fehlermeldung an und setzt Modus und Preset auf den vorherigen Stand zurück.

## Verifizierung und Fehlerbehebung

Führen Sie nach Änderungen an Theme-Tokens, Presets oder Stilregeln drei Prüfungen durch:

1. **Theme- und Lokalisierungs-Vertragstests ausführen**:

```bash
pnpm exec vitest run \
  tests/client/theme-tokens.test.ts \
  tests/client/theme-preferences.test.ts \
  tests/client/client-theme.test.tsx \
  tests/client/app-locale-coverage.test.ts
pnpm lint
pnpm typecheck
```

`theme-tokens.test.ts` prüft die Vollständigkeit aller 32 Kernfarben und Nicht-Farb-Tokens je Preset, die exakte Übereinstimmung aller vier Selektoren, die Parität zwischen `compact` und `default` außerhalb der Maß-Tokens und kompiliert `client/styles.css` real mit Tailwind, um sicherzustellen, dass alle Hilfsklassen auf Laufzeitvariablen `var(--...)` verweisen. `pnpm lint` erkennt feste Farben und beliebige Pixelmaße in Geschäftsseiten.

2. **Interaktive Prüfansicht im Browser öffnen**: Rufen Sie bei laufendem `pnpm dev` `<App-Basis-URL>/tests/fixtures/theme-tokens.html` auf (z. B. `http://127.0.0.1:13000/main/tests/fixtures/theme-tokens.html`). Die Seite zeigt Seitenleiste, Theme-Untermenü, Schaltflächen, Eingabefelder, Overlays, Karten, Diagrammpalette sowie alle Radien und Schatten gebündelt an.
3. **Kontrast und Dichte stichprobenartig prüfen**: Wechseln Sie in der laufenden App zwischen Hell- und Dunkelmodus sowie `compact`, `default` und eigenen Presets; achten Sie auf die Lesbarkeit von Text und `--primary-foreground`, mindestens `3:1` Kontrast der Diagrammreihen gegen `--card` sowie saubere Darstellung von Schaltern, Dialogen, Status-Badges und mobilen Ansichten.

## Verwandte Dokumente

- shadcn-Base-UI-Konventionen, globale React Provider und UI-Library-Integration: [Frontend-Komponenten](components.md)
- Zweikanalige Client-Konfiguration und `server/config/client.ts`-Überschreibungen: [Konfiguration](configuration.md)
- Pflege von `client/locales/` und Erweiterung von Systemtextgruppen: [Internationalisierung](i18n.md)
- Vollständige Übersicht aller `client.app.*`- und `client.layout.*`-Schlüssel: [Konfigurationsreferenz](../../reference/configuration.md)
- Online-Konfiguration von Branding, Logos, Wasserzeichen, Standarddarstellung und Seitenleisten-Stil: [Benutzerhandbuch › Erscheinungsbild](../../../manual/foundation/appearance.md)
