---
title: Thèmes et styles
metaDescription: "Stylisez les interfaces NocoBase 3 avec des tokens de thème sémantiques et Tailwind CSS v4, comprenez les préréglages compact et default ainsi que les compensations de densité, enregistrez des préréglages personnalisés, synchronisez les préférences de compte avec useAppTheme et configurez l'image de marque ainsi que l'apparence de la mise en page."
---

Le style dans NocoBase 3 repose sur Tailwind CSS v4 et sur des variables CSS sémantiques résolues à l'exécution. Les couleurs, espacements, typographies, rayons de bordure et ombres sont définis dans des feuilles de style de thème afin que les pages métier, les primitives shadcn et les blocs de NocoBase UI Library s'adaptent automatiquement à tous les préréglages et modes de couleur.

## Modes de couleur et architecture des préréglages de thème

### Inventaire des tokens sémantiques et mappage des ombres Tailwind v4

`client/styles.css` importe les préréglages dans un ordre strict : `@import './theme/themes/default.css'` **doit figurer en premier** comme socle de référence, suivi de `compact.css` et des préréglages personnalisés. Il réinitialise également `--shadow-*: initial` dans `@theme` et associe `@utility shadow-*` à `shadow-(--shadow-*)` afin que les ombres restent des variables CSS dynamiques.

Inventaire complet des tokens par préréglage :

| Portée | Nombre | Tokens |
| --- | --- | --- |
| Bloc clair (79 au total) | 32 couleurs de base + 4 statuts + 3 marque d'authentification + 40 échelle/typographie/ombres | 32 couleurs de base (dont `--hover` exposé en `bg-hover`), 4 couleurs de statut (`--status-success`, `--status-success-background`, `--status-warning`, `--status-warning-background`), 3 couleurs de marque d'authentification (`--auth-brand-background`, `--auth-brand-highlight`, `--auth-brand-muted`), 4 piles de polices, `--spacing`, 26 tokens de taille/hauteur de ligne `--text-*`, 7 tokens `--shadow-*`, `--app-content-max-width: 1440px`, `--radius: 0.5rem` |
| Bloc sombre (36 au total) | 32 couleurs de base + 4 statuts | Surcharges en mode sombre pour les 32 couleurs de base (dont `--hover`) et les 4 couleurs de statut |
| Mise en page globale (`styles.css`) | Variables utilitaires de la coque | `--app-header-height: calc(var(--spacing) * 16)` et variables d'échelle de `.theme-preview` (`--preview-pad`, `--preview-gap`, `--preview-row`) |

### Différences entre les préréglages compact et default

Le modèle par défaut fournit `compact` (mise en page dense par défaut) et `default` (mise en page plus aérée) :

- **Densité de base** : `default.css` définit `--spacing: 0.25rem` ; `compact.css` définit `--spacing: 0.225rem`.
- **Compensations de densité par composant** : `compact.css` restaure explicitement `--spacing: 0.25rem` sur `[data-slot='switch']` et `[data-slot='chart']:has(.recharts-pie)` afin que les interrupteurs et les graphiques circulaires conservent des proportions équilibrées.
- **Contrat de test** : `tests/client/theme-tokens.test.ts` autorise `--spacing`, `--radius` et `--text-*` à varier entre préréglages (tout en vérifiant `compact --spacing < default --spacing`), mais impose des tokens de couleur et de police strictement identiques hors dimensions.

## Écrire des composants sensibles au thème

### Couleurs, états de survol, badges de statut et retour interactif

Utilisez exclusivement des classes sémantiques : ne codez jamais en dur des teintes de palette Tailwind (`bg-blue-600`) ni des couleurs hexadécimales (automatiquement signalées par `pnpm lint`) :

- **Surfaces et textes** : `bg-background`, `bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border-border`.
- **États de survol** : utilisez `hover:bg-hover` (mappé sur `--hover`) pour les lignes de tableau, les entrées de menu et les cartes interactives.
- **Statuts énumérés** : affichez les statuts avec `<StatusBadge tone="neutral | info | warning | success" />` (`#components/status-badge`) plutôt qu'un `<Badge>` plein de couleur primaire.

### Espacement, rayons de bordure, typographie et barres de défilement

- Utilisez les classes d'échelle Tailwind standards (`p-4`, `gap-3`, `rounded-md`, `text-sm`) plutôt que des valeurs arbitraires en pixels (`p-[13px]`) afin que l'espacement et la typographie s'adaptent aux préréglages.
- `client/styles.css` utilise par défaut des barres de défilement à masquage automatique (`[data-scrolling]`) ; ajoutez la classe utilitaire `.scroll-shown` aux tableaux larges ou conteneurs de code dont les barres de défilement doivent rester visibles.

## Personnaliser et enregistrer des préréglages de thème

### Modifier les préréglages existants et tests theme-tokens

Après toute modification de `client/theme/themes/default.css` ou `compact.css`, exécutez `pnpm test` pour valider `tests/client/theme-tokens.test.ts` :

- Vérifie que chaque préréglage enregistré définit les 32 couleurs de base, tous les tokens partagés et les sélecteurs `.theme-preview` correspondants.
- Vérifie que Tailwind compile bien les classes de couleur, de police, de taille, d'espacement, d'ombre et de rayon en `var(--...)`.

### Enregistrer un préréglage personnalisé et la couleur theme-color mobile

Ajoutez un nouveau préréglage (par exemple `brand`) en cinq étapes (notez qu'il n'existe **aucun alias d'import `#theme/*`** dans `package.json#imports` ; utilisez des chemins relatifs vers `client/theme/`) :

1. Créez `client/theme/themes/brand.css` avec `[data-theme='brand']`, `.dark[data-theme='brand']` et `.theme-preview[data-theme='brand']`.
2. Importez `@import './theme/themes/brand.css'` dans `client/styles.css` après `default.css`.
3. Ajoutez le préréglage dans `client/theme/theme-presets.ts` (lu à la fois par les paramètres côté client et par `server/config/client.ts` côté serveur) :

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;
```

4. Ajoutez les traductions `appearance.themes.brand` dans `client/locales/en-US.ts`, `client/locales/zh-CN.ts` et `client/locales/ja-JP.ts`.
5. **Teinte de la barre du navigateur mobile** : `applyThemeColor()` dans `client/theme/theme-preferences.ts` définit actuellement `<meta name="theme-color">` à `#002ad1` (clair) / `#070707` (sombre) ; mettez à jour `THEME_COLORS` dans ce fichier si la teinte de votre marque évolue.

## Lire et changer de thème à l'exécution

### Utiliser useAppTheme et la synchronisation des préférences de compte

`AppThemeProvider` est monté dans la couche `'root'` (`name: 'theme'`) via `client/react-providers.ts`. Lisez et modifiez le mode ou le préréglage grâce à `useAppTheme()` :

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

- **Initialisation avant le premier rendu** : `client/index.tsx` exécute `initializeTheme(base, presets)` de façon synchrone avant le montage de React, en lisant `nocobase:<encodedBase>:theme:color-scheme` et `nocobase:<encodedBase>:theme:preset` depuis `localStorage` ou les valeurs par défaut du runtime.
- **Synchronisation en mode connecté** : `ThemeAccountSync` (monté dans `AppLayout`) synchronise `theme.mode` et `theme.preset` vers `@nocobase/app-plugin-users/client/preferences` (`useUserPreferenceStore`).

### Isolation entre onglets et restauration en cas d'échec d'enregistrement

- **Isolation inter-onglets en mode connecté** : lorsqu'un utilisateur est connecté, `AppThemeProvider` désactive la synchronisation `StorageEvent` de `localStorage` afin qu'un autre onglet ouvert sous un autre compte ne puisse pas altérer l'apparence de l'onglet actif ; les onglets anonymes continuent de se synchroniser.
- **Restauration sur erreur** : si la sauvegarde d'une préférence de thème de compte échoue, `ThemeAccountSync` affiche un toast d'erreur via `useToaster()` et rétablit le mode et le préréglage précédents dans l'interface.

## Configuration de la marque et de la mise en page

### Titre, chaîne de repli multi-variantes des logos et filigranes

Configurez l'image de marque sous `client.app` dans `config/config.yaml` :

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
    watermark: "" # '' masque le filigrane ; omettre pour la géométrie par défaut ; accepte un chemin, une URL https, data:image/ ou un booléen historique
```

Règles exactes de résolution :

- **Chaîne de repli des logos** : `base = light ?? mark ?? dark ?? markDark` ; `light = base`, `dark = dark ?? base`, `mark = mark ?? base`, et **`markDark` se résout selon `markDark -> mark -> dark -> light`**. Définir n'importe quel logo personnalisé active `customLogo: true` et masque le panneau promotionnel NocoBase sur les pages d'authentification.
- **Injection HTML côté serveur et `og:image`** : `runtime-html.ts` réécrit `<title>`, remplace `<link rel="icon">` (tout en conservant `apple-touch-icon` et `mask-icon`) et renseigne `og:image` / `twitter:image` selon l'ordre **`mark -> light -> dark -> markDark`**. Les URI inline `data:image/` fonctionnent pour `favicon` et les logos client, **jamais pour `og:image` / `twitter:image`** ; les chemins relatifs à la racine ne deviennent des URL absolues que si `app.publicOrigin` est configuré.

### Variantes de barre latérale, options de pied de barre et frontières de configuration publique

- **Variantes de barre latérale** : `client.layout.sidebarVariant` accepte `'sidebar'`, `'floating'` ou `'inset'` (qui remappe les variables de surface du contenu).
- **Pied de barre latérale et limite d'édition** : `client.layout.sidebarFooter` accepte `'default'`, `'compact'`, `false` ou `{ title, subtitle?, href? }`. La **forme objet n'est activée que dans les éditions Pro et Enterprise** ; l'édition Community se replie silencieusement sur `'default'`.
- **Espace de noms de configuration** : `client.app.*` et `client.layout.*` sont des clés de la section client lues via `app.config.get(...)`, distinctes des clés publiées par le serveur et lues via `app.config.public.get(...)` (voir [Services et conteneur](services-and-container.md)).

## Vérifier le comportement des thèmes

Effectuez trois vérifications après toute modification de thème ou d'image de marque :

1. Exécutez `pnpm test` pour valider `tests/client/theme-tokens.test.ts`.
2. Exécutez `pnpm lint` pour vérifier que les pages métier ne contiennent aucune couleur codée en dur ni valeur d'espacement arbitraire.
3. Inspectez les modes clair et sombre sur les préréglages `compact`, `default` et personnalisés pour les tableaux, interrupteurs, boîtes de dialogue, badges de statut et panneaux de marque des pages de connexion.

## Documentation associée

- Conventions de composants, fichiers protégés et intégration UI Library : [Composants frontend](components.md)
- Lire la configuration dynamique `client.app.*` de marque et de thème par défaut : [Configuration](configuration.md)
- Configurer les variantes de barre latérale, mises en page et menus : [Pages et menus](pages-and-menus.md)
- Guide admin pour modifier logos, filigranes, thèmes par défaut et barre latérale : [Manuel › Apparence](../../../manual/foundation/appearance.md)
