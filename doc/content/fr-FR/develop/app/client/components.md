---
title: Composants frontend
metaDescription: "Suivez les conventions shadcn Base UI et les contrôles UI de pnpm lint dans NocoBase 3, réutilisez PageHeader, DataTable, StatusBadge, FeedbackForm, PendingButton et RouteDialog, utilisez useToaster ainsi que les gardes de fermeture hors route, et maintenez le code source de NocoBase UI Library."
---

NocoBase 3 suit le modèle **shadcn Base UI (`base-nova`)** : le code source des primitives UI réside directement dans le répertoire `client/components/ui/` de votre application et est bundlé en même temps que vos pages.

## Conventions shadcn Base UI et linting UI

### Règles Base UI, tokens sémantiques et icônes

Le fichier `components.json` du modèle par défaut configure `style: "base-nova"` et `iconLibrary: "lucide"` au-dessus de `@base-ui/react` (et non Radix UI) :

- **Utilisez `render` plutôt que `asChild`** : lorsque vous rendez un `Button` sous la forme d'un élément autre que `<button>`, tel qu'un `<Link>`, passez `render` accompagné de `nativeButton={false}` :

```tsx
import { Link } from 'react-router';
import { Button } from '#components/ui/button';

<Button nativeButton={false} render={<Link to="/orders/new" />}>
  Nouvelle commande
</Button>
```

- **Utilitaires et icônes** : importez `cn` depuis le paquet `'cn'` (`client/lib/utils.ts` n'existe que pour la compatibilité avec la CLI shadcn) ; utilisez les icônes `lucide-react` ; affichez les états énumérés avec `<StatusBadge>` (`#components/status-badge`), jamais avec un `<Badge variant="default">` plein de couleur primaire.
- **Uniquement des tokens sémantiques** : appliquez vos styles via des tokens sémantiques (`bg-background`, `text-muted-foreground`, `border-border`, `bg-hover`) plutôt que des couleurs de palette Tailwind codées en dur, des codes hexadécimaux ou des échelles arbitraires (voir [Thèmes et styles](themes-and-styles.md)).

### Linting UI automatisé via pnpm lint

`pnpm lint` exécute automatiquement `scripts/lint-ui.mjs` sur l'ensemble des pages métier dans `client/pages/` (à l'exclusion des répertoires intégrés `auth`, `home`, `me` et `settings`) :

- Signale les éléments bruts `<button>`, `<input>`, `<select>`, `<textarea>` et `<dialog>` afin de privilégier les primitives `#components/ui/*`.
- Signale `<input type="date">` ainsi que les attributs de validation HTML natifs (`required`, `min`, `max`, `pattern`) ; utilisez plutôt un `DatePicker` composé et `FeedbackForm`.
- Signale les couleurs codées en dur, les icônes hors `lucide-react`, l'usage de `Badge` pour des étiquettes de statut ainsi que les tableaux de liste personnalisés à la place de `DataTable`.
- **Les vérifications liées à `FeedbackForm` et à la garde d'abandon `values` / `savedValues` ne sont pas dérogables** ; les règles dérogables ne peuvent être exemptées qu'avec `// ui-component-exception: <reason>` lorsque c'est réellement indispensable.

## Réutiliser les composants intégrés de l'application

### Composants de structure de page et de liste (PageHeader, DataTable)

Les modules intégrés `#components/*` couvrent les gabarits de page standards et les listes d'enregistrements :

| Composant | Chemin d'import | Capacités |
| --- | --- | --- |
| `PageContainer` / `PageHeader` | `#components/page-container`, `#components/page-header` | Largeur standard, titre, description, actions et `eyebrow` (masqué sous `640px`) |
| `BackButton` / `RecordLink` | `#components/back-button`, `#components/record-link` | Navigation retour préservant les paramètres de requête de la liste ancêtre, et liens vers des enregistrements |
| Suite `DataTable` | `#components/data-table` | Exporte `DataTable`, `DataTableColumnHeader`, `DataTablePagination`, `DataTableViewOptions`, `DataTableSortMenu`, `DataTableSearch`, `DataTableFilter` et `DataTableConditionFilter` ; prend en charge `search` / `searchBox`, `filters` / `filterCount` (tiroir mobile automatique), `conditions`, `summary`, `views?: DataTableViews` (redimensionnement, figement, densité, cartes mobiles automatiques), `renderCard`, `listState`, `loadingIdentity` et `sortableColumns` |
| `RowActions` / `ListFeedback` | `#components/row-actions`, `#components/list-feedback` | Menus d'actions de ligne et états unifiés de chargement, liste vide ou erreur pilotés par `resolveListState` |

Passez les champs de recherche et les filtres via `searchBox`, `filters` et `conditions` plutôt que d'insérer un `<Input>` dans une `toolbar` personnalisée :

```tsx
import { DataTable, DataTableConditionFilter } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

<PageContainer>
  <PageHeader title={t('orders.title')} actions={headerActions} />
  <DataTable
    columns={columns}
    data={rows}
    listState={listState}
    sortableColumns={tableState.sortableColumns}
    searchBox={{ value: search, onChange: setSearch, placeholder: t('orders.search') }}
    conditions={<DataTableConditionFilter {...conditionProps} />}
  />
</PageContainer>;
```

### Composants de formulaire, de badge de statut et de retour utilisateur

| Composant | Chemin d'import | Capacités |
| --- | --- | --- |
| `StatusBadge` | `#components/status-badge` | Étiquettes d'états énumérés avec `tone?: 'neutral' \| 'info' \| 'warning' \| 'success'` et `size?: 'sm'` |
| `FeedbackForm` | `#components/feedback-form` | Associe les `fieldViolations` du serveur aux champs, place le focus sur les erreurs dans l'ordre du DOM et relie `values` / `savedValues` aux gardes d'abandon |
| `PendingButton` | `#components/pending-button` | Utilise `usePendingFeedback` (délai de 300 ms + infobulle d'attente longue à 10 s) avec réservation de largeur en CSS Grid |
| Widgets spécialisés | `#components/*` | `Loading`, `TaskProgress`, `FlowDiagram`, `LifecycleDiagram`, `SetupReadiness`, `AttachmentList` |

## Primitives de retour applicatif et d'interaction

### Signaler le résultat d'une action avec useToaster

Signalez le résultat de chaque action soumise via `useToaster()` depuis `@nocobase/app-client` (ou `resolveToaster(services)` / `toasterToken` hors React), rendu par l'unique `<Toaster />` monté dans `client/react-providers.ts` (viewport à `z-index: 100`) :

- Ne construisez jamais de bannière de message séparée et ne restylez pas les toasts avec des bordures colorées ou une barre d'accentuation : le statut s'exprime uniquement via l'icône standard.
- `Toaster` n'expose que `show(options: ToastOptions): string` et `close(id: string): void` (`type?: 'success' | 'info' | 'warning' | 'error' | 'loading'`) ; décomposez `errorToastOptions(error)` pour inclure automatiquement le `requestId`.
- **Détails d'exécution** : les toasts `error` en texte brut sans `action` reçoivent `priority: 'high'`, tandis que les toasts JSX ou dotés d'une action restent en `priority: 'low'` ; `duration: 0` ou `type: 'loading'` ne se ferment jamais automatiquement ; réutiliser un `id` met à jour le toast en place sans invoquer le précédent `onClose` ; les toasts émis avant le montage de `<Toaster />` sont ignorés.

### FormFeedback, usePendingFeedback et gardes de fermeture hors route

- **`FormFeedback` et `formFeedbackErrors`** : lors de l'intégration avec React Hook Form, passez `shouldFocusError: false` afin que `FormFeedback` gère de manière uniforme le focus dans l'ordre du DOM et l'ouverture des sections `<details>`.
- **`usePendingFeedback(busy, identity?)`** : hook purement présentationnel (il ne verrouille pas la soumission) qui passe `visible: true` après `300ms` et `longWaiting: true` après `10 000ms`.
- **Gardes de boîtes de dialogue hors route** : pour les dialogues pilotés par état de composant (ou les modales propres à un plugin hors routage), utilisez les primitives headless `useUnsavedChangesGuard(dirty?)`, `useUnsavedChanges(dirty)` (qui retourne `markSaved`) et `useGuardedClose(guard, onClose)` depuis `@nocobase/app-client`.

### Pile de fermeture par retour mobile et initiales d'avatar

- **`useOverlayBackDismiss`** : intégré dans les fichiers `dialog.tsx`, `alert-dialog.tsx`, `sheet.tsx` et `drawer.tsx` du modèle afin que le geste Retour sur téléphone ferme les overlays hors route sur les écrans `< 768px` sans quitter la page. Les overlays pilotés par une route passent `backDismiss={false}` afin que le routeur garde la maîtrise de l'historique.
- **`getAvatarInitials(name, { cjk?, fallback? })`** : extrait les 2 derniers caractères non blancs pour les noms CJK et les 2 premières initiales de mots pour les noms latins (avec repli sur `fallback` ou `'?'`).

## Overlays de route et protection des modifications non enregistrées

### Contrats de RouteDialog, RouteDrawer et RouteChildPage

Les routes enfants qui déclarent `presentation: { kind: 'dialog' | 'drawer' | 'child-page' }` doivent rendre une seule racine stable `<RouteDialog>`, `<RouteDrawer>` ou `<RouteChildPage>`, et peuvent lire l'état de l'overlay via `useRouteOverlay()`. Pour les wrappers React Context globaux et les panneaux latéraux de mise en page, voir [React Providers globaux](#react-providers-globaux) ci-dessous et les extensions de mise en page dans [Pages et menus](pages-and-menus.md).

### DiscardScope automatique et comparaison de valeurs avec FeedbackForm

`<RouteDialog>`, `<RouteDrawer>` et `<RouteChildPage>` **enveloppent automatiquement leurs enfants dans `DiscardScope`**. Passez `values` et `savedValues` à `<FeedbackForm>` (ainsi qu'une prop additive optionnelle `dirty?: boolean | (() => boolean)` sur l'overlay) afin de protéger uniformément les clics sur l'arrière-plan, la touche `Esc`, le bouton Retour du navigateur et la navigation interne :

```tsx
import { FeedbackForm } from '#components/feedback-form';
import { PendingButton } from '#components/pending-button';
import { RouteDialog } from '#components/route-overlay';

export default function EditOrderDialog() {
  return (
    <RouteDialog>
      <FeedbackForm
        values={draft}
        savedValues={initialValues}
        onSubmit={handleSubmit}
      >
        {/* contrôles du formulaire */}
        <PendingButton type="submit" pending={submission.submitting}>
          Enregistrer
        </PendingButton>
      </FeedbackForm>
    </RouteDialog>
  );
}
```

**Ne branchez jamais manuellement un second `AlertDialog`, `useNavigationGuard` et `beforeClose` à l'intérieur d'un `<RouteDialog>`** : cela entre en conflit avec le `DiscardScope` intégré et provoque une double confirmation d'abandon.

## React Providers globaux

Lorsque vous devez envelopper l'ensemble de l'arbre de composants de l'application avec un React Context partagé, un hôte d'overlay global ou une Error Boundary, déclarez-le dans `client/react-providers.ts` via `defineClientReactProviders()` (les services métier multi-pages hors React et les ressources de démarrage/arrêt relèvent de `client/service-provider.ts` ; voir [Services et conteneur](services-and-container.md)).

Lors de l'ajout de wrappers personnalisés, conservez toujours les entrées `theme` (couche `'root'`) et `toaster` (couche `'application'`) préinstallées par le modèle :

```ts
// client/react-providers.ts
import {
  defineClientReactProviders,
  type AppClientReactProviderDefinition,
} from '@nocobase/app-client/plugins';

import { Toaster } from '#components/ui/toast';

import { WorkspaceUiProvider } from './providers/workspace-ui-provider.js';
import { AppThemeProvider } from './theme/theme-provider.js';

export const reactProviders: readonly AppClientReactProviderDefinition[] =
  defineClientReactProviders([
    { name: 'theme', layer: 'root', component: AppThemeProvider },
    // Unique hôte de toasts du modèle ; les pages ne doivent pas monter un second Toaster
    { name: 'toaster', layer: 'application', component: Toaster },
    {
      name: 'workspace-ui',
      layer: 'application',
      component: WorkspaceUiProvider,
    },
  ]);

export default reactProviders;
```

`<AppClientRoot>` rend l'arbre de composants dans un ordre fixe de l'extérieur vers l'intérieur : `<BrowserRouter>` -> `<ClientApplicationContext.Provider>` / `<NavigationGuardProvider>` -> wrappers fixes du modèle (`AppI18nProvider`, `AppSidebarPreferenceProvider`) -> `reactProviders` triés par couche (`'root'` -> `'application'` -> `'extension'`) -> **`<RoutesQueryClientProvider>`** -> `<AppRouter>`. Respectez trois règles strictes dans `client/react-providers.ts` :

- **Isolation des couches** : le code applicatif ne peut déclarer que `layer: 'root'` (thème global, Error Boundary) ou `layer: 'application'` (couche par défaut, utilisée par `toaster` et les contextes UI). `'extension'` est strictement réservée aux plugins client (authentification, autorisation) ; toute transgression lève une erreur au démarrage.
- **Tri topologique au sein d'une même couche** : utilisez `before` et `after` pour ordonner l'imbrication dans une même couche en ciblant l'ID complet qualifié par paquet (`<packageName>:<name>`). Les références inter-couches et les cycles échouent au démarrage (voir [Assemblage des plugins](../../framework/plugin-assembly.md)).
- **Hooks de routage et de conteneur disponibles, mais cache Query de page inaccessible** : comme `<BrowserRouter>` et `<ClientApplicationContext.Provider>` se situent à l'extérieur, vous pouvez appeler `useService()`, les hooks i18n et les hooks React Router dans un React Provider. En revanche, `<RoutesQueryClientProvider>` se trouve au plus profond autour des routes (et est remonté à neuf à chaque changement de session), donc aucun React Provider ne peut lire le cache TanStack Query des pages de route — utilisez un service client ou des composants situés dans les routes pour partager des données entre pages.

## Utiliser NocoBase UI Library et maintenir le code source des composants

### Configuration du registre, ajout de blocs et gestion des devDependencies

`components.json` préconfigure le registre `@nocobase` (`https://ui.nocobase.com/r/{name}.json`). Préfixez `shadcn add` par `yes n |` afin que les primitives déjà personnalisées ne soient jamais écrasées, et déplacez les paquets ajoutés uniquement côté client vers `devDependencies` (le code client est bundlé au moment du build ; conservez les dépendances serveur et `@nocobase/i18n` avec préfixe `^` dans `dependencies`) :

```bash
# Ajouter des primitives shadcn ou des blocs @nocobase sans écraser les fichiers existants
yes n | pnpm exec shadcn add calendar
yes n | pnpm exec shadcn add @nocobase/auth-forms
```

Pour les saisies de date, ajoutez `calendar`, déplacez `react-day-picker` dans `devDependencies` et composez un `DatePicker` plutôt que d'utiliser `<input type="date">`.

### Sept primitives personnalisées à ne jamais écraser et mises à niveau

Les **7** fichiers suivants dans `client/components/ui/` contiennent des intégrations NocoBase et **ne doivent jamais être écrasés** par `shadcn add` :

1. `dialog.tsx` (`useOverlayBackDismiss`, `backDismiss`, arrière-plan `forceRender`, `useTranslation`)
2. `alert-dialog.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`)
3. `sheet.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`, `useTranslation`)
4. `drawer.tsx` (utilise `@base-ui/react/drawer` — et non `vaul` — avec `useOverlayBackDismiss` et `useTranslation`)
5. `spinner.tsx` (réexporte `BrandSpinner`)
6. `toast.tsx` (gestionnaire Base UI Toast, `BrandSpinner`, `useTranslation`)
7. **`sidebar.tsx`** (exporte `SidebarExpandedScope`, indispensable au mode boîte de dialogue des paramètres personnels)

Lors de la mise à niveau des primitives amont, inspectez les différences avec `pnpm exec shadcn diff <name>`, fusionnez manuellement les changements et vérifiez avec `pnpm lint` et `pnpm test`.

## Documentation associée

- Tokens de thème sémantiques, modes clair/sombre et préréglages de densité : [Thèmes et styles](themes-and-styles.md)
- Enregistrer routes, mises en page, dialogues, tiroirs et entrées de menu : [Pages et menus](pages-and-menus.md)
- Internationaliser les libellés de composants, toasts et états vides : [Internationalisation](i18n.md)
- Présentation des blocs et usages de la bibliothèque de composants UI : [Manuel › Bibliothèque de composants UI](../../../manual/foundation/ui-components.md)
