---
title: Thèmes et styles
metaDescription: "Maîtrisez les thèmes frontend et Tailwind CSS v4 dans NocoBase 3 : préréglages de thème et variables CSS d'exécution, couleurs sémantiques et couches de surface, personnalisation de la couleur principale et préréglages sur mesure, gestion avec useAppTheme et tests de contrat."
---

Le style frontend de NocoBase 3 repose sur Tailwind CSS v4 et des variables CSS sémantiques évaluées à l'exécution. Les couleurs, espacements, polices, hauteurs de ligne, rayons de bordure et ombres sont centralisés dans les feuilles de thème afin que les pages métier, les primitives shadcn et les blocs NocoBase UI Library basculent entre modes clair/sombre et préréglages sans recompilation.

> [!TIP]
> Pour modifier uniquement le nom de l'application, le logo, le favicon, le filigrane, l'apparence par défaut ou le style de la barre latérale, aucune modification de code n'est nécessaire : les administrateurs peuvent le faire directement dans l'interface (voir [Manuel utilisateur › Apparence](../../../manual/foundation/appearance.md)) ou dans la section `client.*` de `config.yml` (voir [Référence de configuration](../../reference/configuration.md)). Cette page se concentre sur le style des composants, la personnalisation du code de thème et l'API d'exécution.

## Architecture des thèmes et fonctionnement

`client/styles.css` relie les variables des préréglages de thème à Tailwind CSS v4 :

- **Basculement à l'exécution** : `AppThemeProvider` écrit le préréglage actif dans `data-theme="<id>"` sur `<html>`, tandis que `next-themes` gère la classe `.light` / `.dark` et `color-scheme`. `@theme inline` relie directement les classes utilitaires sémantiques aux variables CSS d'exécution (`bg-card` devient `var(--card)` et `p-4` devient `calc(var(--spacing) * 4)`).
- **Adaptateurs d'ombres à l'exécution** : par défaut, Tailwind compile les ombres nommées en valeurs statiques. `client/styles.css` réinitialise `--shadow-2xs` à `--shadow-2xl` à `initial` dans `@theme` et les redéfinit via `@utility shadow-*` (`@apply shadow-(--shadow-*)`) afin qu'elles restent dynamiques tout en conservant la composition avec `ring-*`.
- **Ordre d'import des préréglages** : `client/styles.css` doit importer `@import './theme/themes/default.css'` en premier. Seul `default.css` déclare les sélecteurs nus `:root` et `:root.dark` servant de repli avant l'application d'un préréglage ; tous les autres préréglages viennent ensuite.

Le modèle par défaut fournit deux préréglages partageant les mêmes couleurs, polices et ombres, qui ne diffèrent que par leur densité et leurs hauteurs de ligne :

| ID du préréglage | Libellé UI | Rôle | `--spacing` | Hauteur de ligne |
| --- | --- | --- | --- | --- |
| `compact` | Compact | Première entrée de `themePresets` ; préréglage par défaut et de repli | `0.225rem` | Plus serrée que Tailwind par défaut |
| `default` | Spacieux (Spacious) | Alternative plus aérée | `0.25rem` | Hauteurs de ligne Tailwind par défaut |

`default` conserve son identifiant historique pour rester compatible avec les préférences enregistrées dans le navigateur et `config.yml`, tandis que son libellé est **Spacieux / Spacious** et non « Par défaut » : ne le renommez pas en « Par défaut ». Outre `--spacing` et `--text-*--line-height`, `compact.css` compense deux composants à dimensions fixes en pixels : `[data-slot='switch']` recalcule la largeur et la hauteur de piste avec `calc(var(--spacing) * ...)` pour les tailles `default` et `sm`, et `[data-slot='chart']:has(.recharts-pie)` rétablit localement `--spacing: 0.25rem` pour éviter que les anneaux des graphiques circulaires ne s'affinent.

## Styliser des composants avec les variables sémantiques

### Couleurs sémantiques et couches de surface

Utilisez exclusivement des classes sémantiques dans les pages et composants métier plutôt que des palettes Tailwind codées en dur (`bg-blue-600`, `text-gray-500`) ou des codes hexadécimaux :

| Usage | Classe sémantique ou variable recommandée | À éviter |
| --- | --- | --- |
| Fond de page | `bg-background` | `bg-white`, `bg-gray-50` |
| Cartes et panneaux | `bg-card text-card-foreground` | `bg-white` |
| Surfaces flottantes (boîtes de dialogue, tiroirs, menus) | `bg-popover text-popover-foreground` | Couleur de fond fixe |
| Zones atténuées et texte secondaire | `bg-muted`, `text-muted-foreground` | `bg-gray-100`, `text-gray-500` |
| Texte principal et actions primaires | `text-foreground`, `bg-primary text-primary-foreground`, `text-primary` | `text-black`, `bg-blue-600` |
| Survol et éléments mis en valeur | `hover:bg-hover`, `bg-accent text-accent-foreground` | `hover:bg-gray-100` |
| Actions destructives et erreurs | `text-destructive`, `bg-destructive/10` (`/20` en mode sombre) | `bg-red-500` |
| Bordures, champs de saisie et focus | `border` (`border-border`), `border-input`, `ring-ring` | `border-gray-200` |
| Séries de graphiques | `fill-chart-1` à `fill-chart-5`, `var(--chart-1)` à `var(--chart-5)` | Couleurs hexadécimales fixes |
| Barre latérale | `bg-sidebar`, `text-sidebar-foreground`, `border-sidebar-border` | Redéfinir `--card` dans la barre latérale |

Respectez quatre conventions de couleur :

- **Choisissez la surface selon la couche** : `bg-background` (page) -> `bg-card` (panneaux et cartes) -> `bg-popover` (boîtes de dialogue et menus). Avec la variante de barre latérale `inset`, la mise en page remappe automatiquement `--background` vers `var(--card)` dans la carte de contenu ; les classes sémantiques s'adaptent ainsi aux modes clair/sombre et aux variantes sans préfixes `dark:` manuels.
- **Pas de token `--destructive-foreground`** : les boutons et alertes destructifs affichent `text-destructive` sur un fond translucide `bg-destructive/10` (`/20` en mode sombre). `--destructive` doit donc rester suffisamment contrasté sur les surfaces de page, carte et popover.
- **Distinguez bordures générales et bordures de saisie** : `--border` est volontairement plus discret que `--input` pour les cartes, tableaux et séparateurs ; conservez `border-input` sur les champs de formulaire pour préserver leur lisibilité.
- **Badges de statut et graphiques** : affichez les valeurs énumérées avec `<StatusBadge>` depuis `#components/status-badge` (`tone` : `'neutral'`, `'info'`, `'warning'` ou `'success'`, alimenté par `--status-success*` et `--status-warning*`) plutôt qu'un `<Badge>` primaire plein. Dans `ChartConfig` de Recharts, utilisez `'var(--chart-1)'` à `'var(--chart-5)'` (`--chart-1` suit automatiquement `var(--primary)`).

### Espacements, typographie, rayons, ombres et styles globaux

- **Restez sur les échelles du thème** : utilisez les classes Tailwind standard (`p-4`, `gap-3`, `h-8`, `text-sm`, `rounded-md`, `shadow-sm`) pour suivre `--spacing`, `--text-*`, `--radius` (`rounded-sm` à `rounded-4xl` dérivés de `0.6x` à `2.6x` de `--radius`) et `--shadow-*`. Le contrôle UI intégré à `pnpm lint` signale les couleurs codées en dur et les valeurs arbitraires en pixels (`text-[13px]`, `p-[7px]`) dans les pages métier ; si une valeur fixe est indispensable, placez `// ui-component-exception: <raison>` sur la ligne précédente.
- **Polices et largeur de contenu** : `body`, `h1`–`h6` et `code`/`pre` sont déjà liés à `--font-sans`, `--font-heading` et `--font-mono`. La largeur maximale du contenu est définie par `--app-content-max-width` (`1440px` par défaut, indépendante de `--spacing`) ; les pages pleine largeur déclarent `layout: 'fullWidth'` sur leur route (voir [Pages et menus](pages-and-menus.md)).
- **Appuyez-vous sur les règles globales de `client/styles.css`** : la feuille de style unifie déjà le curseur pointeur sur les contrôles cliquables (hors états désactivés), l'anneau de focus subtil de 2px (ne surchargez pas un contrôle isolé avec `focus-visible:ring-*`), les en-têtes et lignes survolées des tableaux (`--hover`), la taille compacte des badges ainsi que les barres de défilement qui n'apparaissent qu'au défilement (`[data-scrolling]`). Ajoutez `.scroll-shown` aux tableaux larges ou tableaux kanban devant toujours afficher leur barre horizontale.

## Personnaliser la couleur principale et ajouter des préréglages

### Modifier la couleur de marque ou les préréglages intégrés

Si vous souhaitez simplement remplacer le bleu par défaut par votre propre couleur de marque, il est inutile de créer un nouveau préréglage :

1. **Modifiez les deux fichiers intégrés ensemble** : mettez à jour `--primary` et `--primary-foreground` (ainsi que `--accent` / `--accent-foreground` si besoin) dans les règles claires et sombres de `client/theme/themes/compact.css` et `client/theme/themes/default.css`. `--ring`, `--chart-1`, `--sidebar-primary` et `--sidebar-primary-foreground` référencent `var(--primary)` et suivent automatiquement.
2. **Respectez le contrat de parité entre les deux préréglages** : `tests/client/theme-tokens.test.ts` impose que `compact.css` et `default.css` restent identiques en mode clair comme en mode sombre, hormis pour les tokens de dimension (`--spacing`, `--radius`, `--text-*`). Appliquez donc toute modification de couleur, police, ombre ou `--app-content-max-width` aux deux fichiers ; en changeant de police, conservez `--font-heading` dans chaque règle et incluez les polices de secours adaptées à vos langues.
3. **Synchronisez la barre navigateur mobile et le loader initial** : après avoir changé la couleur principale, mettez à jour `THEME_COLORS` dans `client/theme/theme-preferences.ts`, `<meta name="theme-color">` dans `index.html` ainsi que les couleurs initiales de `.app-bootstrap-loading`.

### Ajouter un préréglage de thème personnalisé

Pour ajouter un préréglage supplémentaire sélectionnable (par exemple `brand`), suivez cinq étapes. Notez que `package.json#imports` ne définit **aucun alias `#theme/*`** : importez les modules sous `client/theme/` par chemin relatif.

1. **Créez la feuille CSS avec les quatre sélecteurs exacts** : copiez `compact.css` ou `default.css` selon la densité souhaitée vers `client/theme/themes/brand.css` (le nom du fichier doit correspondre exactement à l'ID en minuscules, chiffres et tirets). Si vous avez copié `default.css`, **supprimez impérativement les sélecteurs nus `:root` et `:root.dark`**. Définissez les 32 couleurs principales, les 4 couleurs de statut et tous les tokens de typographie, espacement, rayon, ombre et largeur dans la règle claire, puis les 32 couleurs principales et 4 couleurs de statut dans la règle sombre. Conservez les quatre sélecteurs exacts (guillemets simples inclus, vérifiés littéralement par `theme-tokens.test.ts`) :

```css
/* client/theme/themes/brand.css */
:root[data-theme='brand'],
.theme-preview[data-theme='brand'] {
  /* Copiez tous les tokens de compact.css ou default.css puis ajustez couleurs et rayon */
  --primary: oklch(0.45 0.12 150);
  --primary-foreground: oklch(0.985 0.005 150);
  /* ... autres couleurs, statuts, polices, tailles, espacement, ombres et --app-content-max-width */
}

:root.dark[data-theme='brand'],
:root.dark .theme-preview[data-theme='brand'] {
  --primary: oklch(0.72 0.13 150);
  --primary-foreground: oklch(0.18 0.02 150);
  /* ... les 32 couleurs principales sombres et 4 couleurs de statut sombres */
}
```

2. **Importez-le dans `client/styles.css`** : ajoutez l'import après `default.css` et `compact.css` :

```css
@import './theme/themes/default.css';
@import './theme/themes/compact.css';
@import './theme/themes/brand.css';
```

3. **Enregistrez-le dans `client/theme/theme-presets.ts`** : ajoutez l'entrée en laissant `compact` en première position (première entrée utilisée comme repli intégré et attendue par les tests du modèle). Les sélecteurs UI et `server/config/client.ts` lisent ce tableau, ce qui met à jour automatiquement `ThemePresetId` et la validation de `client.app.defaultTheme` :

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;

export type ThemePresetId = (typeof themePresets)[number]['id'];
```

4. **Ajoutez les libellés traduits dans `client/locales/*.ts`** : étendez `appearance.themes` dans `en-US.ts`, `zh-CN.ts` et vos autres langues. **Décomposez toujours d'abord le groupe système** afin de ne pas effacer le reste des libellés d'apparence (voir [Internationalisation](i18n.md)) :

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

5. **Réutilisez les sélecteurs intégrés et synchronisez la couleur navigateur si nécessaire** : une fois enregistré, le nouveau préréglage apparaît automatiquement dans le sous-menu Thème du menu compte ainsi que dans les vignettes de **Paramètres personnels › Préférences** (via `.theme-preview[data-theme='brand']`). Si ce préréglage devient votre défaut avec une autre couleur principale, mettez à jour `THEME_COLORS` et `index.html`.

### Supprimer un préréglage personnalisé

Supprimez conjointement quatre éléments : l'entrée dans `client/theme/theme-presets.ts`, l'`@import` dans `client/styles.css`, le fichier `client/theme/themes/<id>.css` et les clés `appearance.themes.<id>` dans les fichiers de langue. Mettez à jour `client.app.defaultTheme` dans `config.yml` ou les paramètres d'Apparence s'il référence encore cet ID ; les anciens ID conservés dans le navigateur sont ignorés automatiquement au démarrage sans migration. Ne supprimez pas et ne réordonnez pas les préréglages intégrés `compact` et `default`.

## Lire et changer l'apparence à l'exécution

### Utiliser useAppTheme et l'ordre de priorité

`AppThemeProvider` est monté dans la couche `'root'` (`name: 'theme'`) par `client/react-providers.ts`. Les composants lisent et modifient l'apparence avec `useAppTheme()` :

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

- **Utilisez `useAppTheme()`, pas `useTheme()`** : `client/theme/index.ts` réexporte également `useTheme()` de `next-themes`, mais `useTheme().setTheme()` ne modifie que le navigateur courant sans sauvegarder dans le compte connecté. Passez toujours par `useAppTheme()` et ne manipulez jamais directement les clés de stockage ni les attributs de `<html>`.
- **Ne passez pas `defaultTheme` en prop à `AppThemeProvider`** : `initializeTheme()` s'exécute avant le montage React et ne voit pas les props React, provoquant un clignotement au montage. Définissez les valeurs par défaut via `client.app.defaultColorScheme` / `client.app.defaultTheme` dans `config.yml` ou dans **Paramètres système › Apparence**.

Le mode de couleur et le préréglage sont chacun résolus indépendamment selon cet ordre :

| Priorité | Mode de couleur (`mode`) | Préréglage (`preset`) |
| --- | --- | --- |
| 1. Préférence du compte connecté | Préférence utilisateur `theme.mode` | Préférence utilisateur `theme.preset` |
| 2. Cache navigateur (hors connexion ou premier rendu) | Mode valide dans `localStorage` | ID enregistré dans `localStorage` |
| 3. Valeurs par défaut de l'application | `client.app.defaultColorScheme` | `client.app.defaultTheme` |
| 4. Repli intégré | `system` | Première entrée de `themePresets` (`compact`) |

### Initialisation sans scintillement, synchronisation du compte et isolation des onglets

- **Démarrage sans scintillement** : `client/index.tsx` appelle de façon synchrone `initializeTheme(resolveAppBase(), presetIds)` avant le montage React, lit des clés isolées par chemin de déploiement (`nocobase:<scope>:theme:color-scheme` et `nocobase:<scope>:theme:preset`, évitant toute collision entre applications sur une même origine), applique aussitôt les attributs `<html>` et `<meta name="theme-color">` et nettoie toute valeur invalide.
- **Synchronisation bidirectionnelle du compte** : `ThemeAccountSync` (monté par `AppLayout`) synchronise `theme.mode` et `theme.preset` avec `@nocobase/app-plugin-users/client/preferences` (`useUserPreferenceStore`). Un compte sans préférence enregistrée reçoit les valeurs par défaut de l'application plutôt que le choix d'un utilisateur précédent sur le même navigateur.
- **Isolation inter-onglets en session connectée et retour arrière en cas d'échec** : lorsqu'un utilisateur est connecté, `AppThemeProvider` bloque les événements `StorageEvent` inter-onglets afin qu'un autre onglet connecté sous un compte différent ne modifie pas l'apparence via le `localStorage` partagé (les sessions invitées restent synchronisées). Si la sauvegarde en ligne échoue, `ThemeAccountSync` affiche une erreur via `useToaster()` et rétablit le mode et le préréglage précédents.

## Vérification et dépannage

Après toute modification de variables, préréglages ou règles de style, effectuez trois vérifications :

1. **Exécutez les tests de contrat de thème et de traduction** :

```bash
pnpm exec vitest run \
  tests/client/theme-tokens.test.ts \
  tests/client/theme-preferences.test.ts \
  tests/client/client-theme.test.tsx \
  tests/client/app-locale-coverage.test.ts
pnpm lint
pnpm typecheck
```

`theme-tokens.test.ts` vérifie l'intégralité des 32 couleurs principales et des tokens non chromatiques pour chaque préréglage enregistré, la correspondance exacte des quatre sélecteurs, la parité entre `compact` et `default` hors dimensions, et compile réellement `client/styles.css` avec Tailwind pour confirmer que toutes les classes utilitaires pointent vers `var(--...)`. `pnpm lint` détecte les couleurs codées en dur et tailles arbitraires dans les pages métier.

2. **Consultez la page de vérification interactive intégrée** : avec `pnpm dev` actif, ouvrez `<URL-de-base>/tests/fixtures/theme-tokens.html` (par exemple `http://127.0.0.1:13000/main/tests/fixtures/theme-tokens.html`). Elle regroupe barre latérale, menu de thème, boutons, champs, surfaces flottantes, cartes, palette de graphiques ainsi que tous les rayons et ombres.
3. **Contrôlez contraste et densité** : basculez dans l'application entre modes clair/sombre et entre `compact`, `default` et vos préréglages, en vérifiant la lisibilité du texte et de `--primary-foreground`, un contraste minimal de `3:1` des séries graphiques sur `--card`, ainsi que les interrupteurs, dialogues, badges de statut et l'affichage mobile.

## Documentation associée

- Conventions shadcn Base UI, React Providers globaux et UI Library : [Composants frontend](components.md)
- Configuration client à double canal et surcharges `server/config/client.ts` : [Configuration](configuration.md)
- Maintenance de `client/locales/` et extension des groupes système : [Internationalisation](i18n.md)
- Dictionnaire complet des options `client.app.*` et `client.layout.*` : [Référence de configuration](../../reference/configuration.md)
- Configuration en ligne du nom, des logos, du filigrane, de l'apparence par défaut et de la barre latérale : [Manuel utilisateur › Apparence](../../../manual/foundation/appearance.md)
