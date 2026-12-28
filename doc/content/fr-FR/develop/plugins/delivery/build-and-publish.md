---
title: Build et publication
metaDescription: "Compilez et livrez des plugins NocoBase 3 locaux conjointement avec votre application, respectez les règles d'empaquetage peerDependencies, tarball et nocobase.ejectable, et publiez des plugins partagés sur un registre npm privé d'équipe."
---

**Un plugin local peut rester compilé et livré au sein de son application sans jamais être publié sur npm.** Les plugins locaux sous `packages/` se raccordent à l'application via des dépendances `workspace:*` et un enregistrement explicite au runtime ; lorsque vous exécutez `pnpm build` depuis la racine de l'application, le pipeline de build compile les plugins du workspace dans l'ordre de leurs dépendances et rassemble les artefacts d'exécution dans `dist/vendor/`.

Publiez un plugin sur un registre npm privé d'équipe ou public lorsque plusieurs applications ou équipes doivent le partager et gérer de manière indépendante ses versions et son calendrier de mise à niveau. Après publication, le code source peut rester dans le workspace de l'application d'origine sous `workspace:*` pour sa maintenance continue pendant que les autres applications installent la version publiée.

> Notez la frontière avec les sources UI éditables : les plugins distribuent des services d'exécution, des API et des composants maintenus en continu ; le code source UI destiné à être copié et modifié directement dans une application relève de l'UI Library (distribuée via `shadcn add`), et non d'un répertoire `registry/` propre à un plugin. Voir [Extensions client](../extensions/client.md).

## Build local et livraison embarquée avec l'application

Pour un plugin local qui sert uniquement l'application courante, exécutez le contrôle du plugin et le build complet de l'application depuis la racine de l'application :

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm build
```

Confirmez que le répertoire `dist/` du plugin contient les exports publics attendus, les déclarations de types `.d.ts`, les migrations et données initiales compilées ainsi que `.manifest.json`. Vérifiez les parcours principaux dans l'application en cours d'exécution, puis déployez comme à l'accoutumée (voir [Build](../../app/build.md) et [Déploiement](../../app/deployment.md)).

## Règles d'empaquetage avant publication

Avant de publier un plugin sur n'importe quel registre npm (public ou privé d'équipe), respectez les trois contrats d'empaquetage suivants.

### `peerDependencies` et frontières de dépendances

- **Les paquets sensibles à l'identité d'instance et tous les imports de valeurs côté client doivent figurer dans `peerDependencies`, jamais dans `dependencies`** : cela inclut `@nocobase/service-provider`, `@nocobase/db`, `@nocobase/app-server`, `@nocobase/audit`, `@nocobase/app-client`, `@nocobase/app-cli`, `@nocobase/i18n`, `@tanstack/react-query`, `@nocobase/queue`, `@nocobase/message-broker`, `@nocobase/jobs`, `@nocobase/lifecycle`, `@nocobase/concurrency`, `react`, les bibliothèques utilitaires client et les plugins frères `@nocobase/app-plugin-*`. Installer deux copies scinde l'identité des `ServiceToken` ou le contexte React au runtime.
- **Ne déclarez pas de paquets réservés à l'hôte** : ne déclarez jamais `hono-openapi` dans aucun champ de dépendances ; importez toujours `describeRoute`, `apiValidator` et les utilitaires de réponse depuis `@nocobase/app-server/router`.
- **Assurez-vous que `workspace:` est résolu proprement** : `pnpm pack` et `pnpm publish` résolvent `workspace:^` vers la plage de version réelle du paquet du workspace ; inspectez le `package.json` empaqueté pour confirmer qu'aucun protocole `workspace:` ni `catalog:` ne subsiste et qu'une version stable ne dépend pas par erreur d'un runtime `-beta.*`.

### Contenu de l'archive tarball et règles d'empaquetage `nocobase.ejectable`

| Type de plugin | Champ `files` dans `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Plugin compilé standard | `dist` (plus `skills` lorsque des Skills sont fournies) ; exclure `server/`, `database/` et `CHANGELOG.md` | `types` et `import` pour `./client`, `./server` et `./cli` pointent tous vers `dist/` |
| Plugin éjectable (`nocobase.ejectable`) | Inclure `dist`, `client`, `server` (plus `shared` et `skills` au besoin), exclure `dist/client/**/*.js` et `.map`, et **toujours exclure `database/` et `CHANGELOG.md`** | Chaque entrée `./client*` conserve `types` sous `dist/` et fait pointer `import` vers la source `.ts` ; `./server*` continue de pointer vers les artefacts compilés dans `dist/` |

- N'incluez les sources `server/` dans le paquet que lorsque `nocobase.ejectable` est déclaré afin que `nocobase plugin eject` puisse les copier ; le runtime ne parcourt pas automatiquement le répertoire `server/`, donc elles ne masquent pas `dist/server/`.
- **Les sources `database/` doivent toujours être exclues de l'archive tarball**, afin de garantir que les applications consommatrices chargent les migrations compilées, les données initiales et `.manifest.json` exclusivement depuis `dist/database/`. Voir [Personnalisation du code source](source-customization.md).

## Publier sur un registre npm privé d'équipe

En reprenant le plugin d'annonces de [Écrire votre premier plugin](../start/first-plugin.md) comme exemple, les étapes ci-dessous le publient en tant que `@my-company/app-plugin-announcements@0.1.0` sur un registre privé d'équipe (tel que Verdaccio, GitHub Packages ou Nexus) et vérifient son installation dans une autre application.

### 1. Configurer le registre et se connecter

Ajoutez l'URL du registre associé au scope de votre organisation dans `.npmrc` à la racine de l'application qui maintient le plugin (conservez les réglages existants de `@nocobase` ; si votre équipe ne dispose pas encore d'un registre privé, vous pouvez démarrer un registre local temporaire avec [Verdaccio](https://www.verdaccio.org/docs/docker/)) :

```ini
@my-company:registry=https://npm.example.com/
```

Connectez-vous avec un compte disposant des droits de publication (en CI, injectez les identifiants via des secrets protégés ; ne commitez jamais de tokens dans les fichiers sources du dépôt ni dans `.npmrc`) :

```bash
npm login --registry https://npm.example.com/
npm whoami --registry https://npm.example.com/
```

### 2. Préparer le manifeste du plugin et le nom du paquet

Conservez le répertoire `packages/app-plugin-announcements/` et assurez-vous que le manifeste préalable à la publication est cohérent :

| Emplacement | Ajustement |
| --- | --- |
| `package.json` du plugin | Vérifier que `name` vaut `@my-company/app-plugin-announcements`, définir la `version` de publication et retirer `private: true` |
| `publishConfig` | Ajouter `"registry": "https://npm.example.com/"` dans l'objet `publishConfig` **existant** ; ne jamais écraser `publishConfig.exports` ni `publishConfig.imports` |
| Déclarations client / serveur | Mettre à jour `packageName`, les espaces de noms de traduction, les tests et les références au nom du paquet dans `skills/` |
| Fichiers de l'application hôte | Si vous avez renommé le paquet, mettre à jour le `package.json` racine (en conservant `workspace:*`) et les chemins d'import `plugins.ts` de chaque surface, puis exécuter `pnpm install` |

> Lors de la création d'un nouveau plugin destiné au partage, transmettez directement le nom complet du paquet à `pnpm create @nocobase/plugin@beta @my-company/app-plugin-announcements ...` pour éviter d'avoir à le renommer par la suite. Si le plugin dépend d'autres paquets du workspace, publiez d'abord ces dépendances.

### 3. Vérifier et inspecter l'archive tarball

Exécutez le contrôle complet depuis la racine de l'application et empaquetez l'archive pour inspecter son contenu réel :

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm --filter @my-company/app-plugin-announcements pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-plugin-announcements-0.1.0.tgz
tar -xOf artifacts/my-company-app-plugin-announcements-0.1.0.tgz package/package.json
```

Liste de contrôle :

- Les entrées publiques telles que `./client`, `./server` et `./cli` pointent vers des fichiers qui existent réellement dans l'archive.
- L'archive ne contient aucune source `database/` (uniquement `dist/database/` compilé et `.manifest.json`), ni aucune configuration d'application, secret ou `CHANGELOG.md`.
- Le `package.json` empaqueté ne contient aucun protocole `workspace:` ni `catalog:` non résolu ; ne commitez jamais d'archives `.tgz` dans Git.

### 4. Publier et vérifier l'installation dans une autre application

Prévisualisez avec une simulation avant de publier :

```bash
pnpm --filter @my-company/app-plugin-announcements publish --dry-run
pnpm --filter @my-company/app-plugin-announcements publish
npm view @my-company/app-plugin-announcements@0.1.0 version --registry https://npm.example.com/
```

Vérifiez l'installation et le comportement au runtime depuis **la racine d'une autre application cible créée avec `create-app`** :

1. Configurez `@my-company:registry=https://npm.example.com/` dans le fichier `.npmrc` de l'application cible et connectez-vous avec un compte en lecture seule.
2. Si le délai minimal d'âge de publication de pnpm bloque le paquet fraîchement publié, ajoutez votre propre scope dans le fichier `pnpm-workspace.yaml` de l'application cible :

```yaml
minimumReleaseAgeExclude:
  - '@my-company/*'
```

3. Prévisualisez, installez et enregistrez le plugin, puis vérifiez à la fois le mode développement et le build de production :

```bash
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0
pnpm dev
# Vérifier le build de production dans un autre terminal
pnpm build
```

Pour les versions suivantes, incrémentez `version` et publiez une nouvelle version plutôt que d'écraser une version déjà publiée. Les applications consommatrices se mettent à jour avec `pnpm nocobase plugin update`, puis recompilent et redéploient (voir [Référence CLI](../../reference/cli.md)).

## Documentation associée

- Exécuter les tests de plugin et listes de contrôle avant livraison : [Tests](testing.md)
- Métadonnées de paquet, `publishConfig.exports` et règles de liste `files` : [Structure d'un plugin](../start/plugin-structure.md)
- Distribuer des Skills IA dans les paquets de plugins publiés : [Skills de plugin](plugin-skills.md)
- Commandes côté application consommatrice (`plugin register`, `plugin update`) : [Référence CLI](../../reference/cli.md)
