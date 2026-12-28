---
title: Cycle de vie du démarrage
metaDescription: "Exploration détaillée du cycle de vie en cinq phases des ServiceProvider et des barrières de phase globales dans NocoBase 3, des séquences de démarrage des runtimes serveur, client et CLI, des slots hôtes, du retour arrière en cas d'échec et de l'arrêt gracieux."
---

NocoBase 3 découpe une application en trois runtimes selon l'environnement d'exécution — serveur, client et CLI — et sépare nettement l'assemblage des services, le démarrage applicatif et l'écoute sur le port de l'hôte. Le serveur et le client partagent le même modèle à barrières de phase fourni par `@nocobase/service-provider`, ce qui permet d'exécuter exactement la même instance `Application` dans un processus autonome, au sein d'un hôte managé, depuis des commandes CLI ou dans des environnements de test sans ouverture de port.

> [!TIP]
> Cette page s'adresse aux développeurs qui souhaitent comprendre les mécanismes internes de démarrage et d'arrêt, diagnostiquer l'ordre d'initialisation ou écrire des `ServiceProvider` personnalisés. Pour des guides pratiques sur l'écriture de services applicatifs, consultez [Services serveur et conteneur](../app/server/services-and-container.md) et [Services client et conteneur](../app/client/services-and-container.md). Pour la machine à états du conteneur et les règles d'identité des tokens, consultez [Conteneur d'injection de dépendances](dependency-injection.md). Pour l'hébergement multi-application dans un même processus, consultez [Architecture App Host](app-host.md).

## Cycle de vie des `ServiceProvider` et barrières de phase

Un `ServiceProvider` intègre l'enregistrement des services et la gestion du cycle de vie des ressources dans l'application via cinq méthodes standard (`register`, `boot`, `start`, `ready`, `shutdown`). `ServiceProviderRegistry` applique une **barrière de phase globale** sur l'ensemble des providers enregistrés :

- **Passage à la phase suivante uniquement après validation par tous les providers** : le registre exécute la phase courante sur **chaque** provider dans l'ordre d'enregistrement avant de passer à la phase suivante, plutôt que d'enchaîner les quatre méthodes de démarrage sur un seul provider avant de traiter le suivant ;
- **Gel du registre dès le début du démarrage** : une fois entré dans `registerAll()`, il n'est plus possible d'ajouter dynamiquement de nouveaux providers, et les noms de provider en doublon sont rejetés ;
- **Arrêt et retour arrière en ordre inverse** : les services métier enregistrés en dernier s'arrêtent toujours avant l'infrastructure dont ils dépendent (telle que la base de données ou le store de configuration), en ignorant les entrées encore à l'état `new` ou déjà à l'état `shutdown`.

::figure service-provider-lifecycle | Cycle de vie des ServiceProvider et barrières de phase globales dans NocoBase 3

Les responsabilités et limites des cinq hooks de cycle de vie sont les suivantes :

| Hook | Mode d'exécution | Moment | Responsabilités principales | Limites strictes |
| --- | --- | --- | --- | --- |
| `register()` | Synchrone | Première phase du démarrage | Lier des services via `instance()` / `singleton()` et enregistrer des points d'extension tels que les stores de configuration ou les notifiers | Aucune E/S asynchrone ; ne jamais lire prématurément les sections de configuration modifiables côté serveur |
| `boot()` | Asynchrone | Après la fin de tous les appels `register()` | Résoudre les dépendances, ouvrir des connexions externes, lire la configuration effective complète, enregistrer des gestionnaires de queue ou s'abonner aux événements de configuration et métier | Côté serveur, `database` et l'attachement du store de configuration s'exécutent d'abord avant les providers métier |
| `start()` | Asynchrone | Après la fin des slots hôtes (assemblage des routes ou gel de la configuration de rendu) | Démarrer les consommateurs de queues, les planificateurs, les écouteurs persistants et la synchronisation de la langue du document côté client | Tous les services ont terminé `boot()` et les routes ou la configuration de rendu sont figées |
| `ready()` | Asynchrone | Après la fin de tous les appels `start()` | Exécuter les hooks post-démarrage et la finalisation qui exigent que tous les services soient démarrés | Signale uniquement la disponibilité interne de l'application, et non l'écoute sur les ports réseau externes |
| `shutdown()` | Asynchrone inversé | Arrêt gracieux ou retour arrière automatique après échec au démarrage | Arrêter les timers, désabonner les écouteurs et fermer les connexions privées créées par ce provider | Utiliser `resolveIfCreated()` pour éviter d'instancier lors de l'arrêt, ne fermer que les ressources détenues en propre, tolérer une initialisation partielle et ne jamais masquer les erreurs |

Entre `bootAll()` et `startAll()`, chaque runtime insère son propre **slot hôte** : le serveur assemble les middlewares HTTP et l'arbre des routes, tandis que le client fige sa configuration de rendu et exécute la validation à l'exécution, verrouillant ainsi les contrats applicatifs avant le lancement des workers d'arrière-plan ou du rendu initial.

## Trois runtimes et séquence de démarrage

Chaque runtime adopte un modèle de processus et une stratégie de démarrage distincts tout en maintenant une isolation stricte entre le processus serveur et le navigateur (chaque runtime possède un conteneur indépendant ; les objets en mémoire ne sont jamais partagés sur le réseau) :

| Runtime | Paquet principal et classe d'entrée | Environnement hôte | Mode de démarrage et responsabilités |
| --- | --- | --- | --- |
| Serveur | `@nocobase/app-server` (`Application`) | Processus Node.js | Exécute les garde-fous de démarrage, `bootAll` en deux étapes (base de données puis store de configuration), l'assemblage des routes, le démarrage des services d'arrière-plan et la génération tolérante aux pannes des données d'exemple |
| Client | `@nocobase/app-client` (`ClientApplication`) | Page navigateur | Analyse la configuration initiale injectée, démarre les services via une machine à états, fige la configuration de rendu puis passe la main à React pour monter la racine |
| CLI | `@nocobase/app-cli` (`AppCommand`) | Processus terminal | Localise la racine de l'application, filtre l'arbre des commandes selon l'environnement d'exécution et ne crée une instance serveur `Application` de manière paresseuse que lorsqu'une commande appelle explicitement `withApp()` |

::figure startup-lifecycle | Chronologie de démarrage serveur et frontières des trois runtimes dans NocoBase 3

### Serveur : assemblage en couches, démarrage en cinq étapes et frontières d'hôte

Le serveur découpe son pipeline d'exécution en trois couches : **assemblage du runtime** → **démarrage interne de l'application** → **écoute sur le port hôte**.

1. **Assemblage du runtime** : `server/runtime.ts` appelle `defineAppRuntime()` pour déclarer la configuration, les plugins, les providers applicatifs, les routes et les surcharges ; `resolveAppRuntime()` résout les chemins, les variables d'environnement et les sources de déploiement en un contexte de runtime ; `createApp()` instancie `Application` (dont le constructeur préenregistre les providers intégrés du framework pour la fabrique d'envoi de mail, le store et le notifier de configuration, le routeur racine et le transport temps réel par défaut) et collecte les contributions des plugins et de l'application ; enfin, `startApplicationInScope(scope, app)` enregistre un disposer dédupliqué `app.shutdown()` sur le scope hôte avant d'appeler `await app.start()`.
2. **Démarrage interne de l'application (cinq étapes clés)** : le premier appel à `app.start()` mémorise `startPromise` et progresse strictement à travers ces cinq étapes :

| Étape | Actions principales | Justification et contraintes |
| --- | --- | --- |
| 1. Garde-fous de démarrage | `validateConfig({ storeIndependent })` et `enterRunningApplication(paths)` | Lorsqu'un store de configuration est pris en charge, valide d'abord uniquement les règles `bootstrap` (une erreur `error` bloque immédiatement le démarrage ; les avertissements sont différés). Vérifie `config.raw()` pour détecter les sections `drive` ou `database` sans déclencher de lecture prématurée ; si elles sont présentes, acquiert un verrou de stockage partagé et lève immédiatement `RESTORE_IN_PROGRESS` lorsqu'une restauration de sauvegarde est en cours |
| 2. Enregistrement synchrone | `registerProviders()` | Appelle `providerRegistry.registerAll()` pour figer le registre ; lorsque le gestionnaire WebSocket par défaut est utilisé avec un routeur racine lié, enregistre de façon synchrone les routes temps réel. Lorsqu'aucun store de configuration n'est configuré, exécute immédiatement `registerLocales()` ensuite |
| 3. `bootAll` en deux temps | `bootAll({ first: '@nocobase/app-server/database', afterFirst })` | Comme le store de configuration par défaut réside dans la base de données de l'application, le provider de base de données doit exécuter `boot` en premier pour établir les connexions et appliquer les migrations. Ensuite, `afterFirst` exécute `attachConfigStore()` (attachement du store et validation complète de la configuration) suivi de `registerLocales()` (verrouillage de la langue par défaut). Enfin, tous les autres providers exécutent `boot()` dans l'ordre et les avertissements de configuration différés sont journalisés (voir [Chargement de la configuration](configuration-loading.md) pour le chargement en deux phases) |
| 4. Slot d'assemblage des routes | `registerRoutes()` | Planifié après `boot()` et avant `start()` afin que les fabriques de routes puissent lire sans risque les services initialisés et la configuration complète, tout en figeant la table de routage avant l'arrivée des tâches d'arrière-plan ou du trafic. Applique la détection des routes en doublon et la planification des surcharges avant le montage, et monte `/api` (incluant `/swagger` et `/cli`) avant les routes racine pour qu'un catch-all SPA n'absorbe jamais les chemins API inconnus. Voir [Assemblage des plugins](plugin-assembly.md) et [Spécification de l'API HTTP](../reference/http-api.md) pour les détails sur les middlewares et les surcharges |
| 5. Démarrage, disponibilité et données d'exemple | `startAll()` → `readyAll()` → vérification des abonnements → `buildSampleData()` | Démarre les queues, les planificateurs et les écouteurs d'événements, vérifie les avertissements de configuration lorsqu'un abonnement aux mises à jour à chaud est déclaré sans écouteur enregistré, puis génère les données d'exemple via `sampleDataToken`. Les échecs de génération des données d'exemple se contentent de journaliser une erreur sans jamais bloquer le démarrage ; l'opération peut être relancée plus tard avec `nocobase db sample` |

3. **Points d'entrée des requêtes et frontière d'écoute hôte** : `Application` expose des points d'entrée indépendants de l'hôte, `app.fetch` et `app.websocket`, qui exécutent automatiquement `await this.start()` avant de distribuer les requêtes. Comme tous deux partagent la même `startPromise` mémorisée, les requêtes précoces concurrentes attendent le règlement de cette même passe de démarrage. `Application` n'ouvre aucun port TCP et n'enregistre aucun écouteur de signaux OS : la liaison de port, les serveurs HTTP, les mises à niveau WebSocket et la gestion de processus relèvent entièrement de l'hôte (tel que le processus autonome `server/standalone.ts` ou l'hébergement managé `@nocobase/app-host` ; voir [Architecture App Host](app-host.md) et [Vue d'ensemble du déploiement en production](../../manual/operations/deployment/overview.md)).

### Client : machine à états, gel de configuration et frontière de rendu React

Dans le navigateur, le client analyse la configuration injectée de manière contrôlée, démarre les services front-end et fige la configuration de rendu, ne passant le relais à React qu'une fois toutes les étapes parvenues à l'état `started` :

1. **Analyse de la configuration initiale injectée** : `resolveAppRuntime()` lit les charges utiles shell (`config`) et de liste autorisée publique (`public`) depuis `<script id="nocobase-runtime-config" type="application/json">` dans le DOM (mises en cache par élément DOM pour éviter les analyses répétées), construit `AppClientConfig` et `I18nRuntime`, puis fusionne les providers, routes et extensions UI de l'application et des plugins.
2. **Machine à six états et gel de configuration** : `ClientApplication` préenregistre son provider central intégré (fournissant `apiClientToken`, `realtimeClientToken`, la synchronisation de la langue du document et la fermeture des connexions à l'arrêt) et suit six états : `created`, `starting`, `started`, `failed`, `shutting-down` et `shutdown`. L'appel à `app.start()` exécute `registerAll()` → `bootAll()` → `Object.freeze(createRenderConfig(this))` → `runtime.validate?.(this)` → `startAll()` → `readyAll()`, puis passe à `started`. Tout accès à `app.renderConfig` avant l'état `started` lève immédiatement une exception.
3. **Frontière de montage React et routeurs de test** : le point d'entrée front-end attend le succès de `await app.start()` avant de monter `<AppClientRoot app={app} />` ; si le démarrage ou le montage lève une erreur, il arrête l'application et affiche la page d'erreur. À l'intérieur de `AppClientRoot`, l'arborescence imbrique `BrowserRouter` → `AppClientProviders` (regroupant `ClientApplicationContext`, `NavigationGuardProvider`, les `reactProviders` ordonnés et un `QueryClient` isolé) → l'arbre des routes. Comme `AppClientRoot` inclut déjà `BrowserRouter`, les tests qui fournissent leur propre routeur (comme `MemoryRouter`) doivent monter directement `AppClientProviders`. Consultez [Pages et menus](../app/client/pages-and-menus.md) et [Tests](../plugins/delivery/testing.md) pour les déclarations de pages et les utilitaires de test client.

### CLI : détection de la racine, filtrage des commandes et démarrage paresseux

`@nocobase/app-cli` agrège les commandes intégrées, applicatives et de plugins dans un arbre de commandes unique avec un objectif de conception fondamental : **ne jamais payer le coût d'un démarrage complet du serveur lorsqu'une commande n'en a pas besoin**.

- **Détection de la racine et filtrage des commandes** : `runAppCli()` localise le répertoire cible par ordre de priorité — `options.root` (les artefacts compilés se localisent eux-mêmes sans CLI globale ni `pnpm`) > `NOCOBASE_APP_ROOT` (désigne explicitement le répertoire de l'application tout en préservant le `cwd` de l'appelant pour que les chemins relatifs des options restent résolus correctement) > remontée depuis `process.cwd()` jusqu'au `package.json` le plus proche — puis le classe selon son champ `nocobase` :

| Condition de détection | Type d'emplacement (`AppLocationKind`) | Périmètre de commandes chargé |
| --- | --- | --- |
| `nocobase.buildTarget` présent | `deployment` (artefact compilé `dist/`) | Charge uniquement les commandes d'exécution et les `commands` d'exécution des plugins ; exclut automatiquement les sujets de développement et les commandes dev des plugins |
| `nocobase.templateKind` présent | `source` (espace de travail source) | Charge à la fois les commandes d'exécution, les commandes de développement et les commandes dev des plugins |
| Aucun des deux présent | `none` (hors d'une application) | Exclut les sujets exigeant un contexte applicatif, en ne conservant que les commandes autonomes ou celles acceptant une cible explicite |

- **Initialisation paresseuse en trois paliers via `AppCommand.withApp()`** : la découverte des commandes, leur listage, `--help` et la lecture de `this.rootDir` n'entraînent aucun coût d'initialisation et n'instancient jamais `Application` ni n'ouvrent de connexion à la base de données (les modules de commande doivent donc éviter tout effet de bord réseau ou base de données au niveau racine du module). Les commandes ayant besoin de l'application appellent `this.withApp(async ({ app, env }) => ...)` pour créer paresseusement une instance `Application` **non démarrée** :
  - Lecture simple de configuration ou résolution de services légers : appelez `app.registerProviders()`, en ajoutant `app.attachConfigStore()` pour lire depuis une base de données déjà migrée ;
  - Besoin du cycle de vie complet ou des services d'arrière-plan : appelez `await app.start()`.
- **Nettoyage automatique et protection contre les erreurs** : que le callback réussisse ou échoue, `withApp()` exécute toujours `app.shutdown()` (y compris sur les instances partiellement construites laissées par un échec en cours de création) suivi de `runtime.scope.destroy()`. Les erreurs survenant pendant le nettoyage sont journalisées en avertissement via `onCleanupFailure`, afin qu'elles ne transforment jamais une commande réussie en échec et ne masquent jamais l'erreur métier d'origine. Consultez [Écrire des commandes applicatives](../app/cli/app-commands.md), [Extensions CLI](../plugins/extensions/cli.md) et [Référence CLI](../reference/cli.md) pour la rédaction et la liste des commandes.

## Retour arrière en cas d'échec, libération du scope et arrêt gracieux

Lorsqu'un démarrage échoue en cours de route ou que l'hôte reçoit un signal d'arrêt, le registre, le scope hôte et l'instance d'application se coordonnent pour libérer les ressources allouées en ordre inverse.

### Retour arrière automatique dans `ServiceProviderRegistry.shutdownAfterFailure`

- **Retour arrière des phases asynchrones côté serveur** : dans `ServiceProviderRegistry`, dès que `bootAll()` (y compris le provider `first`, le callback `afterFirst` ou tout autre provider restant), `startAll()` ou `readyAll()` lève une erreur, le registre marque à la fois l'entrée en échec et lui-même à l'état `failed`, puis appelle `shutdownAfterFailure(startupError)` pour exécuter `shutdown()` en ordre inverse, en ignorant les entrées encore en `new` ou déjà en `shutdown`. Si le retour arrière échoue lui aussi, une `AggregateError` contenant `[startupError, shutdownError]` est levée ; s'il réussit proprement, la `startupError` d'origine est relancée.
- **Retour arrière sur toutes les phases côté client** : `ClientApplication.startApplication()` enveloppe l'ensemble du parcours de démarrage — y compris `registerAll()` et `createRenderConfig()` — dans un gestionnaire externe qui bascule vers `failed` et applique exactement les mêmes règles de retour arrière inversé et d'agrégation dans `AggregateError`.

### `AppScopeLifecycle` et libération du scope hôte

Les signaux d'annulation au niveau de l'hôte et le nettoyage des ressources externes côté serveur sont gérés par `AppScopeLifecycle`. `scope.destroy()` est dédupliqué via `onceAsync` afin que des appels répétés partagent la même passe d'arrêt, convergeant en quatre étapes (l'enregistrement de nouveaux hooks est interdit dès le début de la destruction) :

1. Appelle `abortController.abort(abortReason)` pour avertir toutes les tâches asynchrones observant `scope.signal` qu'elles doivent s'annuler ;
2. Exécute les gestionnaires `onBeforeDestroy` dans l'ordre **direct** d'enregistrement, en collectant toutes les erreurs sans s'interrompre au premier échec ;
3. Exécute les entrées `registerDisposer` dans l'ordre **inverse** d'enregistrement (chacune dédupliquée via `onceAsync` et annotée du nom de sa ressource en cas d'erreur) ;
4. Agrège les erreurs : relance directement une erreur unique, ou regroupe plusieurs erreurs dans une `AggregateError`.

Comme `startApplicationInScope(scope, app)` enregistre `app.shutdown()` en tant que disposer du scope avant d'appeler `app.start()`, même si le serveur échoue pendant les phases synchrones `registerAll()` ou `registerRoutes()`, la destruction du scope hôte exécute malgré tout la chaîne de nettoyage complète.

### Convergence idempotente et règles de nettoyage de `Application.shutdown()`

Côté serveur, `Application.shutdown()` s'appuie sur `shutdownPromise` pour garantir l'idempotence et se termine en toute sécurité en trois étapes :

1. `await this.startPromise?.catch(() => undefined)` : attend que tout démarrage en cours se termine afin que l'arrêt n'entre jamais en concurrence avec le démarrage ;
2. `await this.providerRegistry.shutdown()` : arrête tous les providers initialisés dans l'ordre inverse d'enregistrement, en combinant les erreurs multiples dans une `AggregateError` ;
3. Libère inconditionnellement `this.releaseStorage` (le verrou de stockage partagé) dans un bloc `finally` afin que le descripteur de verrou ne fuite jamais, même en cas d'échec de l'arrêt d'un provider.

Lors de l'implémentation de `ServiceProvider.shutdown()`, en plus de respecter les règles décrites dans [Conteneur d'injection de dépendances](dependency-injection.md) — utiliser `resolveIfCreated()` pour éviter d'instancier pendant l'arrêt et ne libérer que les ressources détenues par ce provider — vous devez également **tolérer un état partiellement initialisé et ne jamais absorber silencieusement les erreurs**, afin de laisser remonter les véritables échecs de nettoyage pour que le registre et l'hôte puissent déterminer le code de sortie approprié.

## Documentation associée

- Machine à états du conteneur, identité des tokens et doublures de test : [Conteneur d'injection de dépendances](dependency-injection.md)
- Assemblage des plugins sur trois runtimes, conflits de routes et surcharges : [Assemblage des plugins](plugin-assembly.md)
- Fusion de configuration sur cinq couches, chargement en deux phases et rechargement à chaud : [Chargement de la configuration](configuration-loading.md)
- Isolation multi-application, scopes managés et gestion de processus : [Architecture App Host](app-host.md)
- Responsabilités des paquets centraux et inventaire des plugins du modèle par défaut : [Paquets centraux et plugins](../reference/packages-and-plugins.md)
- Tokens de services intégrés au framework : [Tokens de services](../reference/service-tokens.md)
- Options de configuration serveur par défaut et variables d'environnement : [Référence de configuration](../reference/configuration.md)
