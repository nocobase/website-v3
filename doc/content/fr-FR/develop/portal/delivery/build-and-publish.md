---
title: Compilation et publication
metaDescription: "Compilez, packagez et mettez à niveau des portails locaux NocoBase 3 avec leur application Enterprise hôte, publiez des portails partagés vers des registres npm privés en respectant les contrats stricts d'identité, de peerDependencies et d'archives, et gérez les Skills de portail ainsi que la personnalisation optionnelle du code source."
---

**La plupart des portails sont des paquets de workspace locaux à l'application qui se compilent, se déploient et se mettent à niveau avec leur application Enterprise hôte — sans jamais être publiés sur npm.** Les portails locaux sous `packages/app-portal-<name>/` sont reliés par des dépendances `workspace:*` et un enregistrement explicite Client/Serveur ; lancer `pnpm build` depuis la racine de l'application compile les paquets du workspace dans l'ordre des dépendances et rassemble les artefacts d'exécution dans `dist/vendor/`.

Lorsque plusieurs applications Enterprise doivent réutiliser le même portail métier et gérer ses montées de version de façon indépendante, packagez-le et publiez-le dans un registre npm privé d'équipe en tant que paquet de portail avec scope (par exemple `@my-company/app-portal-<name>`). Après publication, son code source peut rester dans le workspace de l'application d'origine tandis que les autres applications Enterprise installent les versions publiées. Pour les tests préalables à la livraison, consultez [Tests](testing.md).

## Compilation locale, packaging et mises à niveau avec l'application hôte

### Vérifier, compiler et produire les artefacts de déploiement

Pour un portail appartenant à une seule application hôte, lancez les contrôles du paquet et le build complet de l'application depuis la racine de l'application hôte (voir [Build](../../app/build.md) et [Déploiement](../../app/deployment.md)) :

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build         # générer l'artefact autonome dist/
pnpm build --tar   # empaqueter une archive tarball déployable
```

Vérifiez que le répertoire `dist/` du portail contient ses exports publics client et serveur, ses déclarations `.d.ts` ainsi que ses migrations, seeds et fichiers de sommes de contrôle `.manifest.json` compilés sous `dist/database/`, puis déployez l'application hôte normalement.

### Sémantique de mise à niveau et règles des manifestes de base de données

Appliquez trois règles vérifiées lors de toute mise à niveau ou de tout déploiement d'une application hôte contenant des portails :

- **Les migrations incrémentales ne s'exécutent que pour les portails déjà installés** : au redémarrage de l'application après une mise à niveau, les migrations et seeds en attente s'exécutent uniquement pour les portails déjà à l'état `installed`. Les portails nouvellement ajoutés restent non installés jusqu'à ce qu'un administrateur les installe ou que la synchronisation de politique hôte déclenche leur installation (voir [Cycle de vie et hôte](../lifecycle-and-host.md)).
- **Conservez toutes les sources et tous les fichiers de migration des portails** : ne supprimez jamais les sources de paquet, migrations ou seeds des portails désactivés ou désinstallés, car la validation au démarrage de l'historique et des sommes de contrôle SHA-256 des sources continue de les inspecter (voir [Extensions base de données](../extensions/database.md)).
- **Ne retirez jamais `nocobase-db-manifests` de `scripts.build`** : la commande générée `"build": "tsc -p tsconfig.json && nocobase-db-manifests"` écrit les identités de tâches et les sommes de contrôle des sources dans `.manifest.json` sous `dist/database/`. La supprimer casse la vérification des sommes de contrôle des migrations et seeds dans les builds de production compilés.

## Packager et publier un portail partagé vers un registre npm privé

Lorsque plusieurs applications Enterprise partagent un portail, publiez-le sous forme de paquet avec scope vers un registre npm privé (pour la configuration d'un registre privé et d'un serveur Verdaccio local, suivez [Compilation et publication de plugins](../../plugins/delivery/build-and-publish.md)). Les portails partagés imposent quatre contrats de packaging spécifiques.

### Contrat d'identité stable (`name` et `nocobase.portal.key`)

Une fois un portail publié vers des applications consommatrices, considérez ces deux champs d'identité comme immuables (voir [Structure d'un portail](../start/portal-structure.md) pour les règles de validation des métadonnées) :

- **`nocobase.portal.key`** : détermine l'entrée de page `/portals/<key>`, le préfixe API `/api/portals/<key>` et le préfixe `operationId` en camelCase. Modifier `key` après publication casse les URL mises en favoris et les clients API existants.
- **`package.json#name`** : sert d'identifiant de portail (`PORTAL_ID`), de surface d'autorisation (`portalSurface(PORTAL_ID)`), d'espace de noms i18n côté client et de clé pour les entrées `portalInstallations`, les droits de rôles et les droits de clés API stockés. Le renommer modifie l'identité du portail et rend orphelines les autorisations enregistrées.

> [!TIP]
> Si un portail a démarré localement sous le nom `@nocobase/app-portal-<name>`, renommez-le avec le scope de votre organisation (par exemple `@my-company/app-portal-inventory`) **avant sa première publication**, définissez `nocobase.portal.key` explicitement, et mettez à jour ensemble `packageName`, `client/plugins.ts` et `server/plugins.ts` de l'hôte, les espaces de noms de traduction et les tests.

### `peerDependencies` et frontières de dépendances

Les portails partagés s'exécutent dans le runtime de l'application Enterprise consommatrice et doivent partager les singletons de l'hôte :

- **Les paquets partagés par l'hôte et tous les imports de valeurs côté Client DOIVENT rester dans `peerDependencies`, jamais dans `dependencies`** : incluez `@nocobase/app-plugin-multi-portal`, `@nocobase/app-plugin-authorization`, `@nocobase/authorization`, `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider`, `react`, `react-router`, `@tanstack/react-query`, `lucide-react`, `@nocobase/app-cli` et `@oclif/core` lors de l'ajout de `./cli`, ainsi que tout paquet `@nocobase/app-plugin-*` frère ou portail prérequis importé à l'exécution. Installer une seconde copie dédouble l'identité des `ServiceToken` ou des contextes React au runtime.
- **Placez les bibliothèques serveur non-singletons dans `dependencies`** : conservez `hono`, `zod` et les bibliothèques serveur propres au portail dans `dependencies`. Ne déclarez jamais `hono-openapi` (réservé à l'hôte) dans un champ de dépendances ; importez les utilitaires de routage depuis `@nocobase/app-server/router`.
- **Ne publiez jamais de protocoles `workspace:` ou `catalog:` non résolus** : `pnpm pack` et `pnpm publish` résolvent `workspace:^` en plages de versions réelles. Inspectez le `package.json` empaqueté pour vous assurer qu'aucune entrée `workspace:` ou `catalog:` ne subsiste et que les plages résolues correspondent à la ligne de release Enterprise cible.
- **Restez autonome vis-à-vis de l'application d'origine** : résolvez `#components/*`, `#hooks/*` et `#lib/*` exclusivement via les champs `imports` et `publishConfig.imports` propres au portail plutôt qu'en important des fichiers privés de l'hôte.

### Contenu de l'archive, `files` et `publishConfig.exports`

| Type de portail | `files` dans `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Portail compilé standard | `dist` (plus `skills` si des Skills sont livrées, et `templates` si `nocobase.appConfig` est livré) ; **excluez toujours `database/` et `CHANGELOG.md`** | `./client`, `./server` (et `./cli` optionnel) pointent `types` et `import` vers `dist/` |
| Portail éjectable (`nocobase.ejectable`) | Incluez `dist`, `client`, `server` (ainsi que `shared`, `skills`, `templates` si nécessaire), excluez `dist/client/**/*.js` et `.map`, et **excluez toujours `database/` et `CHANGELOG.md`** | Chaque entrée `./client*` conserve `types` dans `dist/` et pointe `import` vers les sources `.ts` ; `./server*` pointe vers `dist/` |

- **Excluez toujours les sources `database/` des archives**, même pour les portails éjectables, afin que les applications consommatrices chargent toujours les migrations, seeds et `.manifest.json` compilés depuis `dist/database/`.
- Avant d'empaqueter, retirez `private: true`, définissez `version` et ajoutez `"registry": "https://npm.example.com/"` dans l'objet `publishConfig` **existant** — n'écrasez jamais `publishConfig` au risque de supprimer `publishConfig.exports` ou `publishConfig.imports`.

### Inspection de l'archive, publication et installation dans une autre application Enterprise

Après avoir configuré `.npmrc` et vous être authentifié depuis la racine de l'application d'origine, vérifiez, empaquetez, inspectez l'archive et publiez :

```bash
pnpm --filter @my-company/app-portal-inventory check
pnpm --filter @my-company/app-portal-inventory pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-portal-inventory-0.1.0.tgz
tar -xOf artifacts/my-company-app-portal-inventory-0.1.0.tgz package/package.json
pnpm --filter @my-company/app-portal-inventory publish --dry-run
pnpm --filter @my-company/app-portal-inventory publish
```

Confirmez que l'archive omet bien les sources `database/`, `CHANGELOG.md`, tout identifiant sensible et tout protocole `workspace:` ou `catalog:` non résolu, et gardez les fichiers `.tgz` générés hors de Git.

À la racine d'**une autre application Enterprise dans laquelle `@nocobase/app-plugin-multi-portal` est déjà enregistré**, configurez le fichier `.npmrc` avec scope (et ajoutez `'@my-company/*'` dans `minimumReleaseAgeExclude` de `pnpm-workspace.yaml` si nécessaire), puis enregistrez le portail avec son nom complet avec scope et vérifiez :

```bash
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0
pnpm dev
# Dans un autre terminal, vérifiez le build de production :
pnpm build
```

> [!IMPORTANT]
> Passez toujours le **nom complet avec scope du paquet** (par exemple `@my-company/app-portal-inventory`) aux commandes `plugin register`, `plugin update`, `plugin unregister` et `plugin eject`. Les noms courts se développent en `@nocobase/app-plugin-<name>` et ne correspondent jamais aux paquets `app-portal-*`. Vérifiez que le portail est enregistré après `@nocobase/app-plugin-multi-portal` dans `client/plugins.ts` et `server/plugins.ts`, puis installez-le dans **System settings › Portals** (ou via la synchronisation hôte).

Pour la configuration complète d'un registre privé (y compris Verdaccio), consultez [Compilation et publication de plugins](../../plugins/delivery/build-and-publish.md) ; pour mettre à niveau les paquets installés avec `pnpm nocobase plugin update`, consultez la [référence CLI](../../reference/cli.md).

## Skills de portail et personnalisation optionnelle du code source

### Synchroniser la Skill officielle de développement Multi-portal

`@nocobase/app-plugin-multi-portal` livre la Skill officielle de développement Multi-portal (`nocobase-app-plugin-multi-portal-development`). Exécutez la commande suivante depuis la racine de toute application Enterprise pour la synchroniser dans `.agents/skills/` et `.claude/skills/` :

```bash
pnpm nocobase skills sync --package @nocobase/app-plugin-multi-portal
```

- Lisez cette Skill en complément de `nocobase-app-plugin-development`, comme supplément dédié aux portails et non comme remplacement autonome.
- Les fichiers sous `.agents/skills/` et `.claude/skills/` sont des sorties synchronisées — **ne modifiez jamais à la main les copies synchronisées** ; relancez la commande de synchronisation après toute mise à niveau de `@nocobase/app-plugin-multi-portal`.

### Skills propres au portail et éjection de code source pour les portails partagés (optionnel)

Les portails partagés consommés par plusieurs applications Enterprise peuvent exposer en option deux capacités de livraison supplémentaires des plugins :

- **Skills propres au portail** : `skills sync` prend nativement en charge les paquets `app-portal-*`. Nommez les répertoires de Skills avec le préfixe `<scope>-app-portal-<name>`, par exemple `skills/my-company-app-portal-inventory/SKILL.md` (ou `skills/my-company-app-portal-inventory-<suffix>/SKILL.md`), incluez `"skills"` dans `package.json#files` et laissez les applications consommatrices les synchroniser via `pnpm nocobase skills sync` (voir [Skills de plugins](../../plugins/delivery/plugin-skills.md)).
- **Personnalisation optionnelle du code source via `nocobase.ejectable`** : lorsqu'un portail partagé autorise les applications consommatrices à reprendre des pages de portail ou des endpoints API individuels, déclarez `nocobase.ejectable` dans `package.json` et empaquetez les sources `client/` et `server/` comme indiqué ci-dessus (en continuant d'exclure `database/`). Les consommateurs éjectent les unités en passant le nom complet avec scope du paquet, puis vérifient les surcharges :

```bash
pnpm nocobase plugin eject @my-company/app-portal-inventory --list
pnpm nocobase plugin eject @my-company/app-portal-inventory <unit>
pnpm nocobase plugin eject --check
```

Distinguez l'éjection d'unités propres à un **portail métier** (`@my-company/app-portal-<name>`) de l'éjection des pages et endpoints d'administration du Portal Center de l'**hôte** `@nocobase/app-plugin-multi-portal` (`pnpm nocobase plugin eject multi-portal --list`, documentée dans [Cycle de vie et hôte](../lifecycle-and-host.md)). Pour les contrats généraux d'éjection, consultez [Personnalisation du code source](../../plugins/delivery/source-customization.md).

## Documentation associée

- Exécuter les tests automatisés et listes de vérification avant publication : [Tests](testing.md)
- Structure du portail, métadonnées `nocobase` et règles de dépendances : [Structure d'un portail](../start/portal-structure.md)
- Rédiger des Skills de paquet et des unités `nocobase.ejectable` optionnelles : [Skills de plugin](../../plugins/delivery/plugin-skills.md), [Personnalisation du code source](../../plugins/delivery/source-customization.md)
- Intégrer des portails dans les versions d’application multi-tenant : [Manuel › Développer des applications locataires](../../../manual/platform/multi-tenant/tenant-app.md)
