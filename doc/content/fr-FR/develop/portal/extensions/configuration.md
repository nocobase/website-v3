---
title: Extensions configuration
metaDescription: "Apprenez les conventions de configuration propres aux portails dans NocoBase 3 : séparer les métadonnées statiques package.json#nocobase.portal de la configuration runtime, enregistrer les portails avec leur nom complet de paquet, lire à chaque requête dans definePortalApiRoutes et conserver la configuration à la désactivation et à la désinstallation."
---

En tant que domaine métier indépendant monté dans une application hôte, un portail Enterprise doit lui aussi gérer des paramètres d'exécution tels que des identifiants externes, des seuils de délai d'expiration et des indicateurs de fonctionnalités. Les portails partagent exactement la même infrastructure `AppConfig` que les plugins standards, incluant les fabriques de configuration, le montage sans modèle, `sectionSettings()`, les variantes dynamiques et les migrations du magasin de configuration (voir [Développement de plugins > Extensions configuration](../../plugins/extensions/configuration.md) et [Configuration serveur](../../app/server/configuration.md)).

Les portails diffèrent toutefois légèrement des plugins classiques par leurs métadonnées d'identité, l'enregistrement des paquets et les cycles de vie de désactivation/désinstallation. Cette page présente ces trois conventions propres aux portails afin que vous puissiez faire le lien rapidement après avoir assimilé la configuration des plugins.

## 1. Séparer les métadonnées statiques `nocobase.portal` de la configuration runtime

Les portails comportent une couche supplémentaire de métadonnées d'identité statiques figées au démarrage. Ne la confondez pas avec la configuration d'exécution :

| Type de configuration | Propriétaire et point d'entrée | Usage recommandé |
| --- | --- | --- |
| **Métadonnées d'identité statiques du portail** | `nocobase.title`, `nocobase.description` et `nocobase.portal` dans `package.json` | Nom du portail, résumé, `key` d'URL, `icon` et `tone` (voir [Structure d'un portail](../start/portal-structure.md)) |
| **Configuration runtime serveur et client** | `defineServerPlugin({ config })` (marquez `public: true` les champs lisibles côté navigateur) et en option `defineClientPlugin({ config })` | Paramètres de déploiement, identifiants externes, seuils modifiables à chaud et hooks de code côté navigateur |
| **Tables métier du portail** | `database/main/migrations/` | Règles métier multi-enregistrements, modèles et données cloisonnées par rôle (voir [Extensions base de données](database.md)) |

Le nom, la description, l'icône et la teinte du portail affichés dans **System settings › Portals** proviennent des métadonnées statiques de `package.json`, et non de la configuration runtime `AppConfig` :

![Liste System settings › Portals : le nom, la description, l'icône et la teinte proviennent des métadonnées statiques package.json#nocobase.portal, indépendamment de l'état d'installation et de la configuration runtime](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

- **Ne placez jamais de paramètres runtime mutables ni de secrets dans `package.json`** : `nocobase.portal` est validé strictement par `@nocobase/portal-metadata` ; toute clé inconnue déclenche `PortalManifestError`, et ces métadonnées sont embarquées avec les manifestes de routes client.
- **Ne lisez ni n'écrivez jamais `config.yml` directement et ne lisez pas `process.env` à la volée** : déclarez les correspondances `env` dans les `fields` de `defineAppConfig()` et lisez les valeurs via `app.config`.

## 2. Montage sans modèle et enregistrement par nom complet de paquet

Montez votre fabrique de configuration sans effets de bord directement via `config` dans le fichier `server/plugin.ts` du portail. Vous n'avez besoin ni d'un répertoire `templates/` ni de `nocobase.appConfig` dans le paquet du portail (`package.json` ne conserve que l'identité du portail sous `nocobase.portal`) :

```ts
// packages/app-portal-inventory/server/plugin.ts
import path from 'node:path';
import { defineServerPlugin, type AppServerPlugin } from '@nocobase/app-server/plugins';
import { defineInventoryConfig } from './config.js';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    inventory: defineInventoryConfig(),
  },
  serviceProviders,
  routes: [routes],
  database: { connections: { main: {} } },
});

export default plugin;
```

> [!IMPORTANT]
> Passez toujours le **nom complet avec scope du paquet** (par exemple `@nocobase/app-portal-inventory`) lorsque vous exécutez `plugin register` ou `plugin unregister`. Les noms courts se développent en `@nocobase/app-plugin-*` et ne correspondent pas aux paquets de portails.

Après l'enregistrement, validez la configuration à l'aide des commandes CLI standards (les dossiers `server/config/` et `client/config/` de l'hôte ne requièrent aucune modification sauf si l'hôte crée un fichier de section du même nom pour surcharger les valeurs par défaut) :

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section inventory
```

## 3. Lectures sûres dans les routes de portail et conservation à la désactivation/désinstallation

### Lire à chaque requête dans `definePortalApiRoutes`

`definePortalApiRoutes({ manifest, createRouter: (app) => ... })` reçoit `AppPluginApplication`. Appelez `app.config.get()` à l'intérieur de chaque gestionnaire de requête plutôt que de mettre en cache les champs `writable` dans la fermeture externe de `createRouter`, afin que les modifications `apply: 'live'` prennent effet immédiatement (`liveMode: 'read-on-use'` est le mode par défaut et ne nécessite aucun abonnement manuel) :

```ts
// packages/app-portal-inventory/server/routes.ts
const routes: AppApiRouteContribution<AppPluginApplication> = definePortalApiRoutes({
  manifest,
  createRouter: (app) => {
    const authz = app.container.resolve(authorizationToken);
    return new Hono<PortalApiEnv>().get('/materials', authz.guard(MATERIALS.view), async (c) => {
      // Lire à chaque requête afin que les mises à jour à chaud prennent effet immédiatement
      const config = app.config.get<InventoryConfig>('inventory');
      return c.json({
        data: [],
        meta: { pageSize: config?.defaultPageSize ?? 20 },
      });
    });
  },
});
```

Si un portail maintient une connexion persistante ou un client planifié et met la configuration en cache dans `start(onStop)`, déclarez `liveMode: 'subscribe'` sur la section, abonnez-vous via `app.config.subscribe()` et désabonnez-vous dans `onStop`.

### Conserver la configuration enregistrée lors de la désactivation et de la désinstallation

Lorsque vous désactivez ou désinstallez un portail dans la gestion des portails, le système arrête ses ressources persistantes et bloque tout accès aux pages et aux API, mais **ne supprime pas les valeurs de configuration enregistrées du portail** :

![Boîte de dialogue de confirmation de désinstallation d'un portail : les données métier et la configuration runtime sont conservées à la désinstallation et restaurées automatiquement à la réinstallation](https://static-docs.nocobase.com/v3/core/multi-portal/manage/uninstall.png)

- Les fichiers de surcharge de l'hôte, les sections de `config.yml` et les surcharges `writable` enregistrées par l'administrateur dans `configEntries` restent tous intacts et s'appliquent à nouveau automatiquement dès que le portail est réactivé ou réinstallé.
- Lorsqu'une version ultérieure renomme ou supprime un chemin `writable`, utilisez les assistants de migration standards des plugins issus de `@nocobase/app-plugin-config/server/migration` pour migrer les valeurs stockées et les secrets scellés (voir [Développement de plugins > Extensions configuration](../../plugins/extensions/configuration.md) et [Cycle de vie et hôte](../lifecycle-and-host.md)).

## Documentation associée

- Fabriques de configuration double côté sans modèle, règles de surcharge, variantes dynamiques et migrations de mise à niveau : [Développer des plugins › Extensions de configuration](../../plugins/extensions/configuration.md)
- Bases de la configuration serveur et client au niveau applicatif : [Serveur › Configuration](../../app/server/configuration.md), [Client › Configuration](../../app/client/configuration.md)
- Points d'entrée serveur et extensions base de données des portails : [Extensions serveur](server.md), [Extensions base de données](database.md)
