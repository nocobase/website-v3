---
title: Multi-app
metaDescription: "Séparez des systèmes métier indépendants avec NocoBase Enterprise Multi-app : artefacts de build centralisés, nœuds d'exécution, instances à la demande, SSO pour applications externes, My Apps et sélecteur d'en-tête, et frontières de permissions claires."
minimumEdition: enterprise
---

Utilisez **Multi-app** lorsque des systèmes tels que le CRM, l'exécution d'entrepôt et la finance nécessitent des équipes distinctes, des bases de données et configurations indépendantes et leur propre rythme de livraison — tout en permettant aux collaborateurs de se connecter une seule fois avec un compte plateforme unique et de basculer sans friction d'une application à l'autre.

## Rôles et concepts clés

Multi-app associe une **application principale (Main app)** à autant d'**applications enfants (child apps)** et d'**applications externes** indépendantes que nécessaire :

::figure architecture-style+architecture-apps | L'application principale gère les comptes, le SSO et l'hébergement ; chaque application enfant s'exécute de façon autonome avec sa propre base de données.

| Concept | Responsabilité |
| --- | --- |
| **Main app** | Plan de contrôle et point d'entrée unifié : comptes plateforme, SSO plateforme OIDC, **My Apps** et **Settings › Application hosting** |
| **Application enfant hébergée** | Application Enterprise développée indépendamment avec sa propre base de code, sa base de données, sa configuration et ses versions (peut aussi activer [Multi-portal](multi-portal.md) en interne) |
| **Artefacts de build et versions** | Archives de build immuables téléversées ; une même version peut être déployée dans plusieurs instances isolées |
| **Nœuds d'exécution (Runtime nodes)** | Serveurs hébergeant les instances — le **Local Host** intégré et des **nœuds distants** rattachés via le démon léger de nœud |
| **Applications externes** | Applications NocoBase autonomes, outils tiers compatibles OIDC ou applications web classiques hébergées ailleurs et enregistrées pour un accès unifié et un SSO plateforme optionnel |

Le cycle d'hébergement standard suit cet enchaînement : **téléverser un artefact de build immuable → créer une instance isolée sur un nœud d'exécution → accorder l'accès par rôle → ouvrir depuis My Apps avec authentification unique**. Téléverser une nouvelle version ne modifie jamais automatiquement les instances en cours d'exécution.

> Multi-app est une fonctionnalité Enterprise (obtenez une licence commerciale via le portail client NocoBase). Demandez à votre agent de code d'initialiser une Main app, une application enfant ou d'activer Multi-app sur un projet Enterprise existant. Avant la mise en production, figez une origine publique stable et relayez aussi bien le chemin de la Main app que les chemins de montage des applications enfants (WebSocket inclus) via votre [reverse proxy](../operations/deployment/reverse-proxy.md).

## Héberger des applications enfants

Les administrateurs gèrent **Build artifacts, Application instances, External applications, Runtime nodes et Deployment records** sous **Settings › Application hosting**.

### 1. Artefacts de build et versions immuables

Sous **Application hosting › Build artifacts**, téléversez les archives des applications enfants directement dans la console ou poussez-les automatiquement depuis la CI / la CLI de déploiement :

![Settings › Application hosting › Build artifacts listant les paquets, la dernière version, le nombre de versions et d'instances, ainsi que le bouton Upload build artifact](https://static-docs.nocobase.com/v3/manual/platform/multi-app-build-artifacts.webp)

- Les versions publiées sont immuables ; consultez pour chacune l'OS cible, l'architecture CPU, la version Node.js requise et les variables déclarées.
- Dépréciez les anciennes versions pour empêcher toute nouvelle création ou mise à niveau vers elles (sans perturber les instances actives), restaurez-les si besoin, ou supprimez-les lorsqu'aucune instance ni aucun historique ne les référence plus.

### 2. Instances : configuration à chaud, mise en veille à la demande et suppression sûre

Lors de la création d'une instance sous **Application instances**, choisissez le paquet, la version et le nœud, puis attribuez une **base de données isolée** (SQLite pour des essais rapides ; une base PostgreSQL ou MySQL dédiée par instance en production). Une fois le premier déploiement terminé, **notez le mot de passe administrateur initial** affiché dans la notice de l'instance (une fois accusé réception, la Main app ne le conserve plus).

Les opérations courantes du cycle de vie s'exécutent directement depuis la page de détail de l'instance :

- **Démarrer, arrêter, redémarrer et mise en veille à la demande** : l'arrêt préserve toutes les données et la configuration. Les instances inactives ou à faible trafic peuvent s'arrêter automatiquement pour libérer la mémoire et se réveiller à la visite suivante.
- **Mises à jour de configuration sans redémarrage** : prévisualisez l'effet des modifications avant d'enregistrer — les réglages dynamiques s'appliquent à chaud sur l'instance active **sans redémarrage**, tandis que les changements d'environnement ou de démarrage demandent une confirmation de sauvegarde puis redéploient proprement.
- **Mises à niveau contrôlées, sauvegardes et migration** : mettez à niveau les instances vers de nouvelles versions selon votre calendrier, exécutez des sauvegardes ou restaurations complètes lorsque les outils de base de données sont présents sur le nœud, ou migrez des instances entre nœuds en ligne.
- **Suppression sûre** : supprimer une instance retire les ressources d'exécution tout en **conservant les données persistantes** par défaut ; effacer les données locales exige de cocher explicitement l'option de nettoyage et de ressaisir l'identifiant de l'instance.

### 3. Nœuds locaux et distants, approbations et journaux

Sous **Application hosting › Runtime nodes**, supervisez la disponibilité de chaque nœud, son adresse d'écoute, son nombre d'instances actives et sa charge mémoire :

![Application hosting › Runtime nodes affichant Local Host et plusieurs nœuds distants de production et de préproduction avec charge en direct, nombre d'instances et bouton Add remote node](https://static-docs.nocobase.com/v3/manual/platform/multi-app-runtime-nodes.webp)

- **Local Host** : démarre automatiquement aux côtés de la Main app pour un hébergement prêt à l'emploi.
- **Nœuds distants** : cliquez sur **Add remote node** et suivez l'assistant pour installer le démon léger sur des serveurs Linux supplémentaires ; le trafic navigateur continue de transiter par le point d'entrée unifié de la Main app.
- **Politiques de nœud et validation de déploiement** : activez ou suspendez l'acceptation de nouveaux déploiements sur un nœud, configurez la récupération mémoire sous tension ou activez la **validation de déploiement** — imposant qu'un **second** administrateur autorisé approuve créations, mises à niveau, modifications de configuration et suppressions (l'initiateur ne peut jamais s'auto-approuver).
- **Deux flux de journaux distincts** : consultez **Deployment records / deployment logs** pour les problèmes de décompression, de migration ou d'activation (un déploiement interrompu peut être repris depuis son enregistrement) ; consultez **Runtime logs** de l'instance pour les erreurs applicatives.

## Rattacher des applications externes

Les systèmes exploités de manière autonome sur d'autres serveurs n'ont pas besoin d'être migrés vers l'hébergement intégré — enregistrez-les sous **Application hosting › External applications** :

![Application hosting › External applications présentant BI Analytics via Platform SSO et Partner Portal via Own sign-in](https://static-docs.nocobase.com/v3/manual/platform/multi-app-external-apps.webp)

| Méthode de connexion | Cas d'usage idéal | Ce que fournit la plateforme |
| --- | --- | --- |
| **Own sign-in (lien)** | Applications web, SaaS tiers ou outils conservant leur propre authentification | Carte d'entrée dans **My Apps** ouvrant l'URL cible |
| **Platform SSO** | Applications NocoBase autonomes ou systèmes tiers compatibles OIDC | Identifiants client OIDC dédiés (secret affiché une seule fois à l'émission) pour une authentification unique |

Désactiver une entrée externe masque sa carte et bloque les nouvelles connexions SSO sans toucher au système externe ; la détacher révoque son client OIDC et efface toutes les attributions de rôles.

## My Apps, sélecteur d'en-tête et frontières de permissions

### Lanceur unifié et bascule transparente

Les membres ouvrent **My Apps** depuis la barre latérale principale pour lancer toutes les applications enfants hébergées et les applications externes qui leur sont accordées :

![Espace My Apps présentant les applications enfants hébergées et externes avec les badges Hosted/External et Platform sign-in/Own sign-in](https://static-docs.nocobase.com/v3/manual/platform/multi-app-my-apps.webp)

Depuis n'importe quelle application enfant reliée via Platform SSO, cliquez sur le **sélecteur d'application (App switcher)** en haut à droite pour rejoindre directement une autre application autorisée ou revenir à **My Apps** sans ressaisir vos identifiants :

![Sélecteur d'application dans l'en-tête d'une application enfant hébergée permettant de basculer entre applications autorisées tout en conservant les utilisateurs et rôles propres à l'application enfant](https://static-docs.nocobase.com/v3/manual/platform/multi-app-child-switcher.webp)

### Attributions d'applications par rôle et interrupteurs indépendants entrée / SSO

Sous **Settings › Roles & permissions**, ouvrez l'onglet **Applications** d'un rôle pour activer ou désactiver l'accès à chaque instance hébergée ou application externe :

![Onglet Roles & permissions › Applications permettant de basculer l'accès d'un rôle aux instances hébergées et applications externes](https://static-docs.nocobase.com/v3/manual/platform/multi-app-role-applications.webp)

- Par défaut, tout nouveau rôle ordinaire ne dispose d'aucun accès applicatif ; les [clés API](../foundation/api-keys.md) à périmètre restreint ne peuvent sélectionner que les applications auxquelles leur créateur a accès.
- Sur la carte d'accès plateforme de chaque instance ou application externe, **Platform entry** et **Platform SSO** sont deux interrupteurs indépendants : désactiver l'entrée masque l'accès, tandis que désactiver le SSO conserve les identifiants intacts et bascule sur la connexion locale de l'application enfant.

### Frontière de sécurité : connexion unifiée ≠ permissions enfant

- **Platform SSO prouve uniquement l'identité — il n'accorde jamais de permissions métier ou d'administration dans les applications enfants.** Un administrateur de la Main app ne devient pas automatiquement administrateur d'une application enfant.
- Une fois connecté via SSO, ce qu'un membre peut consulter ou modifier dans une application enfant dépend exclusivement des **Roles & permissions** propres à cette application enfant (comme illustré dans la capture du sélecteur ci-dessus).
- Chaque application enfant hébergée conserve une entrée de connexion locale de secours afin que son administrateur initial puisse configurer les rôles ou restaurer l'accès si le SSO plateforme est indisponible.

## Demander à votre agent de code de compiler et déployer des applications enfants

Demandez en langage naturel à votre agent de code d'empaqueter, téléverser et préparer vos déploiements depuis le dépôt de votre application enfant :

```prompt
Compile et téléverse notre application enfant « Warehouse Ops » sur notre plateforme principale, mets d'abord à jour l'instance de préproduction sur notre nœud de test, puis confirme qu'elle démarre proprement avant de m'indiquer comment déployer en production.
```

## Documentation associée

- Comparer Multi-portal, Multi-app et Multi-tenant : [Vue d'ensemble de la plateforme](overview.md)
- Séparer des espaces métier dans une même application : [Multi-portal](multi-portal.md)
- Livraison SaaS à instances dédiées : [Multi-tenant](multi-tenant/overview.md)
- Chemins proxy et relais WebSocket : [Configurer le reverse proxy et HTTPS](../operations/deployment/reverse-proxy.md)
- Contrôle d'accès par rôles et clés API : [Rôles et permissions](../foundation/roles-and-permissions.md) · [Clés API](../foundation/api-keys.md)
