---
title: Cycle de vie et hôte
metaDescription: "Maîtrisez les états et verrous du cycle de vie des portails NocoBase 3, la libération des ressources persistantes via start(onStop), la politique hôte PortalPolicy et les contrôles programmatiques, ainsi que la personnalisation des pages et API du Portal Center avec plugin eject."
---

Les portails se compilent et se déploient avec leur application hôte ; les opérations d'installation, de mise à niveau, d'activation/désactivation et de désinstallation agissent sur les paquets de portails déjà enregistrés dans le build en cours d'exécution. Pour les opérations côté administrateur dans l'interface, consultez le [manuel utilisateur Multi-portal](../../manual/platform/multi-portal.md). Ce guide couvre la machine à états d'exécution, la libération des ressources, la politique hôte (`PortalPolicy`), les contrôles programmatiques et la personnalisation du code source du Portal Center.

## Machine à états d'installation, état d'accès et verrou de cycle de vie

### Six états de cycle de vie et le drapeau indépendant `enabled`

Chaque portail enregistré suit six états de cycle de vie d'installation ainsi qu'un drapeau d'accès `enabled` indépendant de `installed` :

| État / champ | Signification et comportement |
| --- | --- |
| `uninstalled` | Non installé ou déjà désinstallé ; le point d'entrée UI comme les API métier sont indisponibles |
| `installing` | Installation engagée ; vérification des dépendances, exécution des migrations et seeds en attente ou démarrage des ressources |
| `installed` | Installation achevée ; accessible aux appelants autorisés lorsque l'habilitation hôte est satisfaite et que `enabled !== false` |
| `upgrading` | Un portail déjà installé applique de nouvelles migrations ou de nouveaux seeds au redémarrage de l'application |
| `uninstalling` | Arrêt des ressources d'exécution enregistrées et fermeture de l'accès au portail |
| `failed` | La dernière opération de cycle de vie a échoué ; le portail reste indisponible et enregistre `errorStep` |
| `enabled` (drapeau d'accès) | Indépendant de `installed` : la désactivation bloque immédiatement tous les points d'entrée et actions métier tout en conservant l'état d'installation, les ressources en cours d'exécution, les droits, les données métier et l'historique des migrations |

Seul un portail ayant terminé son installation, demeurant activé et satisfaisant la politique d'habilitation de l'hôte est disponible. Les installations incomplètes ou en échec ne deviennent jamais actives.

### Installation, mise à niveau, désinstallation et reprise sur échec

Toutes les transitions de cycle de vie des portails s'exécutent en série sous `withLifecycleLock(...)` sur `portalCenterServiceToken` :

- **Installation** : vérifie que chaque prérequis dans `dependencies` est déjà installé, exécute les migrations et seeds en attente propres au portail sur chaque connexion nommée déclarée (voir [Extensions base de données](extensions/database.md)), puis appelle `start(onStop)` pour activer les ressources d'exécution.
- **Mise à niveau au redémarrage** : au redémarrage de l'application, les migrations et seeds en attente s'exécutent uniquement pour les portails déjà à l'état `installed`, et les opérations incomplètes précédemment engagées reprennent. L'ajout d'un nouveau paquet de portail lors d'une mise à niveau ne l'installe pas automatiquement.
- **Désinstallation** : invoque les callbacks `onStop` enregistrés dans l'ordre inverse pour libérer les ressources d'exécution, passe `installed` à `false` et ferme l'accès tout en **conservant l'intégralité des données métier, des enregistrements de configuration et de l'historique des tâches de base de données**. Elle ne supprime ni le code du paquet ni le schéma. Tout portail dépendant installé bloque la désinstallation de son prérequis.
- **Enregistrement des échecs et reprise sûre** : tout échec positionne `status` à `failed` et consigne l'étape fautive dans `errorStep` (`dependencies`, `stop`, `database` ou `start`). Après avoir corrigé la dépendance manquante, la connexion base de données, l'erreur de tâche ou l'échec de démarrage, déclenchez le chemin de reprise pris en charge pour repartir de l'historique des tâches enregistré sur chaque connexion. **Ne modifiez jamais manuellement les tables internes `portal*`, n'effacez jamais l'historique d'exécution et ne réécrivez jamais les sommes de contrôle.**

## Gérer les ressources d'exécution persistantes avec `start(onStop)`

Acquérez les minuteries, abonnements, écouteurs ou connexions persistantes propres au portail à l'intérieur du callback optionnel `start(onStop)` de `portalCenterService.register(...)`. Ne démarrez jamais de boucles d'arrière-plan directement dans `register()` :

```ts
// server/providers/portal-provider.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      async start(onStop) {
        let timer: ReturnType<typeof setInterval> | undefined;
        let client: { close(): Promise<void> } | undefined;

        // Enregistrer le nettoyage AVANT d'acquérir les ressources afin qu'un échec partiel libère proprement
        onStop(async () => {
          if (timer) clearInterval(timer);
          if (client) await client.close();
        });

        client = await connectInventoryStream();
        timer = setInterval(() => {
          void syncStockSnapshots();
        }, 60_000);
      },
    });
  }
}
```

- **Enregistrer `onStop` avant l'acquisition** : si `start()` lève une exception en cours de route, lors de la désinstallation du portail ou lors de l'arrêt propre du serveur, les gestionnaires de nettoyage enregistrés s'exécutent dans l'ordre LIFO pour libérer les ressources allouées.
- **Maintenir `register()` sans effets de bord d'exécution** : `register()` s'exécute au démarrage pour tous les portails enregistrés, y compris ceux non installés. Garder l'acquisition des ressources dans `start(onStop)` garantit que les ressources démarrent uniquement une fois l'installation terminée et s'arrêtent proprement lors de la désinstallation.

### Verrous de cycle de vie et ressources par processus en déploiement multi-processus

- **État partagé inter-processus** : le verrou de cycle de vie (adossé à une table de verrou sur la base de données par défaut), l'état d'installation et l'historique des migrations sont partagés entre tous les processus connectés à la même base de données par défaut, empêchant les installations concurrentes ou l'exécution en double des tâches.
- **Portée par processus des ressources** : `start(onStop)` gère les ressources uniquement au sein du processus où il s'exécute. Les applications déployées avec plusieurs réplicas ou des processus Worker séparés devant activer des écouteurs locaux pour des portails nouvellement installés doivent coordonner cette activation via leur workflow de déploiement ou de redémarrage des Workers.

## Politique hôte (`PortalPolicy`) et pilotage programmatique du cycle de vie

Lorsqu'une application hôte contrôle la visibilité des portails, l'éligibilité à l'installation ou les écritures d'administration selon des abonnements, des licences ou des états de facturation, enregistrez une `PortalPolicy` et utilisez les API programmatiques de cycle de vie.

### Enregistrer une `PortalPolicy` en lecture seule

Enregistrez une unique `PortalPolicy` sur `portalCenterServiceToken` dans l'appel `ServiceProvider.register()` de l'hôte — après l'enregistrement du service Multi-portal et avant l'exécution des tâches de base de données (enregistrer une seconde politique lève une erreur ; voir [Services et conteneur](../app/server/services-and-container.md)) :

```ts
// Application hôte : server/providers/portal-policy.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  portalCenterServiceToken,
  type PortalPolicy,
} from '@nocobase/app-plugin-multi-portal/server';

const hostPortalPolicy: PortalPolicy = async ({ portal, connection }) => {
  const state = await hostEntitlements.forPortal(connection, portal.id);
  return {
    entitled: state === 'active' || state === 'grace',
    canInstall: state === 'active',
    canManage: state === 'active',
    canUninstall: state === 'active' && !isLockedByHost(portal.id),
  };
};

export class HostPortalPolicyProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'host-portal-policy';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .registerPolicy(hostPortalPolicy);
  }
}
```

Maintenez ce callback **strictement en lecture seule** et disponible dès le démarrage de la base de données. Utilisez toujours la `connection` fournie pour les lectures locales afin que le callback participe à la transaction active de l'appelant lorsqu'une transaction est ouverte.

| Drapeau de décision | Valeur par défaut | Effet |
| --- | --- | --- |
| `entitled` | Requis | Détermine si le portail apparaît dans le catalogue d'administration et les éditeurs de rôles / clés API ; l'accès des membres exige en plus l'installation, `enabled !== false` et les droits de l'appelant |
| `canInstall` | Par défaut `entitled` | Détermine si les **nouvelles installations** sont autorisées via l'API de gestion, les tâches de base de données ou la synchronisation hôte (effectif uniquement si `entitled` vaut `true`) |
| `canManage` | Par défaut `entitled` | Contrôle les écritures interactives sur l'installation, l'état d'accès et les paramètres du portail ; l'installation interactive exige à la fois `canInstall` et `canManage` |
| `canUninstall` | Suit `canManage` si omis | Lorsqu'il vaut explicitement `false`, bloque la désinstallation interactive même si d'autres écritures d'administration sont autorisées |

Sans `PortalPolicy` enregistrée, l'application utilise son comportement par défaut pour le catalogue et l'installation. Les points d'entrée serveur — dont le dispatcher `/api/portals/<key>/*` et la surface d'autorisation du portail — réévaluent les décisions de politique à chaque opération (voir [Permissions et limites](permissions-and-isolation.md) et [Extensions serveur](extensions/server.md)).

### Appliquer une période de grâce en lecture seule et une révocation

Pour imposer une période de grâce en lecture seule avant l'expiration d'une habilitation :

- **Pendant la période de grâce** : retournez `entitled: true`, `canInstall: false` et `canManage: false`. Les membres autorisés peuvent continuer à consulter le portail et les administrateurs disposant des droits de gestion des rôles peuvent toujours ajuster les droits sur les portails habilités. Les nouvelles installations et les écritures de gestion interactives sont bloquées, tandis qu'une installation déjà achevée peut encore se rétablir au redémarrage ou via `ensureInstalled`. Appliquez la règle de lecture seule de l'hôte dans chaque commande métier d'écriture protégée (ainsi que dans les points d'entrée équivalents des tâches en arrière-plan).
- **En cas de révocation ou d'expiration** : retournez `entitled: false`. Le portail est immédiatement retiré du catalogue et des points d'entrée membres, et les appels directs aux API métier sont rejetés à la fois par la surface du portail et par le dispatcher. Les droits de rôles enregistrés et l'état `enabled` restent intacts afin qu'un renouvellement restaure l'accès sans perte.

### Synchronisation programmatique, endpoint d'état d'accès et préinstallation sur base vierge

Les intégrations hôtes disposent de quatre points d'entrée pris en charge pour l'orchestration automatisée et la configuration de déploiement :

- **Synchroniser l'installation après attribution (`ensureInstalled`)** : dans les hôtes managés, gardez les portails enregistrés avec `defaultInstalled: false`. Une fois l'attribution validée par l'hôte, appelez `await portals.ensureInstalled(portalId)` **en dehors de toute transaction ouverte ou de tout verrou de cycle de vie**. La méthode acquiert le verrou partagé de cycle de vie, retourne immédiatement si le portail est déjà installé, ou vérifie l'éligibilité et exécute migrations, seeds et activation. Inspectez le `status` et l'`errorStep` retournés, puis relancez après résolution de tout échec ou conflit de verrou.
- **Basculer l'état d'accès par programme (`setEnabled`)** : acquérez `withLifecycleLock` et mettez à jour dans une transaction base de données via `portals.setEnabled(id, { enabled, revision }, tx, subject)` :

```ts
await portals.withLifecycleLock(() =>
  connection.transaction((tx) =>
    portals.setEnabled(
      portalId,
      { enabled: false, revision },
      tx,
      operatorUserId,
    ),
  ),
);
```

- **Endpoint de gestion de l'état d'accès** : appelez `PUT /api/portalCenter/portals/{id}/accessState` (avec `{id}` encodé pour l'URL via `encodeURIComponent`), en envoyant `{ enabled, revision }` dans le corps JSON et un en-tête `Idempotency-Key`. Cet endpoint exige l'action `install` de `multiPortal.management` et l'accord `canManage` de l'hôte. Les reçus d'idempotence s'appuient sur la table `mutationReceipts` du modèle hôte : conservez cette migration intacte. La désactivation bloque tout accès des membres, clés API et agents tout en préservant l'état d'installation, les ressources actives, les droits, les données métier et l'historique des migrations ; la synchronisation préserve la valeur `enabled` enregistrée.
- **Préinstallation sur base vierge dans les hôtes autonomes** : si un déploiement autonome préinstalle un ensemble initial de portails sur une toute nouvelle base de données, appelez `seedPortalInstallation(context, portalId, true)` dans un seed d'initialisation détenu par l'hôte tout en conservant `defaultInstalled: false` sur chaque paquet de portail. Sur une base déjà initialisée, ce seed ne se réexécute pas, de sorte que les portails ajoutés lors de mises à niveau ultérieures restent non installés jusqu'à installation explicite (voir [Données initiales et jeux d'exemple](../app/database/seeds.md)).

## Personnaliser les pages et API du Portal Center (`plugin eject`)

Lorsqu'une application hôte doit personnaliser les pages intégrées ou les endpoints d'administration du Portal Center, utilisez `nocobase plugin eject` pour reprendre uniquement des unités précises tout en laissant le reste de `@nocobase/app-plugin-multi-portal` géré par le paquet (voir [Personnalisation du code source](../plugins/delivery/source-customization.md)).

Listez toutes les unités éjectables déclarées par Multi-portal :

```bash
pnpm nocobase plugin eject multi-portal --list
```

Le plugin déclare 3 pages client éjectables et 5 opérations serveur éjectables :

| Côté | Clé de l'unité éjectable | Rôle |
| --- | --- | --- |
| Page client | `myPortals` | Page My portals destinée aux membres |
| Page client | `workbenchRedirect` | Redirection de compatibilité vers My portals |
| Page client | `portalCatalog` | Page d'administration Settings › Portals |
| Opération serveur | `portalsCatalogue` | Lister les portails du catalogue d'administration |
| Opération serveur | `portalRoleModuleOptions` | Lister les options de portails pour les éditeurs de rôles et de clés API |
| Opération serveur | `portalsListMyPortals` | Lister les portails actifs accessibles au membre connecté |
| Opération serveur | `portalsInstallation` | Installer ou désinstaller un portail |
| Opération serveur | `portalsUpdateAccessState` | Activer ou désactiver un portail |

Par exemple, éjectez à la fois la page de liste des portails membres et son endpoint serveur associé :

```bash
pnpm nocobase plugin eject multi-portal myPortals portalsListMyPortals
```

Respectez deux règles lors de l'édition des fichiers éjectés afin que les futures mises à niveau restent faciles à maintenir :

- **Réutilisez les exports publics du plugin plutôt que de dupliquer les internals** :
  - Les pages client réutilisent `MyPortalsView`, `useMyPortals`, `PortalCatalog` et `MY_PORTALS_PATH` depuis `@nocobase/app-plugin-multi-portal/client/pages`.
  - Les endpoints serveur réutilisent `portalCenterServiceToken`, `info`, `mutation`, `requirePermission`, `requestPortalLocale` et les schémas (`ModuleOptionsQuery`, `PortalParams`, `enabledInput`, `installationInput`, `installationView`) depuis `@nocobase/app-plugin-multi-portal/server/route-kit`.
- **Préservez le contrat public et vérifiez** : conservez à l'identique la méthode HTTP, le chemin, l'`operationId` et les gardes d'authentification/autorisation de la route, puis lancez le contrôle des surcharges et les tests de l'application avant livraison (voir [Tests](delivery/testing.md)) :

```bash
pnpm nocobase plugin eject --check
```

## Documentation associée

- Contrôles d’accès, politiques de données et blocage des portails désactivés : [Permissions et limites](permissions-and-isolation.md)
- Migrations de base en cycle de vie, reprise d’erreur et rétention à la désinstallation : [Extensions base de données](extensions/database.md)
- Contrat général `nocobase plugin eject` et contrôles de compatibilité : [Personnalisation du code source](../plugins/delivery/source-customization.md)
- Liste de contrôle de bout en bout du cycle de vie d’un portail : [Tests](delivery/testing.md)
