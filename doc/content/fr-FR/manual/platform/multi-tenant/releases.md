---
title: Releases et mises à niveau
metaDescription: "Cycle complet de publication produit sur la Multi-tenant Platform NocoBase : téléversement de versions manuellement ou via CI, gestion du catalogue de portails et des packs types, validation avant publication en production, mises à niveau par lots progressives, restauration automatique, retour arrière sous 30 jours et mises à niveau privées."
minimumEdition: enterprise
---

Les chefs de produit et gestionnaires de releases pilotent une boucle de livraison cohérente sur la Multi-tenant Platform : **téléverser une version d'application locataire → structurer son catalogue de portails et ses packs types → valider sur des locataires de test → publier pour les locataires de production → mettre à niveau les locataires existants en toute sécurité par lots**.

## Téléverser et gérer les versions

Compilez l'archive de l'application locataire dans son propre dépôt en ciblant l'OS, l'architecture CPU et la version de Node.js du nœud de destination (voir [Développer des applications locataires](tenant-app.md#build-and-pre-release-checks), en incrémentant la version à chaque modification), puis publiez-la sous **Apps & versions** :

- **Téléversement manuel** : cliquez sur **Upload version package**, sélectionnez `dist.tar.gz` et ajoutez les notes de version — la plateforme lit automatiquement le nom de l'application, la version et les portails déclarés.
- **Publication automatisée par CI** : créez une clé dédiée au téléversement sous **System settings › API keys** (limitée à certaines applications ou à toutes les applications avec une date d'expiration), cliquez sur **Integration guide** pour copier la commande de publication adaptée à l'URL de votre plateforme dans votre pipeline CI, et publiez vos builds automatiquement — retéléverser exactement la même version ne crée pas de doublon.

![Page Apps & versions sélectionnant une application en haut, filtrant les versions All/Testing/Released/Disabled à gauche et affichant les locataires éligibles, les portails, le journal des changements et les contrôles de mise à niveau par lots à droite](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-versions.webp)

- **Sas de sécurité Testing → Released** : les versions nouvellement téléversées démarrent à l'état **Testing** — elles peuvent uniquement provisionner ou mettre à niveau des **locataires de test** et ne touchent jamais les clients en production. Une fois la version validée, cliquez sur **Release to production tenants** (en utilisant éventuellement l'IA intégrée pour rédiger des notes de version destinées aux clients) afin de la passer en **Released**.
- **Maintenance du catalogue d'applications** : modifiez le nom d'affichage public, l'icône et la catégorie sectorielle d'une application, ou désactivez les applications retirées sans perturber les locataires existants.

## Catalogue de portails et packs types

Les portails déclarés dans les paquets de versions téléversés alimentent automatiquement **Portal catalog**, regroupés par application :

![Catalogue Portal catalog regroupé par application présentant la première version d'apparition de chaque portail, le nombre de locataires actifs, le filtre des portails externes et l'onglet Common combinations](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-portals.webp)

- **Métadonnées visibles par les clients** : personnalisez le nom d'affichage, l'icône et la description de chaque portail, et consultez la version qui l'a introduit ainsi que le nombre de locataires qui l'utilisent actuellement (les administrateurs locataires peuvent aussi renommer les portails localement pour leurs équipes).
- **Common combinations (packs commerciaux)** : passez à l'onglet **Common combinations** pour enregistrer des packs de portails fréquemment vendus, avec leurs plafonds par défaut d'utilisateurs internes/externes et leur durée de licence par défaut (par exemple *Starter*, *Growth* et *Enterprise*). Les équipes d'exploitation peuvent appliquer un pack lors du provisionnement ou d'une montée en gamme ; modifier ou désactiver un pack n'affecte jamais les locataires existants.

## Mettre à niveau les locataires

Publier une version ne déclenche **jamais** de mise à niveau automatique chez les clients existants — les responsables de release déploient les mises à niveau selon leur propre calendrier (les locataires de production ne peuvent migrer que vers des versions **Released**) :

- **Mises à niveau par lots et plans progressifs** : ouvrez **Apps & versions**, sélectionnez la version cible puis consultez son onglet **Tenants** — les clients sont regroupés automatiquement en **Upgradable, Cannot upgrade yet (avec les raisons précises et des liens de correction), In use et Private**. Sélectionnez des locataires, cliquez sur **Upgrade selected tenants**, passez en revue les **vérifications préalables à la mise à niveau** (notamment l'évaluation d'impact par IA, les avertissements de portails manquants et les confirmations de sauvegarde externe) ainsi que l'avis de mise à jour, puis lancez le déploiement séquentiel. Pour les déploiements en plusieurs vagues, activez un **Staged upgrade plan** (par défaut : locataires de test d'abord, groupe canari de locataires de production ensuite, puis le reste des locataires — personnalisable par locataire ; confirmez pour exécuter le lot 1, puis faites avancer chaque lot suivant manuellement ou clôturez le plan à tout moment).
- **Mises à niveau d'un locataire individuel** : lancez le même flux sécurisé depuis l'onglet **Overview** ou **Instance & version** d'un locataire. Fermer le tiroir de progression n'interrompt jamais l'exécution en arrière-plan ; l'historique complet est conservé dans **Upgrade records**.

![Écran de progression d'une mise à niveau par lots affichant les locataires réussis, en échec et restaurés, en cours et en file d'attente avec leurs durées, ainsi que les actions IA Diagnose, Retry et Rollback](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-upgrade.webp)

### Sauvegarde automatique, restauration et retour arrière sous 30 jours

- **Trois étapes par locataire** : les locataires hébergés sur des bases prises en charge par la plateforme (SQLite, PostgreSQL, KingbaseES ou MySQL sur nœuds locaux ou distants) exécutent séquentiellement **sauvegarde automatique de la base et des fichiers → déploiement de la nouvelle version et exécution des migrations → vérification de santé**. Seul ce locataire subit une brève pause ; tous les autres clients restent en ligne. (Pour les autres bases externes telles que SQL Server, Oracle, Dameng ou OceanBase, veillez à [enregistrer une sauvegarde externe](backups-and-alerts.md#record-external-backups) avant de lancer la mise à niveau.)
- **Restauration automatique en cas d'échec + diagnostic IA** : si une mise à niveau ou une vérification de santé échoue sur un locataire hébergé pris en charge, la plateforme le restaure automatiquement depuis sa sauvegarde préalable. Cliquez sur **Diagnose** pour obtenir un résumé IA des journaux d'erreur, corrigez la cause racine, puis cliquez sur **Retry** (ou **Retry restore** si l'étape de restauration a échoué).
- **Retour arrière sous 30 jours après mise à niveau** : si un problème survient après une mise à niveau réussie, lancez **Rollback** depuis **Upgrade records** dans un délai de 30 jours (la plateforme sauvegarde d'abord l'état courant et vous demande de confirmer que les données écrites après la mise à niveau seront écrasées).

## Mises à niveau en déploiement privé

La plateforme ne met pas à niveau les déploiements privés à distance. Téléchargez le paquet de mise à niveau correspondant depuis l'onglet **Private** ou l'onglet **Delivery & versions** du locataire, transmettez-le au client pour qu'il l'applique après sauvegarde, puis cliquez sur **Record delivery** sur la plateforme une fois l'opération terminée.

## Étapes suivantes

- Provisionner les tenants clients, ajuster les licences en ligne et gérer leur cycle de vie : [Gestion des locataires](tenants.md)
- Revoir les règles d’empaquetage et la discipline de migration de l’application tenant : [Développer des applications locataires](tenant-app.md)
- Configurer les sauvegardes avant mise à niveau et les alertes en cas d’échec : [Sauvegardes et alertes](backups-and-alerts.md)
