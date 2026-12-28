---
title: Gestion des locataires
metaDescription: "Guide du cycle de vie client pour l'exploitation et le support fournisseur : provisionnement en 4 étapes pour les locataires de production, de test et privés, première connexion et mot de passe administrateur initial, mises à jour de portails et renouvellements à chaud en 30 secondes, mode lecture seule à expiration, dépannage audité et récupération depuis la corbeille."
minimumEdition: enterprise
---

Une fois vos versions d'applications et packs de portails prêts, les équipes d'exploitation et de relation client pilotent l'ensemble du cycle de vie de chaque client — de la mise en service et des montées en gamme jusqu'au dépannage et à la clôture — sous **Tenants**.

![Liste Tenants séparant les locataires Live et Test avec filtres rapides Private, Needs attention, Expiring in 30 days, Upgradable et Disabled, ainsi que les quotas utilisateurs, portails sous licence, versions et comptes à rebours d'expiration](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-list.webp)

## Provisionner de nouveaux locataires

Créez d'abord au moins un compte plateforme pour l'administrateur locataire du client sous **Accounts** (**laissez le rôle plateforme vide** — les rôles plateforme contrôlent uniquement l'accès à la console fournisseur et ne sont pas nécessaires pour le SSO locataire ; les collaborateurs standards du client sont gérés directement dans l'application locataire). Cliquez ensuite sur **New tenant** et suivez l'assistant en quatre étapes :

1. **Informations de base et mode de livraison** :
   - Choisissez l'usage (**Live** / **Test**) et le mode de déploiement (**Platform-hosted** / **Private deployment**) ;
   - Sélectionnez l'application et la version (les locataires Live n'acceptent que les versions **Released** ; les locataires Test peuvent utiliser des versions **Testing** ; l'application ne peut plus être modifiée après création) ;
   - Pour un locataire hébergé, choisissez un nœud de déploiement (les nœuds sains disposant de suffisamment de mémoire libre sont recommandés ; les nœuds en anomalie sont désactivés avec explication) et configurez la **base de données isolée** du locataire (SQLite convient pour des essais ; la production prend en charge des instances dédiées PostgreSQL, KingbaseES, MySQL, SQL Server, Oracle, Dameng et OceanBase — pré-créez une base vide ou un schéma dédié par client et cliquez sur **Test connection** ; ne partagez jamais une même base ou un même schéma entre plusieurs locataires).
2. **Portails et licence** : sélectionnez les portails souscrits (ou appliquez une **Common combination**), définissez les plafonds d'utilisateurs internes et externes (le plafond externe apparaît lorsque des portails externes sont sélectionnés), puis choisissez la date d'expiration de la licence.
3. **Connexion et administrateurs locataires** : laissez **Platform sign-in (SSO)** activé et sélectionnez le ou les comptes d'administrateur locataire du client (retirez votre propre compte si vous ne gérez pas l'application de ce client).
4. **Vérifier et provisionner** : pour les locataires hébergés, la plateforme exécute automatiquement **Save tenant & entitlements → Deploy isolated instance → Configure SSO → Issue license & install portals → Set admin & verify** (généralement ~1 minute sur un nœud local) :

![Écran de provisionnement terminé affichant les 5 étapes automatisées avec leurs durées, les informations de base, l'instance en cours d'exécution et la base PostgreSQL dédiée](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-create.webp)

- **Première connexion et mot de passe initial local** : une fois le provisionnement terminé, conservez le **mot de passe administrateur initial** du locataire (**affiché une seule fois**, utilisé pour la récupération d'urgence via `<tenant-url>/login?auth=local` si le SSO est indisponible ; pour un locataire hébergé, vous pouvez le réinitialiser depuis la fiche du locataire, où il est également affiché une seule fois). Lorsque l'administrateur client clique sur **Sign in with platform account**, sa première connexion lui attribue l'accès d'administrateur locataire — vérifiez la colonne **Sub-app** sous **Tenant admins** pour le confirmer.
- **Reprendre un provisionnement en échec ou changer de nœud** : si une étape échoue (mot de passe de base de données incorrect ou mémoire insuffisante sur le nœud, par exemple), consultez **Deployment log** ou cliquez sur **Diagnose**, corrigez la cause puis cliquez sur **Retry from failed step** (les ressources déjà créées sont réutilisées sans dupliquer d'instance). En cas de mémoire insuffisante, libérez de la mémoire et réessayez, ou cliquez sur **Switch node** pour un locataire n'ayant encore jamais démarré.
- **Garde-fous des locataires de test** : les locataires de test sont exclus des métriques de production et prennent en charge l'**isolation des flux sortants** (bloquant les vrais e-mails, SMS, messages instantanés et webhooks externes) ainsi que la **suppression automatique à expiration**. Depuis le menu **More › New test tenant** de n'importe quel locataire Live, le support peut également lancer un locataire de test à configuration équivalente pour reproduire un incident sans copier les données clients.
- **Livraison hors ligne en déploiement privé** : choisir **Private deployment** ignore l'hébergement et marque le locataire **Self-hosted**. Téléchargez le **fichier de licence hors ligne** signé et `nocobase-tenant.env` depuis **Delivery & versions**, remettez-les au client avec le paquet applicatif, puis **consignez la livraison**. Le client place `nocobase-tenant.env` à côté de `dist/`, démarre l'application et importe la licence sous **System settings › Version & license** ; les renouvellements ou ajouts de modules ultérieurs consistent simplement à importer un nouveau fichier de licence réémis.

## Mises à jour de licence et renouvellements

Cliquez sur un locataire pour ouvrir sa fiche détaillée à sept onglets (**Overview, Tenant admins, License & portals, Sign-in, Instance & version / Delivery & versions, Backup & restore et Activity log**) :

![Vue d'ensemble détaillée d'un locataire présentant les informations client, l'instance applicative active ainsi que les tendances sur 30/90 jours de la taille de base, du stockage fichiers et des utilisateurs actifs sur 7 jours](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-detail.webp)

- **Mises à jour à chaud en 30 secondes (sans redémarrage)** : ajouter ou retirer des portails, ajuster les plafonds utilisateurs, cliquer sur **Renew** sous **License & portals** ou mettre à jour **Tenant admins** se synchronise automatiquement vers les locataires hébergés en environ **30 secondes** (vérifiable en comparant les révisions *Issued* et *Applied* ; en cas d'indisponibilité temporaire, les instances continuent de fonctionner jusqu'à 1 heure sur leur dernière licence). Décocher un portail révoque uniquement l'accès — **cela ne supprime jamais les données métier du client**.
- **Protection automatique en lecture seule à expiration** : lorsqu'une licence expire, le locataire bascule en **mode lecture seule** (les données restent consultables tandis que les écritures sont suspendues) jusqu'au renouvellement. Utilisez le filtre **Expiring in 30 days** de la liste pour suivre les utilisateurs actifs sur 7 jours et les notes de relance précédentes.
- **Suivi des références contractuelles** : renseignez un **numéro de contrat** et une note à chaque ajustement ou renouvellement de licence afin de garantir la traçabilité financière et de conformité dans **Activity log**.
- **Tendances d'usage et d'activité** : la vue d'ensemble des locataires hébergés trace sur 30/90 jours la croissance de la base de données, le stockage de fichiers et les utilisateurs actifs sur 7 jours (les nœuds distants remontent les utilisateurs actifs sur 7 jours et la taille des bases PostgreSQL/MySQL directement joignables ; les fichiers locaux et SQLite sur nœuds distants ne sont pas encore mesurés).

## Dépannage audité en lecture seule

Lorsqu'un client signale un incident, le support n'a jamais besoin de demander le mot de passe administrateur du client :

1. Cliquez sur **Enter tenant to troubleshoot** en haut à droite de la fiche du locataire et renseignez un motif ainsi qu'une fenêtre temporelle.
2. Accédez au locataire en **mode lecture seule** pour inspecter les pages et les données ; l'heure d'entrée, l'opérateur et la sortie sont automatiquement consignés pour audit.
3. **Politique d'accès maîtrisée par le client** : chaque client choisit dans les paramètres de son propre locataire si le dépannage par le fournisseur est **Disabled**, **Requires temporary approval** ou **Always allowed** (non disponible pour les locataires privés ou désactivés).

## Désactivation, restauration et corbeille

- **Migration entre nœuds** : pour rééquilibrer la capacité, retirer un serveur ou récupérer un locataire depuis un nœud distant hors ligne, cliquez sur **Migrate to another node** dans la fiche d'un locataire hébergé (voir [Nœuds de déploiement › Migrer des locataires entre nœuds](nodes.md#migrating-tenants-across-nodes)).
- **Désactiver un locataire** : suspendez la licence d'un client et arrêtez son instance hébergée pour libérer la mémoire du nœud tout en préservant l'intégralité des données ; réactivez-le à tout moment.
- **Suppression et Corbeille (Trash)** : seuls les locataires désactivés peuvent être supprimés. Les locataires supprimés sont d'abord déplacés dans **Trash** (en haut à droite de la liste) et peuvent encore être restaurés avant purge définitive.

## Étapes suivantes

- Gérer la capacité des nœuds, le mode maintenance et la migration des tenants : [Nœuds de déploiement](nodes.md)
- Déployer les nouvelles versions par lots ou livrer des paquets de mise à niveau privés : [Releases et mises à niveau](releases.md)
- Déléguer des périmètres clients et le diagnostic en lecture seule audité aux équipes support : [Sécurité et permissions](security-and-permissions.md)
