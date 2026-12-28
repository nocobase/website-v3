---
title: Assemblage des plugins
metaDescription: "Exploration détaillée du modèle d'assemblage statique explicite sur trois runtimes de NocoBase 3, des React Providers client en trois couches et surcharges de pages, de la configuration serveur et du pipeline de remplacement en place /api, du filtrage des sujets CLI et hooks de build, ainsi que des outils d'enregistrement statique, Eject et synchronisation des Skills."
---

NocoBase 3 repose sur un modèle d'**assemblage statique explicite** plutôt que sur une analyse implicite de `node_modules` ou des répertoires de l'application au runtime. Chacun des trois runtimes applicatifs — client, serveur et CLI — maintient sa propre racine de composition qui combine de manière déterministe les déclarations de l'hôte et toutes les contributions des plugins à la compilation et au démarrage.

> [!TIP]
> Cette page s'adresse aux développeurs qui souhaitent comprendre comment les plugins s'assemblent dans les trois runtimes, comment les conflits et surcharges sont validés et comment fonctionne la chaîne d'outils CLI d'orchestration de sources. Pour créer un plugin étape par étape, consultez [Structure d'un plugin](../plugins/start/plugin-structure.md) et [Extensions de configuration](../plugins/extensions/configuration.md). Pour l'ordre des phases de démarrage et d'arrêt, consultez [Cycle de vie du démarrage](startup-lifecycle.md). Pour le chargement de configuration sur cinq couches, consultez [Chargement de la configuration](configuration-loading.md).

## Modèle d'assemblage statique explicite sur trois runtimes

Installer un paquet n'active pas automatiquement un plugin : un plugin ne participe à un runtime qu'une fois son export public ajouté au tableau de la racine de composition de ce runtime.

::figure plugin-assembly-overview | Assemblage statique explicite sur trois runtimes et boucle d'outillage CLI dans NocoBase 3

### Racines de composition et contrat de nommage des paquets

Chacun des trois runtimes possède son propre fichier racine de composition, son utilitaire d'enregistrement et sa forme d'entrée dans le tableau :

| Runtime | Racine de composition applicative | Utilitaire d'enregistrement | Sous-chemin d'export du plugin | Forme de l'entrée |
| --- | --- | --- | --- | --- |
| Client | `client/plugins.ts` | `defineClientPlugins()` | `<package>/client` | Appel de fonction, ex. `users()` |
| Serveur | `server/plugins.ts` | `defineServerPlugins()` | `<package>/server` | Référence de valeur, ex. `users` |
| CLI | `cli/plugins.ts` | `defineCliPlugins()` | `<package>/cli` | Référence de valeur, ex. `agents` |

L'assemblage et l'outillage obéissent à quatre règles communes :

- **Convention partagée à double préfixe** : reconnaît à la fois les paquets scopés `app-plugin-*` et les paquets multi-portails Enterprise `app-portal-*`, en appliquant les mêmes règles de dérivation du nom court et de l'identifiant d'import local.
- **L'ordre du tableau définit l'ordre de contribution** : les plugins sont fusionnés strictement dans l'ordre où ils apparaissent dans le tableau de la racine de composition ; supprimer l'import et l'entrée du tableau désactive le plugin pour ce runtime.
- **N'exporter que les surfaces nécessaires et déclarer les dépréciations** : un plugin n'exporte que les points d'entrée runtime qu'il implémente réellement (un plugin purement serveur omet `./client`, et un paquet ne contenant que des Skills n'a besoin d'aucun point d'entrée runtime) ; les entrées historiques déclarées dans `nocobase.deprecatedEntries` de `package.json` sont automatiquement ignorées par l'outillage d'enregistrement.
- **Encapsulation explicite pour les paquets hors plugins** : les paquets ordinaires ne contribuant que des traductions ou des extensions légères (tels que `@nocobase/audit`) peuvent tout de même être enveloppés avec `defineClientPlugin()` et enregistrés explicitement dans la racine de composition.

Imposer des imports ES statiques apporte trois avantages majeurs : des **frontières analysables au build** (les bundlers excluent des artefacts les plugins non enregistrés), un **ordre de démarrage entièrement déterministe d'un environnement à l'autre** et **zéro effet de bord à l'import** (`define*Plugin()` retourne uniquement des déclarations figées ou des fabriques ; se connecter à une base de données, lancer des timers ou manipuler le DOM au niveau racine d'un module est interdit).

## Assemblage des plugins côté client

Côté client, `resolveAppRuntime()` fusionne la déclaration hôte issue de `defineAppRuntime()` avec les plugins de `client/plugins.ts` dans un `AppRuntimeContext` en lecture seule :

| Contribution client | Sources | Règles de fusion et d'ordonnancement |
| --- | --- | --- |
| `config` | Application, plugins | Sections de configuration client par défaut sans fichier modèle ; le remplacement inter-plugins déclare explicitement `{ factory, replaces }`, et une section hôte de même nom sous `client/config/` surcharge naturellement |
| `serviceProviders` | Application, plugins | Les providers de l'application passent en premier, suivis des providers de plugins dans leur ordre d'enregistrement, chacun recevant le contexte `{ packageName, source, options }` |
| `reactProviders` | Application, plugins | Regroupés d'abord en couches `root`, `application` et `extension`, puis triés par tri topologique stable via `before` / `after` au sein de chaque couche |
| `routes` | Application, plugins | Fusionnées sur trois surfaces : routes principales `/`, paramètres système `/settings` et paramètres personnels `/me` |
| `routeComponentOverrides` | Application, plugins, Eject | Concaténées dans l'ordre « plugin → application → Eject », en ne remplaçant que le chargeur du composant de page et sa présentation |
| `locales` | Application, plugins | Les langues prises en charge sont déterminées par l'application ; les plugins enregistrent leurs espaces de noms sous leur propre `packageName` |
| `headerActions` / `userMenuItems` | Application, plugins | Fusionnés par `name` unique et triés par `order` (en conservant l'ordre d'enregistrement en cas d'égalité), puis masqués ou remplacés via les `Overrides` correspondants |
| `layoutExtensions` | Plugins uniquement | Collectées dans l'ordre d'enregistrement par `name` unique pour les `provider` de mise en page authentifiée et les tiroirs latéraux `aside` |

### Isolation en trois couches des React Providers et tri topologique intra-couche

Les React Providers côté client s'empilent de l'extérieur vers l'intérieur sur trois couches fixes : **couche externe `root`** (application uniquement, par exemple le thème global et les error boundaries), **couche intermédiaire `application`** (couche par défaut de l'application uniquement) et **couche interne `extension`** (plugins uniquement, toujours imbriquée dans le contexte de base de l'application sans pouvoir préempter la couche racine). Un plugin déclarant une couche applicative ou une application déclarant une couche d'extension fait immédiatement échouer le démarrage.

Chaque provider reçoit un identifiant unique pleinement qualifié `<packageName>:<name>`. Les contraintes intra-couche `before` / `after` ne peuvent référencer que des identifiants existants dans la même couche et sont résolues par un tri topologique de Kahn stable (les nœuds sans contrainte sortent dans leur ordre d'enregistrement initial) ; les références inter-couches, les cibles manquantes ou les cycles bloquent immédiatement le démarrage.

### Fusion des routes sur trois surfaces, élagage et validation des surcharges

`defineAppRoutes()` (racine de l'application), `defineSystemSettingsRoutes()` (`/settings` par défaut, désactivable par l'application via `systemSettingsRoutes: false`) et `definePersonalSettingsRoutes()` (`/me` par défaut, désactivable via `personalSettingsRoutes: false`) fusionnent en un arbre de routes unique partageant l'authentification, l'autorisation et le chargement paresseux. Seule l'application peut appeler `defineSettingsCategories()` pour organiser les catégories de paramètres ; les plugins peuvent uniquement déclarer de nouvelles catégories ou rattacher des pages aux catégories existantes.

Après fusion, l'arbre des routes et les extensions UI passent par trois étapes (illustrées à gauche du schéma ci-dessous) :

1. **Élagage des routes (`excludedRouteIds` et `disabled`)** : supprime les identifiants qualifiés par paquet ciblés ainsi que leurs sous-arbres, nettoie automatiquement les groupes non-catégories devenus vides (tout en conservant les catégories de paramètres partagées) et consigne les éléments retirés dans une table d'exclusion afin de distinguer les exclusions intentionnelles des fautes de frappe.
2. **Surcharges de composants de page (`routeComponentOverrides`)** : les sources de surcharge sont concaténées dans l'ordre « plugin → application → Eject », en ignorant automatiquement tout `routeId` exclu. Les surcharges en doublon pour un même `routeId` sont rejetées, et les cibles doivent être de véritables pages (ni des groupes ni des routes inexistantes) ; une surcharge remplace uniquement le chargeur de composant et l'option `presentation`, tout en préservant les chemins et les métadonnées d'accès.
3. **Surcharges d'en-tête / menu et validation des raccourcis** : `headerActionOverrides` et `userMenuItemOverrides` échouent immédiatement s'ils référencent un `name` non enregistré ; le démarrage vérifie également chaque `routeId` référencé par les actions d'en-tête, les entrées du menu compte et les raccourcis de barre latérale — les cibles doivent correspondre à de vraies pages, et les références vers une page intentionnellement exclue par l'application passent la validation puis sont filtrées automatiquement.

## Assemblage des plugins côté serveur

Côté serveur, `resolveAppServerPlugins()`, `resolveAppRuntime()` et `Application` résolvent et assemblent conjointement les plugins. Chaque plugin appelle `defineServerPlugin()` pour déclarer son `packageName`, son `baseDir` absolu et ses contributions :

| Contribution serveur | Moment d'assemblage | Contraintes principales et comportement |
| --- | --- | --- |
| `config` | `resolveAppRuntime()` (avant connexion BDD) | Sections de configuration par défaut sans fichier modèle ; prend en charge `{ factory, replaces }` pour remplacer explicitement la section de même nom d'un autre plugin, la section hôte `server/config/` surchargeant naturellement ; déclarer une section bootstrap réservée (`config`, `database`, `secrets`, `server`, `snowflake`) est interdit |
| `configVariants` | Avant le chargement de l'environnement | Fusionnées dans le moteur de configuration avant la résolution de la couche `env` afin que les mappages d'environnement et règles de masquage des variantes dynamiques prennent effet ; voir [Chargement de la configuration](configuration-loading.md) |
| `requiredConfigSections` | Définition du plugin ou propriété statique sur le Provider | Déclare statiquement les sections de configuration requises pour que `config check` puisse valider sans instancier les providers |
| `serviceProviders` | `Application.addRuntimeContributions()` | Enregistre d'abord tous les providers des plugins dans l'ordre, puis les providers propres à l'application |
| `routes` | `Application.registerRoutes()` | Sépare `scope: 'api'` (monté sous le routeur unifié `/api`) et `scope: 'root'` (monté sous le routeur racine `/`) |
| `locales` | Après l'attachement de la base de données et du store de configuration | Charge uniquement la langue par défaut au démarrage ; les autres langues sont chargées paresseusement par requête |
| `database` | Phase de résolution des tâches de base de données | Résout les répertoires de migrations et de données initiales pour la connexion par défaut comme pour les connexions nommées |

> [!NOTE]
> Les middlewares HTTP globaux et les middlewares API sont des capacités côté application enregistrées sur `Application` via `addHttpMiddleware()` et `addApiMiddleware()` ; ce ne sont pas des champs de déclaration de plugin dans `defineServerPlugin()`.

### Chemins de base de données multi-connexions et `nocobase-db-manifests`

La résolution des plugins serveur impose que `baseDir` soit un chemin absolu et que chaque sous-chemin de base de données commence par `./` sans remontée `..`. Les plugins peuvent déclarer des tâches `migrations` / `seeds` à plat pour la connexion par défaut ainsi que des tâches pour connexions nommées sous `database.connections.<name>` (les chemins omis pointent par défaut vers `./database/<name>/{migrations,seeds}`).

Comme l'historique des migrations et des données initiales suit la somme de contrôle SHA-256 du code source TypeScript, tout plugin livrant des tâches de base de données doit exécuter `nocobase-db-manifests` après la compilation afin de générer `.manifest.json` (enregistrant à la fois `sourceChecksum` et `artifactChecksum`) aux côtés des répertoires `migrations` et `seeds` compilés. Avant tout import, le chargeur runtime vérifie l'intégrité de l'artefact et aligne les tables d'historique via `sourceChecksum`, conférant aux builds source et compilés la même identité de tâche.

### Déduplication des routes `/api` et pipeline de surcharge en place

Hono fait correspondre les routes dans l'ordre d'enregistrement ; une route en doublon enregistrée plus tard deviendrait donc silencieusement du code mort. Pour éviter cela, `Application.registerRoutes()` exécute un pipeline complet de déduplication et de surcharge en place avant de monter `/api`. Le schéma ci-dessous met en regard les garde-fous d'assemblage client et le pipeline de surcharge `/api` serveur :

::figure plugin-override-pipelines | Garde-fous de conflits et pipelines de surcharge client et serveur

`assertNoDuplicateApiRoutes()` et `planApiRouteOverrides()` appliquent quatre garanties essentielles :

- **Déduplication avec normalisation des paramètres** : agrège toutes les routes `scope: 'api'`, les routes intégrées `/swagger` et `/cli`, ainsi que les `forwardedApiRoutes` transférées au runtime et enregistrées pendant `boot()` ; normalise `/users/:id` et `/users/:userId` vers un même motif (en vérifiant uniquement les endpoints, pas les middlewares) et bloque immédiatement le démarrage en cas de collision.
- **Remplacement en place préservant l'ordre et interception devant catch-all** : lors de la surcharge d'une route standard, le nouvel endpoint **remplace la route d'origine à son emplacement exact** (par exemple, surcharger `/users/:userId` ne perturbe jamais une route statique `/users/options` enregistrée en amont) ; lorsque la cible est prise en charge par une route catch-all (telle que `/auth/*`), la surcharge est insérée juste avant le catch-all afin de ne reprendre que ce chemin précis.
- **Garde-fous stricts contre les échecs silencieux** : le démarrage échoue immédiatement pour toute surcharge orpheline sans cible correspondante (par exemple lorsqu'une mise à niveau de plugin renomme un chemin), toute surcharge d'une route propre à l'application (modifiez directement le code source de l'application à la place), toute surcharge d'une route transférée au runtime, toute double surcharge d'un même endpoint, ou toute utilisation de `use()` ou de `all()` générique dans un routeur de surcharge.
- **Ordre de montage aligné avec la documentation et l'introspection** : monte d'abord le routeur `/api` surchargé et `apiNotFoundHandler`, monte ensuite les routes de portée `root` (afin que les catch-alls SPA `/*` n'absorbent jamais les chemins API inconnus) et appelle enfin `apiDocs.attach()`, garantissant que `/api/swagger`, `/api/cli/manifest` et `inspectApiRoutes(app)` reflètent tous les routes réellement actives.

## Assemblage CLI et hooks de build

Les plugins CLI sont déclarés avec `defineCliPlugin()` et agrégés dans `cli/plugins.ts` via `defineCliPlugins()`, en appliquant trois ensembles de règles lors de l'assemblage :

- **Dérivation et extension de sujet (`topic`)** : retire automatiquement le scope du paquet ainsi que le préfixe `app-plugin-` / `app-portal-` (ou le suffixe `-cli` pour les paquets hors plugins) afin de dériver le sujet racine ; un `topic` explicite en désaccord avec le nom dérivé échoue immédiatement. Les plugins compagnons ou d'extension peuvent déclarer `extendsTopic` (mutuellement exclusif avec `topic`) pour ajouter des sous-commandes sous un sujet de plugin existant sans revendiquer un nouvel espace de noms racine.
- **Commandes à double piste et filtrage au build** : `commands` et `rootCommand` restent disponibles aussi bien dans les espaces de travail source que dans les artefacts compilés `dist/cli/index.js` ; `devCommands` et `devRootCommand` (mutuellement exclusif avec `rootCommand`) n'existent que dans les espaces de travail source et sont retirés automatiquement lors de la génération de `dist/`. Les classes de commande utilisent une validation par typage structurel (duck typing) afin d'éviter les divergences d'`instanceof` entre versions et prennent en charge les sous-commandes imbriquées séparées par deux-points.
- **Hooks des pipelines de build et de développement** :

| Pipeline | Champ | Étapes disponibles | Sémantique de déclenchement |
| --- | --- | --- | --- |
| `pnpm build` | `buildHooks` | `beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild` | Déclenchés aux points de contrôle de disponibilité des artefacts ; `beforeBuild` s'exécute **après** le nettoyage de `dist` afin que les hooks puissent écrire en toute sécurité dans `dist` |
| `pnpm dev` | `devHooks` | `beforeDev` | Le mode développement lance simultanément des processus client et serveur de longue durée ; seule une étape de pré-démarrage existe donc |

Chaque hook spécifie `command: string[]` et lance directement un processus enfant sans shell, évitant les problèmes d'échappement d'espaces et les écarts entre plateformes, tout en interdisant volontairement `&&`, les tubes (`|`) ou les préfixes de variables d'environnement en ligne.

## Chaîne d'outils d'orchestration de sources : enregistrement, Eject et synchronisation des Skills

Articulée autour des racines de composition explicites, la CLI fournit trois mécanismes automatisés d'orchestration de sources pour maintenir l'enregistrement, la reprise de code source et les guides IA sans perturber le code écrit à la main :

- **Épissures textuelles ciblées guidées par AST pour `plugin register` / `unregister`** : les commandes adoptent une conception en deux temps `plan/apply` (prenant en charge les aperçus `--dry-run` et le retour arrière par instantané en cas d'échec), modifiant `client/plugins.ts`, `server/plugins.ts` et `cli/plugins.ts` par décalages d'octets AST pour préserver les commentaires, les lignes vides et l'ordre choisis par l'auteur, tout en vérifiant `exports` et `nocobase.deprecatedEntries` afin d'empêcher tout import invalide. Les sections de configuration privilégient l'injection sans modèle via `defineServerPlugin({ config })` / `defineClientPlugin({ config })` ; pour les plugins modèles hérités déclarant encore `nocobase.appConfig`, l'enregistrement copie et raccorde automatiquement `server/config/`, et la désinscription vérifie si le fichier a été personnalisé, référencé ou partagé — en le conservant lorsqu'une suppression serait risquée.
- **Reprise de code source et régénération complète pour `plugin eject`** : copie les unités éjectables déclarées dans `client/overrides/<package>/...` ou `server/overrides/<package>/...` (les surcharges écrites à la main pour des routes hors plugins résident dans le répertoire réservé `server/overrides/_app/`), en insérant sur la première ligne un en-tête de suivi de version et d'empreinte SHA-256 :

  ```ts
  // Ejected from @nocobase/app-plugin-users@1.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: users
  ```

  `client/overrides/index.ts` et `server/overrides/index.ts` ne sont jamais patchés de manière incrémentale ; ils sont toujours intégralement régénérés à partir des copies présentes sur disque et raccordés dans `routeComponentOverrides` / `apiRouteOverrides`. Après la mise à niveau des plugins, exécutez `pnpm nocobase plugin eject --status` pour détecter les évolutions amont (voir [Personnalisation du code source](../plugins/delivery/source-customization.md)).
- **Synchronisation et mise en miroir des Skills via `skills sync`** : lit les répertoires `skills/nocobase-*` issus des dépendances directes de l'application et des plugins enregistrés dans les trois runtimes, les synchronise dans `.agents/skills/`, consigne leur appartenance dans `.agents/.skills-sync.json` (sans toucher à `.agents/rules/` ni aux fichiers appartenant à l'application), puis les met en miroir dans `.claude/skills/` via des liens symboliques relatifs afin que différents agents de code IA lisent une même copie à jour.

## Documentation associée

- Barrières de phase et ordre de démarrage sur trois runtimes : [Cycle de vie du démarrage](startup-lifecycle.md)
- Machine à états du conteneur et alignement des tokens inter-paquets : [Conteneur d'injection de dépendances](dependency-injection.md)
- Fusion de configuration sur cinq couches, configuration de plugin sans modèle et variantes : [Chargement de la configuration](configuration-loading.md)
- Déclaration de configuration de plugin, remplacement inter-plugins et migrations : [Développer des plugins › Extensions de configuration](../plugins/extensions/configuration.md)
- Organisation des répertoires de plugin, surfaces d'export et métadonnées de manifeste : [Structure d'un plugin](../plugins/start/plugin-structure.md)
- Reprise de pages et de routes serveur de plugins avec `plugin eject` : [Personnalisation du code source](../plugins/delivery/source-customization.md)
- Inventaire des paquets centraux et plugins intégrés : [Packages cœur et plugins](../reference/packages-and-plugins.md)
