---
title: Services et conteneur
metaDescription: "Maîtrisez les services métier côté client et l'injection de dépendances dans NocoBase 3 étape par étape : quatre concepts clés, créer et abonner votre premier service client en quatre étapes, tokens et hooks intégrés, ordre d'enregistrement et cycle de vie, réutilisation hors React et tests."
---

Placer un état partagé entre pages, du polling ou des abonnements temps réel directement dans des composants React complique vite la synchronisation entre vues. Accrocher des objets à des variables globales de module empêche d'accéder à l'`ApiClient`, à la configuration et aux services de plugins assemblés à l'exécution, provoque des contaminations entre tests et prive l'application d'un nettoyage ordonné lors d'un rollback de démarrage ou d'un démontage.

Toute logique frontend n'a pas vocation à entrer dans le conteneur de services :

- **Fonctions utilitaires pures** (formatage, validation sans état) : un simple `export` TypeScript suffit.
- **Chargement et mise en cache des données serveur** : privilégiez TanStack Query (voir [Requêtes API](api-requests.md)).
- **Contextes UI et wrappers globaux dans l'arbre React** (thèmes, hôte de toasts) : utilisez `client/react-providers.ts` (voir [Composants frontend › React Providers globaux](components.md#react-providers-globaux)).

Lorsqu'une capacité dépend de `apiClientToken`, de `realtimeClientToken` ou d'autres services de plugins, partage un état mutable et des opérations sur plusieurs pages, ou gère des ressources de longue durée entre démarrage et arrêt, encapsulez-la dans un service client géré par `@nocobase/service-provider`. Chaque `ClientApplication` maintient en dehors de l'arbre React un `ServiceContainer` singleton paresseux indépendant, que les composants consomment à la demande via des React Hooks.

> [!TIP]
> Cette page porte sur le développement pratique d'applications client. Pour approfondir la machine à quatre états du conteneur, la séparation d'identité des tokens entre paquets et l'ordre de démarrage des trois runtimes, voir [Conteneur d'injection de dépendances](../../framework/dependency-injection.md) et [Cycle de vie du démarrage](../../framework/startup-lifecycle.md).

## Quatre concepts clés

Avant d'écrire du code, clarifiez le rôle de chaque concept côté client :

| Concept | Rôle | Forme habituelle |
| --- | --- | --- |
| **Service (service client)** | Classe TypeScript standard encapsulant des opérations multi-vues, un état externe ou des ressources durables | `class OrderDraftService { ... }` |
| **ServiceToken** | Clé fortement typée comparée par référence d'objet, qui préserve intégralement les types | `createServiceToken<OrderDraftService>('app/order-draft-service')` |
| **ServiceContainer** | Registre singleton à portée applicative gérant instances et résolution de dépendances (vue en lecture seule : `app.services`) | `container.singleton(...)` / `app.services.resolve(...)` |
| **ServiceProvider** | Enregistre les services dans le conteneur hors de l'arbre React et s'intègre au cycle de démarrage/arrêt | `class OrdersClientProvider extends ServiceProvider<ClientApplication>` |

La chaîne complète tient en quatre étapes : **définir le Service et le Token -> enregistrer dans `register()` du Provider -> ajouter le Provider à `client/service-provider.ts` -> résoudre et s'abonner via `useService(token)` dans les composants**.

## Démarrage rapide : créer et appeler votre premier service client

L'exemple minimal ci-dessous met en place un service client complet qui partage le nombre de commandes en brouillon entre pages, charge au montage et annule les requêtes en cours au démontage.

### Étape 1 : écrire la classe de service et son token

Créez `client/services/order-draft-service.ts`, injectez les dépendances (comme `ApiClient`) via le constructeur et exportez le `ServiceToken` correspondant depuis le même module :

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

  constructor(private readonly api: ApiClient) {}

  getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const response = await this.api.request<{ data: { count: number } }>({
        path: '/orders/draft-summary',
        signal,
      });
      this.update({ count: response.data.count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  dispose(): void {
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

### Étape 2 : enregistrer le service dans un ServiceProvider

Créez `client/providers/orders.ts`, enregistrez `OrderDraftService` en singleton paresseux dans la méthode synchrone `register()` (le paramètre `resolver` de la fabrique est une vue en lecture seule pour résoudre d'autres tokens intégrés ou métier) et libérez vos ressources dans `shutdown()` :

```ts
// client/providers/orders.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../services/order-draft-service.js';

export default class OrdersClientProvider extends ServiceProvider<ClientApplication> {
  readonly name = 'app/orders-client';

  override register(): void {
    this.app.container.singleton(
      orderDraftServiceToken,
      (resolver) => new OrderDraftService(resolver.resolve(apiClientToken)),
    );
  }

  override shutdown(): void {
    // Utiliser resolveIfCreated afin que l'arrêt n'instancie jamais un singleton paresseux inutilisé
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

Chaque `name` de Provider doit être unique dans l'application, faute de quoi l'enregistrement lève une erreur. Lorsque des services dépendent les uns des autres, appelez simplement `resolver.resolve(otherToken)` dans la fabrique. Dans un plugin autonome, vous pouvez également lire les options du plugin via le second paramètre `context` du constructeur (voir [Extensions client](../../plugins/extensions/client.md)).

### Étape 3 : ajouter le Provider à la liste de l'application

Ajoutez `OrdersClientProvider` au tableau exporté par défaut dans `client/service-provider.ts` (`client/runtime.ts` importe déjà cet export par défaut, inutile de modifier `runtime.ts`) :

```ts
// client/service-provider.ts
import { ClientApplication, toasterToken } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { createToaster } from './lib/toaster.js';
import OrdersClientProvider from './providers/orders.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  readonly name = '@nocobase/app-template-default/client';
  // ... conserver l'implémentation register / boot / shutdown d'origine du modèle
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
  OrdersClientProvider,
];

export default serviceProviders;
```

> [!IMPORTANT]
> Conservez toujours le `DefaultClientServiceProvider` fourni par le modèle lorsque vous ajoutez des Providers personnalisés : il enregistre `toasterToken` (qui alimente `useToaster()` dans toute l'application) et synchronise `document.title` au démarrage. Le supprimer désactive les notifications toast globales.

### Étape 4 : résoudre le service et s'abonner dans un composant

Appelez `useService(orderDraftServiceToken)` dans une page ou un composant partagé pour obtenir le singleton, puis abonnez-vous aux mises à jour avec `useSyncExternalStore` de React :

```tsx
// client/components/draft-orders-badge.tsx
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

`useService()` renvoie de manière synchrone la référence du service depuis le conteneur ; il n'observe pas ses propriétés internes et ne déclenche aucun re-rendu. Tout état mutable pilotant l'interface doit passer par `useSyncExternalStore`.

## Tokens intégrés fréquents et pièges du cycle de vie

### Tokens client intégrés et hooks d'accès

Utilisez ces tokens intégrés dans les fabriques de `ServiceProvider`, les services métier ou les composants (index complet dans [Service tokens](../../reference/service-tokens.md)) :

| Token | Chemin d'import | Rôle et hook raccourci |
| --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | Client HTTP, streaming et Repository distant ; ajoute `Accept-Language` automatiquement (`useApiClient()` dans les composants) |
| `realtimeClientToken` | `@nocobase/app-client` | Client WebSocket temps réel à connexion paresseuse, fermé automatiquement à l'arrêt (préférez les hooks de [Abonnements temps réel](realtime.md) pour actualiser les pages) |
| `toasterToken` | `@nocobase/app-client` | Service global de notifications toast (`useToaster()` dans les composants, `resolveToaster(app.services)` hors React) |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Singleton navigateur Better Auth (préférez `useAuthentication()` dans les composants) |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | Client d'instantané de permissions et de contrôle d'accès (préférez `useCan()` dans les composants) |

`@nocobase/app-client` exporte les utilitaires d'accès suivants :

- **`useService(token)`** : résout un token depuis la `ClientApplication` courante ; lève une erreur en dehors de `<AppClientRoot>` / `<AppClientProviders>`.
- **`useClientApplication()`** : renvoie l'instance `ClientApplication` courante pour accéder à `app.services` en lecture seule, à `app.runtime` ou à la configuration à double canal `app.config` (voir [Client › Configuration](configuration.md) pour la séparation entre `app.config.get()` et `app.config.public.get()`).
- **`useApiClient()`** : raccourci pour `useService(apiClientToken)`.
- **`useToaster()` et `resolveToaster(app.services)`** : respectivement pour les composants React et le code service hors React ; si `toasterToken` n'est pas enregistré ou lors d'un appel hors de l'arbre applicatif, tous deux basculent vers la console sans lever d'exception.

### Cycle de vie client et pièges liés à l'ordre d'enregistrement

Lors de `ClientApplication.start()`, les Providers franchissent les barrières de phase dans l'ordre `register()` -> `boot()` -> *(gel de `renderConfig` et exécution de `runtime.validate`)* -> `start()` -> `ready()`, puis la main est passée à `<AppClientRoot app={app} />` une fois l'état `'started'` atteint (machine à états complète et rollback dans [Cycle de vie du démarrage](../../framework/startup-lifecycle.md) et [Conteneur d'injection de dépendances](../../framework/dependency-injection.md)). Évitez quatre pièges spécifiques au client :

- **Les Providers de l'application s'enregistrent avant les plugins (à l'inverse du serveur)** : l'ordre côté client est cœur du framework -> application `client/service-provider.ts` -> plugins `client/plugins.ts` (permettant au `toasterToken` du modèle d'être prêt avant le boot des plugins). Comme tous les `register()` se terminent avant le premier `boot()`, une fabrique `singleton()` paresseuse de l'application peut résoudre un token de plugin. En revanche, **`boot()` de l'application s'exécute avant `boot()` des plugins** : toute logique dépendant d'abonnements ou d'états initialisés dans le `boot()` d'un plugin doit aller dans `start()`, `ready()` ou au premier appel métier.
- **`register()` reste strictement synchrone et les tokens correspondent par référence** : n'appelez que `singleton()` ou `instance()` dans `register()`, sans réseau ni traitement asynchrone. Exportez et réutilisez toujours le même objet token depuis un module unique (deux appels `createServiceToken('meme-nom')` produisent deux objets distincts). Les liaisons dupliquées et dépendances circulaires échouent immédiatement, et une exception de fabrique reste mise en cache comme liaison en échec.
- **Fermer un onglet navigateur ne déclenche pas `shutdown()`** : `shutdown()` ne s'exécute dans l'ordre inverse d'enregistrement que lors d'un rollback de démarrage, du nettoyage des tests unitaires et du démontage embarqué. Gardez `shutdown()` idempotent, utilisez `resolveIfCreated()` pour éviter d'instancier un singleton paresseux lors du nettoyage et ne libérez que vos propres ressources — ne fermez jamais un service partagé du framework comme `realtimeClientToken`.
- **Les singletons du conteneur ne se réinitialisent pas au changement de compte** : contrairement aux caches TanStack Query des routes, qui se remontent et se vident lors d'un changement de session, les services du conteneur vivent aussi longtemps que la page. Si un service met en cache des données ou abonnements liés à l'utilisateur courant, réinitialisez-les explicitement à la déconnexion ou au changement de session.

## Bonnes pratiques et tests

### Frontière de responsabilité entre services et composants

Conservez l'**état partagé entre vues et les opérations réutilisables** dans les services client, et le **rendu ainsi que le cycle d'interaction** dans les composants :

| Couche | Responsable de | Non responsable de |
| --- | --- | --- |
| **Composants (pages et composants UI)** | Rendu de l'interface, événements utilisateur, création et annulation d'`AbortController`, soumission et retour utilisateur avec `useSubmission` et `useToaster` | Dupliquer la synchronisation d'état entre pages, stocker des singletons ou connexions partagés au niveau module |
| **Services client** | État partagé entre pages et orchestration d'opérations, appels `ApiClient` / `RealtimeClient`, gestion des abonnements et libération des ressources | Brouillons de formulaire locaux à un composant, manipulation directe du DOM ou couplage à une mise en page précise |

### Abonnements, annulation de requêtes et réutilisation hors React

- **Gardez les instantanés de `useSyncExternalStore` stables par référence** : `getSnapshot()` doit renvoyer exactement la même référence d'objet tant que l'état n'a pas changé, et ne créer un nouvel objet qu'à la mise à jour (ex. `this.snapshot = next`). Renvoyer un nouvel objet littéral à chaque appel (`() => ({ count: this.count })`) provoque une boucle infinie de re-rendus React.
- **Acceptez un `AbortSignal` optionnel sur les lectures asynchrones** : le composant appelant peut ainsi annuler les requêtes obsolètes dans le nettoyage de `useEffect` ou lors d'un nouvel appel. Pour les écritures de formulaire, associez `useSubmission` (voir [Requêtes API](api-requests.md)) afin de gérer clés d'idempotence et délais d'expiration.
- **Réutilisez services du conteneur et toasts hors React** : dans un autre service client ou hook de `ServiceProvider`, résolvez les dépendances via `app.services` ou le constructeur, et utilisez `resolveToaster(app.services)` avec `errorToastOptions(error)` pour conserver le `requestId` serveur :

```ts
import { errorToastOptions, resolveToaster } from '@nocobase/app-client';

const toaster = resolveToaster(this.app.services);

try {
  await orderDrafts.refreshCount();
} catch (error) {
  toaster.show({
    type: 'error',
    title: 'Échec de l’actualisation des commandes en brouillon',
    ...errorToastOptions(error),
  });
}
```

### Injecter des services dans les tests unitaires et de composants

Comme le conteneur refuse les doublons pour un même token, injectez vos doublures de test à l'assemblage selon trois niveaux (guide complet dans [Tests](../testing.md)) :

- **Tests unitaires purs de service** : contournez le conteneur et passez des doublures minimales directement à `new OrderDraftService(fakeApi)` pour tester transitions d'état, annulation et erreurs.
- **Tests d'intégration de composants et du conteneur (recommandé)** : utilisez `renderWithApp()` et `answerApi()` depuis `@nocobase/app-testing/client`. L'utilitaire démarre une `ClientApplication` de test avec `<MemoryRouter>`, `<AppClientProviders>`, `TestToaster` (inspectable via `view.toasts()`) et un `app.shutdown()` automatique en fin de test ; utilisez le callback `services` pour enregistrer votre service ou des doublures au démarrage :

```tsx
// tests/client/draft-orders-badge.test.tsx
import { apiClientToken } from '@nocobase/app-client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DraftOrdersBadge } from '../../client/components/draft-orders-badge.js';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../../client/services/order-draft-service.js';

describe('DraftOrdersBadge', () => {
  it('renders draft order count from client service', async () => {
    await renderWithApp(<DraftOrdersBadge />, {
      services: (app) => {
        app.container.singleton(
          orderDraftServiceToken,
          (resolver) =>
            new OrderDraftService(resolver.resolve(apiClientToken)),
        );
      },
      fetch: answerApi((call) => {
        if (call.method === 'GET' && call.path === 'orders/draft-summary') {
          return { data: { count: 3 } };
        }
        throw new Error(`Unexpected request: ${call.method} ${call.path}`);
      }),
    });

    expect(await screen.findByText('3')).toBeVisible();
  });
});
```

- **Tests d'assemblage runtime personnalisé** : uniquement pour tester le fichier `client/runtime.ts` complet ou un `createRenderConfig` personnalisé, exécutez manuellement `resolveAppRuntime()` -> `createApp()` -> `await app.start()`, enveloppez `<AppClientProviders app={app}>` dans `<MemoryRouter>` (`<AppClientRoot>` intègre déjà `<BrowserRouter>`) et appelez `await app.shutdown()` lors du nettoyage.

## Documentation associée

- Machine à états du conteneur, identité des tokens et doublures de test : [Conteneur d'injection de dépendances](../../framework/dependency-injection.md)
- Barrières de phase `ServiceProvider` et ordre de démarrage des trois runtimes : [Cycle de vie du démarrage](../../framework/startup-lifecycle.md)
- Index complet des tokens du framework et des plugins officiels : [Service tokens](../../reference/service-tokens.md)
- Enregistrement des services côté serveur et réutilisation multi-entrées : [Serveur › Services et conteneur](../server/services-and-container.md)
- Wrappers React Context globaux et contraintes de couches : [Composants frontend › React Providers globaux](components.md#react-providers-globaux), [Assemblage des plugins](../../framework/plugin-assembly.md)
- Configuration navigateur à double canal, requêtes API et tests frontend : [Client › Configuration](configuration.md), [Requêtes API](api-requests.md), [Tests](../testing.md)
