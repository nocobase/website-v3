---
title: Services et conteneur
metaDescription: "Enregistrez et résolvez les tokens de service client dans NocoBase 3, implémentez des classes ServiceProvider, abonnez-vous à un état partagé, distinguez app.config.get de app.config.public.get et comprenez le cycle de démarrage en cinq étapes ainsi que les trois couches de React Providers."
---

Les services client partagent des opérations métier, un état inter-vues ou des ressources de portée applicative entre plusieurs pages et composants sans les coupler à l'arbre React. Les classes `ServiceProvider` enregistrent les services dans le conteneur d'injection de dépendances de `ClientApplication`, et les composants React les résolvent au moyen de hooks.

Pour les concepts de conteneur et de cycle de vie au niveau du framework, voir [Injection de dépendances et conteneur de services](../../framework/dependency-injection.md) et [Démarrage et cycle de vie](../../framework/startup-lifecycle.md).

## Quand utiliser des services et tokens intégrés

Extrayez votre logique dans un service client plutôt que dans un état local de composant ou des contextes React ad hoc lorsque :

- Plusieurs pages partagent un état, des caches ou des abonnements (par exemple l'état de connexion temps réel, les instantanés d'autorisation ou le contrôleur global de toasts).
- La logique a besoin de `apiClientToken`, de `realtimeClientToken` ou de services de plugins dès le démarrage, ainsi que d'un nettoyage déterministe en cas de rollback ou de démontage en test.
- Des composants React comme les hooks `ServiceProvider` d'autres plugins doivent consommer le même module.

Tokens client du noyau et du modèle par défaut enregistrés automatiquement au démarrage :

| Token de service | Paquet source | Enregistré par | Responsabilité |
| --- | --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | Singleton client HTTP et Repository ; joint automatiquement `Accept-Language` |
| `realtimeClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | Singleton client WebSocket temps réel différé ; fermé automatiquement lors de `shutdown()` |
| `toasterToken` | `@nocobase/app-client` | `DefaultClientServiceProvider` du modèle | Contrôleur global de toasts (`show` / `close`) |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Plugin client d'authentification | Singleton client navigateur Better Auth |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | Plugin client d'autorisation | Client d'instantané de permissions frontend et d'invalidation temps réel |

## Écrire et enregistrer des services client

### Définir des tokens et implémenter ServiceProvider

Créez un token d'identité objet figé avec `createServiceToken<T>(name)` depuis `@nocobase/service-provider` (l'appeler deux fois avec le même nom produit deux tokens distincts : exportez et réutilisez toujours un seul token).

Dans `ClientApplication`, les constructeurs de providers reçoivent également un second argument optionnel `context` (`{ packageName, source, options }`) permettant de lire les options du plugin :

```ts
// client/services/order-draft-service.ts
import type { ApiClient } from '@nocobase/app-client';
import { createServiceToken } from '@nocobase/service-provider';

export interface OrderDraftSnapshot {
  readonly count: number;
  readonly syncing: boolean;
}

export class OrderDraftService {
  private snapshot: OrderDraftSnapshot = { count: 0, syncing: false };
  private readonly listeners = new Set<() => void>();

  public constructor(private readonly api: ApiClient) {}

  public getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const count = await this.api.repository('orders').count({
        filter: { status: 'draft' },
        signal,
      });
      this.update({ count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  public dispose(): void {
    this.listeners.clear();
  }

  private update(next: OrderDraftSnapshot): void {
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }
}

export const orderDraftServiceToken =
  createServiceToken<OrderDraftService>('app/order-draft-service');
```

Enregistrez le service dans `client/service-provider.ts` (ou enregistrez un provider supplémentaire dans `client/runtime.ts`) :

```ts
// client/service-provider.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import type { ClientServiceProviderContext } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from './services/order-draft-service.js';

export class OrdersClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'app/orders-client';

  public constructor(
    app: ClientApplication,
    private readonly context?: ClientServiceProviderContext,
  ) {
    super(app);
  }

  public override register(): void {
    this.app.container.singleton(orderDraftServiceToken, (resolver) => {
      return new OrderDraftService(resolver.resolve(apiClientToken));
    });
  }

  public override shutdown(): void {
    // Utilisez toujours resolveIfCreated afin que shutdown n'instancie jamais un singleton inutilisé
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

### singleton, instance et contraintes du conteneur

Le conteneur client impose des invariants stricts :

- **`singleton(token, factory)`** : instancie paresseusement au premier `resolve(token)`, met en cache l'instance résolue ainsi que tout échec de fabrique (`state: 'failed'`) et détecte les dépendances circulaires (`A -> B -> A`).
- **`instance(token, value)`** : lie immédiatement un objet existant (utilisé par le modèle par défaut pour `toasterToken`).
- **Aucun doublon de token ni de nom de provider** : enregistrer deux fois le même `ServiceToken` ou deux providers portant le même `name` lève une erreur au démarrage.
- **`app.services` en lecture seule** : préférez transmettre `ServiceResolver` (`has`, `resolve`, `resolveIfCreated`) lorsque les consommateurs ne font que lire des services.

## Consommer des services dans les composants et les tests

### Utiliser useService, useClientApplication et les abonnements d'état

`@nocobase/app-client` exporte quatre hooks liés au conteneur :

- `useService(token)` : résout un token depuis l'instance active de `ClientApplication` ; lève une erreur hors de `AppClientRoot` / `AppClientProviders`.
- `useClientApplication()` : retourne l'instance active de `ClientApplication` (`app.config`, `app.runtime`, `app.services`).
- `useApiClient()` : raccourci résolvant `apiClientToken`.
- `useToaster()` : résout `toasterToken`, avec un repli sûr journalisant dans la console en dehors d'une application ou avant l'enregistrement au lieu de lever une erreur.

Abonnez vos composants à un état de service mutable avec `useSyncExternalStore` de React :

```tsx
import { useEffect, useSyncExternalStore } from 'react';
import { useService } from '@nocobase/app-client';
import { orderDraftServiceToken } from '../services/order-draft-service.js';

export function DraftOrdersBadge() {
  const drafts = useService(orderDraftServiceToken);
  const { count } = useSyncExternalStore(drafts.subscribe, drafts.getSnapshot);

  useEffect(() => {
    const controller = new AbortController();
    void drafts.refreshCount(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [drafts]);

  return <span>{count}</span>;
}
```

### Annulation des requêtes et tests unitaires avec AppClientProviders

- **Annulation au démontage** : acceptez un `AbortSignal` optionnel sur les méthodes asynchrones de service et déclenchez `abort()` dans le nettoyage du composant. Pour les formulaires d'écriture soumis par l'utilisateur, combinez les appels de service avec `useSubmission` dans [Requêtes API](api-requests.md) afin d'imposer des clés d'idempotence et d'empêcher les doubles soumissions.
- **Montage en test unitaire** : les points d'entrée navigateur rendent `<AppClientRoot app={app} />` (qui détient `<BrowserRouter basename>`). Dans vos tests Vitest / Testing Library, enveloppez `<AppClientProviders app={app}>` dans votre propre `<MemoryRouter>` et appelez `await app.shutdown()` dans `afterEach`.

## Configuration client et configuration publique publiée par le serveur

Le code navigateur accède à deux espaces de noms de configuration strictement séparés via `app.config` : `app.config.get(path)` lit les valeurs par défaut de `client/config/index.ts` fusionnées sous les surcharges serveur `client.*`, tandis que `app.config.public.get(path)` lit les valeurs en lecture seule explicitement publiées par les listes autorisées `public` du serveur (mélanger les deux lève une erreur ou émet un avertissement en développement).

Pour l'organisation du répertoire `client/config/`, la déclaration de sections client personnalisées, les garde-fous du double canal et l'augmentation de module `PublicAppConfig`, voir [Client > Configuration](configuration.md).

## Cycle de vie au démarrage et couches de React Providers

### Ordre de démarrage en cinq étapes et moment de l'arrêt

Le point d'entrée navigateur (`client/index.tsx`) exécute `resolveAppRuntime(appRuntime)` -> `createApp(runtime)` -> `await app.start()` -> `root.render(<AppClientRoot app={app} />)`, en affichant `<AppStartupError>` et en effectuant le nettoyage en cas d'échec.

Les providers s'enregistrent dans un ordre fixe : `CoreClientServiceProvider` (en premier) -> `client/service-provider.ts` de l'application -> `serviceProviders` des plugins dans l'ordre de `client/plugins.ts`. `app.start()` s'exécute exactement dans cette séquence :

1. `register()` (enregistrement synchrone des tokens)
2. `await boot()` (initialisation asynchrone et câblage inter-plugins)
3. Gel de `renderConfig` (`createRenderConfig(this)`) et exécution de `await runtime.validate?.(this)`
4. `await start()` (démarrage des écouteurs d'exécution, tels que la synchronisation de la locale du document par `CoreClientServiceProvider`)
5. `await ready()` (tâches finales de mise en disponibilité ; fait passer l'état à `'started'` ; lire `app.renderConfig` avant cette étape lève une erreur)

Tout échec fait passer l'état à `'failed'` et exécute `shutdown()` en ordre inverse sur les providers initialisés (en ignorant `'new'` et `'shutdown'`, et en regroupant plusieurs erreurs dans un `AggregateError`). Notez que **la fermeture d'un onglet du navigateur n'invoque pas `app.shutdown()`** : `shutdown()` s'exécute lors d'un rollback de démarrage, du démontage en test ou du démontage d'une application embarquée.

### Trois couches de React Providers et placement de QueryClient

`<AppClientProviders>` monte les providers dans un ordre fixe de l'extérieur vers l'intérieur :

1. `<ClientApplicationContext.Provider>` et `<NavigationGuardProvider>`
2. Providers externes fixes du modèle (`AppI18nProvider`, `AppSidebarPreferenceProvider`)
3. `reactProviders` triés par couche :
   - **Couche `'root'`** : réservée à `client/react-providers.ts` de l'application (ex. `theme`)
   - **Couche `'application'`** : réservée à `client/react-providers.ts` de l'application (couche par défaut, ex. `toaster`)
   - **Couche `'extension'`** : réservée aux plugins client (ex. `authentication` -> `authorization`)
4. **`<RoutesQueryClientProvider>` (couche la plus interne)** enveloppant `<AppRouter>`

Trois règles strictes régissent `reactProviders` :

- **Propriété stricte des couches** : déclarer `layer: 'extension'` dans le code applicatif ou `layer: 'root' | 'application'` dans un plugin lève une erreur au démarrage.
- **Ordre topologique intra-couche** : `before` et `after` exigent des identifiants qualifiés par le nom du paquet (`<packageName>:<name>`), ne peuvent pas référencer des providers d'une autre couche et rejettent les cycles.
- **`QueryClient` au niveau le plus interne** : comme `<RoutesQueryClientProvider>` enveloppe les routes à l'intérieur de tous les `reactProviders`, **les React Providers ne peuvent pas lire le cache TanStack Query des routes**. Partagez l'état inter-routes au moyen de services client ou de composants montés à l'intérieur des routes.

## Documentation associée

- Conteneur d’injection de dépendances et cycle de vie `ServiceProvider` côté serveur : [Serveur › Services et conteneur](../server/services-and-container.md)
- Déclarer les pages applicatives, routes imbriquées et menus de navigation : [Pages et menus](pages-and-menus.md)
- Machine à états du conteneur, identité des tokens et barrières de démarrage : [Conteneur d'injection de dépendances](../../framework/dependency-injection.md), [Cycle de vie du démarrage](../../framework/startup-lifecycle.md)
- Index des service tokens intégrés côté client et serveur : [Service tokens](../../reference/service-tokens.md)
