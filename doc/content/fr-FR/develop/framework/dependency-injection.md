---
title: Conteneur d'injection de dépendances
metaDescription: "Exploration détaillée de l'architecture de @nocobase/service-provider : machine à quatre états de ServiceContainer, identité objet des ServiceToken et rupture par double copie, frontières de collaboration avec ServiceProvider, contraintes client/serveur et doublures de test."
---

`@nocobase/service-provider` fournit un conteneur de services unifié et un modèle de contrats par tokens pour le serveur NocoBase 3 (`Application.container`) comme pour le client (`ClientApplication.container` / `services`).

Contrairement aux frameworks fondés sur des décorateurs (`@Injectable`), `reflect-metadata` ou une découverte automatique implicite, NocoBase 3 fait le choix délibéré d'une **conception explicite et légère, sans magie à la compilation** : des objets `ServiceToken` fortement typés servent de clés de recherche, chaque instance d'application possède un `ServiceContainer` indépendant à singletons paresseux, et les `ServiceProvider` raccordent l'enregistrement des services au cycle de vie de l'application. Le serveur et le navigateur conservent chacun des conteneurs et cycles de vie totalement isolés ; les objets en mémoire ne sont jamais partagés sur le réseau.

> [!TIP]
> Cette page s'adresse aux développeurs qui souhaitent comprendre le fonctionnement interne du conteneur ou diagnostiquer des problèmes de dépendances entre paquets. Pour des guides pratiques sur l'écriture de services applicatifs, consultez [Services serveur et conteneur](../app/server/services-and-container.md) et [Services client et conteneur](../app/client/services-and-container.md). Pour l'ensemble des barrières de phase et l'ordre de démarrage des trois runtimes, consultez [Cycle de vie du démarrage](startup-lifecycle.md). Pour les tokens intégrés, consultez [Tokens de services](../reference/service-tokens.md).

::figure di-container | Conteneur d'injection de dépendances et modèle d'identité des tokens dans NocoBase 3

## Machine à états de `ServiceContainer` et garanties fondamentales

Au niveau des types, le conteneur se divise entre une vue de consultation en lecture seule `ServiceResolver` (pour les fabriques métier et les contextes restreints) et l'interface complète de liaison `ServiceContainer` (pour l'enregistrement dans `ServiceProvider.register()`) :

| Méthode | Interface | Comportement et limites |
| --- | --- | --- |
| `instance(token, value)` | `ServiceContainer` | Lie un objet existant et passe directement à l'état `created` ; lève une erreur en cas de liaison en doublon |
| `singleton(token, factory)` | `ServiceContainer` | Enregistre une fabrique paresseuse synchrone à l'état `pending` ; construit et met en cache le singleton lors du premier `resolve()` |
| `has(token)` | `ServiceResolver` | Vérifie si un token est enregistré sans invoquer sa fabrique |
| `resolve(token)` | `ServiceResolver` | Retourne l'instance ; lève immédiatement une erreur si le token n'est pas enregistré, s'il existe une dépendance circulaire ou si une construction antérieure a échoué |
| `resolveIfCreated(token)` | `ServiceResolver` | Retourne l'instance uniquement lorsque la liaison est à l'état `created`, sinon retourne `undefined` (ne déclenche jamais de construction et ne relance jamais d'échec) |

Chaque liaison traverse les quatre états illustrés dans le schéma (`pending` → `creating` → `created` / `failed`), en assurant quatre garanties à l'exécution :

- **Rejet des liaisons en doublon** : appeler `instance()` ou `singleton()` une seconde fois pour le même token lève `Service "<name>" is already registered.`, empêchant un enregistrement ultérieur d'écraser silencieusement un enregistrement précédent.
- **Détection des dépendances circulaires** : pendant l'exécution d'une fabrique, son token reste à l'état `creating` sur la pile de résolution ; si une résolution imbriquée rencontre un token déjà présent sur la pile, une erreur est levée immédiatement avec la chaîne complète du cycle (`A -> B -> A`).
- **Mise en cache permanente des échecs** : si une fabrique lève une erreur, la liaison passe à l'état `failed` et met en cache l'erreur d'origine ; les appels ultérieurs à `resolve()` relancent exactement cette erreur sans retenter silencieusement la construction. La reconnexion ou la reprise sur erreur relèvent du service lui-même.
- **Fabriques strictement synchrones** : une fabrique `singleton` doit retourner son instance de service de façon synchrone et ne doit réaliser aucune E/S base de données ou réseau ; placez l'initialisation asynchrone dans `ServiceProvider.boot()` ou `start()`.

Utilisez toujours le conteneur `app.container` fourni par l'hôte dans le code d'application et de plugin ; ne créez jamais de conteneurs globaux séparés par requête, par page ou par plugin.

## Identité objet de `ServiceToken` et rupture par double copie inter-paquets

`createServiceToken<T>(name)` vérifie que `name` n'est pas vide et retourne un objet figé `Object.freeze({ name })`. En interne, `ServiceContainer` stocke les liaisons dans une `Map<ServiceToken<unknown>, ServiceBinding>`, en comparant les clés par **égalité de référence objet (`===`)** plutôt que par la chaîne `name` :

- Appeler deux fois `createServiceToken('orders.service')` produit deux objets distincts qui ne correspondront jamais dans le conteneur ;
- `name` sert exclusivement aux messages d'erreur et aux diagnostics de dépendance circulaire.

Dans des scénarios multi-paquets ou de plugins, si l'installation des dépendances ou le bundling produit deux copies physiques d'un module, le `tokenA` enregistré par le fournisseur et le `tokenB` importé par le consommateur échouent à l'égalité de référence et lèvent `Service "..." is not registered.` (comparez la partie inférieure du schéma). Le framework prévient ce problème grâce à trois règles d'ingénierie (voir [Conventions de projet](../reference/project-conventions.md) et [Extensions serveur](../plugins/extensions/server.md)) :

1. **Export de contrat unique** : le paquet fournisseur définit l'interface et le token dans un module de contrat dédié et les réexporte depuis son sous-chemin public ; les consommateurs importent uniquement depuis cet export public et ne recréent jamais de tokens ni n'effectuent d'imports profonds dans les fichiers source internes.
2. **Alignement des instances via `peerDependencies`** : les plugins doivent déclarer `@nocobase/service-provider` ainsi que tout plugin fournisseur de tokens dans `peerDependencies` afin qu'ils résolvent vers l'unique instance de module partagée de l'hôte au runtime.
3. **Externalisation des imports runtime lors du build** : les builds de plugins doivent déclarer les sous-chemins de dépendances runtime comme externes (`external`) afin qu'ils ne soient jamais empaquetés en ligne dans une copie privée.

## Frontières de collaboration entre `ServiceProvider` et le conteneur

`ServiceProvider` constitue le point d'entrée unifié pour écrire les liaisons du conteneur et s'accrocher au démarrage ainsi qu'à l'arrêt de l'application. Pour l'orchestration complète des barrières de phase, le démarrage prioritaire et les séquences des trois runtimes, consultez [Cycle de vie du démarrage](startup-lifecycle.md). Lorsque vous utilisez le conteneur, respectez trois règles :

- **Enregistrez toutes les liaisons de façon synchrone dans `register()`** : chaque liaison `instance()` et `singleton()` doit être enregistrée avant la fin de la phase synchrone ; une fois le démarrage lancé, le registre est figé et aucun provider supplémentaire ne peut être ajouté dynamiquement.
- **Utilisez toujours `resolveIfCreated()` pendant l'arrêt** : si le démarrage échoue en cours de route, le runtime appelle `shutdown()` en ordre inverse sur chaque provider déjà atteint. Appeler `resolveIfCreated()` garantit que vous ne fermez que les singletons effectivement instanciés, sans déclencher accidentellement leur construction paresseuse juste pour les fermer.
- **Ne libérez que les ressources détenues en propre** : ne fermez jamais dans `shutdown()` les services partagés du framework empruntés au conteneur (tels que `DatabaseManager` ou les services de journalisation).

## Frontières client/serveur et doublures de test

### Contraintes runtime client vs serveur

Les deux runtimes partagent exactement la même implémentation de conteneur, mais sont respectivement contraints par le modèle de rendu React dans le navigateur et le modèle de requêtes concurrentes de Node.js :

| Dimension | Client (`ClientApplication`) | Serveur (`Application`) |
| --- | --- | --- |
| **Rôle du conteneur** | `ServiceProvider` s'exécute hors de l'arbre de rendu React pour gérer les services applicatifs transverses aux pages et la libération des ressources ; `React Provider` fournit le contexte UI dans l'arborescence de composants, en gardant les deux responsabilités distinctes | `ServiceProvider` assemble les services singletons à l'échelle du processus partagés par les routes HTTP, les commandes CLI et les tâches d'arrière-plan |
| **Frontière d'état et de concurrence** | `useService(token)` renvoie uniquement la référence du service de façon synchrone ; il ne s'abonne pas aux mutations de champs et ne déclenche aucun re-rendu. Tout état mutable pilotant l'interface doit passer par `useSyncExternalStore` avec des instantanés stables par référence | Les singletons sont partagés entre toutes les requêtes concurrentes ; **ne stockez jamais de données propres à une requête sur des champs d'instance** (utilisateur courant, transaction active `tx`, `RepositoryPolicy`, `AbortSignal`). Passez-les toujours explicitement en arguments de méthode |
| **Propagation d'identité et d'autorisation** | Transportée de manière cohérente par les services front-end aux côtés de la session navigateur | Les commandes CLI et les tâches d'arrière-plan n'ont pas de session navigateur ; chaque point d'entrée doit construire explicitement un acteur et une politique de données lors de l'appel aux services métier (voir [Lecture et écriture avec Repository](../app/database/repositories.md)) |

### Doublures de test sous la contrainte de non-surcharge

Comme `ServiceContainer` refuse de lier deux fois le même token, les doublures de test doivent être injectées au moment de **l'assemblage** plutôt qu'en mutant des liaisons existantes après démarrage. En pratique, les tests se répartissent en trois niveaux de granularité :

1. **Tests unitaires purs (hors conteneur)** : passez directement de fausses dépendances au constructeur de la classe métier, sans coût de conteneur ni de cycle de vie.
2. **Tests de conteneur isolés** : instanciez un `new ServiceContainer()` autonome, préliez les doublures de dépendances avec `instance()`, puis appelez `register()` / `shutdown()` du provider ciblé pour vérifier l'instanciation paresseuse, la réutilisation du singleton et le nettoyage.
3. **Tests d'intégration d'assemblage** : démarrez le véritable conteneur et le pipeline d'enregistrement des plugins via le harnais de test applicatif afin qu'aucune rupture par double copie de token ni aucun enregistrement manquant ne puisse échapper aux tests unitaires isolés (voir [Tests](../plugins/delivery/testing.md)).

## Documentation associée

- Séquence de démarrage des trois runtimes, barrières de phase globales et retour arrière en cas d'échec : [Cycle de vie du démarrage](startup-lifecycle.md)
- Assemblage des plugins sur trois runtimes et ordonnancement des React Providers : [Assemblage des plugins](plugin-assembly.md)
- Tokens de services intégrés au framework : [Service tokens](../reference/service-tokens.md)
- Guides pratiques applicatifs : [Serveur › Services et conteneur](../app/server/services-and-container.md), [Client › Services et conteneur](../app/client/services-and-container.md)
- Guides d'extension par plugin : [Développer des plugins › Extensions serveur](../plugins/extensions/server.md), [Développer des plugins › Extensions client](../plugins/extensions/client.md)
