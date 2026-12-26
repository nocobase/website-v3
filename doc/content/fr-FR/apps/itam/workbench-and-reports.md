---
title: "Workbench et rapports"
description: "Consultez les risques à surveiller et les tâches en attente de l’équipe sur le Workbench de NocoITAM, et explorez les données d’actifs, de coûts, de conformité logicielle et d’exploitation dans les rapports."
---

<span id="workbench"></span>
## Workbench

Le **Workbench** est la première page qui s’affiche après votre connexion et répond à la question « que faut-il traiter maintenant ? ». La section [Needs attention](#needs-attention) figure en haut de la page, suivie de vos tâches en attente réparties en colonnes par type d’activité :

![Le Workbench, avec Needs attention en haut et les tâches en attente réparties en colonnes par type en dessous](https://static-docs.nocobase.com/v3/apps/itam/workbench.webp)

| Colonne | Contenu |
| --- | --- |
| **To approve** | Bons de commande et mises au rebut en attente de validation |
| **Staff changes** | Nouveaux collaborateurs pas encore entièrement équipés et collaborateurs sortants dont le départ n’est pas encore soldé |
| **Loans overdue** | Appareils ayant dépassé leur date de retour prévue et non encore restitués |
| **MDM review** | Appareils présentant un écart avec Intune ou Jamf, et appareils enregistrés d’un seul côté |
| **Purchasing** | Bons de commande validés en attente de commande, ou commandés et en attente de livraison, avec les livraisons en retard en premier |
| **In repair** | Réparations en cours |
| **Disposing** | Mises au rebut validées et en attente d’exécution |
| **Auditing** | Tâches d’audit en cours |

Le sélecteur **All / Mine** en haut de la page détermine les tâches affichées ; la valeur par défaut est **Mine** :

- **To approve**, **Purchasing**, **In repair**, **Disposing** et **Auditing** n’affichent que les dossiers dont vous êtes responsable, ceux qui attendent votre validation ou ceux que vous inventoriez.
- Les nouveaux collaborateurs dans **Staff changes** n’affichent que ceux dont vous êtes responsable de l’intégration.
- Les passations liées aux départs et les prêts en retard concernent toute l’équipe : chacun les voit tous, et les cartes mettent en évidence les éléments qui vous incombent.

Sélectionnez **All** pour afficher les tâches de toute l’équipe, par exemple pour reprendre le travail d’un collègue en congé. La rangée de compteurs au-dessus des colonnes indique le volume de chacune ; cliquez sur un compteur pour accéder directement à la colonne correspondante. Vous pouvez basculer entre la vue tableau et la vue liste. Cliquer sur une carte ouvre sa fiche, et la carte disparaît d’elle-même du Workbench une fois traitée. Le chiffre affiché à côté de **Workbench** dans le menu correspond au total de vos propres tâches en attente.

<span id="needs-attention"></span>
## Points d’attention

La section **Needs attention** recense les risques détectés dans votre parc, recalculés à partir des données actuelles à chaque ouverture. Chaque entrée affiche le nombre d’éléments, la règle et le premier dossier concerné ; ouvrez-la pour consulter la liste complète. Les règles qui ne détectent aucun problème ne sont pas affichées.

| Règle | Précisions |
| --- | --- |
| **Device warranty ends within N days** | Appareils en service |
| **Subscriptions auto-renewing within N days** | Le prélèvement sera automatique ; si vous ne souhaitez pas renouveler, résiliez dès maintenant (renouvellements mensuels exclus) |
| **Subscriptions ending within N days** | Le renouvellement automatique est désactivé et l’abonnement prendra fin à cette date ; renouvelez-le dès maintenant si vous souhaitez continuer à l’utiliser |
| **Perpetual maintenance ending within N days** | La licence elle-même n’expire pas ; seuls le support et les mises à jour s’arrêtent |
| **Subscriptions ended but still holding seats** | Abonnements non renouvelés et expirés auxquels des licences restent attribuées |
| **Entitlements over-allocated** | Plus de licences attribuées que de licences détenues |
| **Subscriptions over N% idle seats** | Vous pouvez réduire le nombre de licences avant le renouvellement |
| **Devices in stock over N days** | Appareils disponibles que personne n’a utilisés depuis longtemps |
| **Devices not audited for N days** | Appareils non mis au rebut |
| **Device department differs from the holder’s** | Le département propriétaire de l’appareil diffère du département actuel de son utilisateur |
| **Accessories / Consumables / Components below minimum** | La quantité disponible est inférieure au stock minimum, décomptée séparément pour chaque type |
| **Joiner items past their last order day** | Éléments à acheter avant l’arrivée d’un nouveau collaborateur dont la date limite de commande est dépassée |

Les durées et seuils de ces règles se configurent sous **Reminder thresholds** dans les [paramètres métier](settings.md#reminder-thresholds).

<span id="reports"></span>
## Rapports

La section **Reports** propose dix rapports intégrés répartis en quatre groupes :

| Groupe | Rapports |
| --- | --- |
| **Assets** | **Overview** (les indicateurs clés), **Asset ledger** (chaque appareil, fiche de stock et licence, avec son détenteur et son coût), **Distribution** (par statut, catégorie, emplacement, département et ancienneté) |
| **Cost** | **Costs & depreciation** (dépenses d’achat, valeur nette comptable, amortissement de la période et coûts d’abonnement), **IT cost per person** (amortissement, accessoires, licences et coûts d’abonnement ventilés par collaborateur et par département) |
| **Software and expiry** | **Warranty & expiry** (garanties et licences arrivant à échéance dans les 12 prochains mois), **Software compliance** (licences et attributions, mettant en évidence les surattributions et les licences inutilisées) |
| **Operations** | **Repairs** (taux de panne par modèle et performance des prestataires), **Audit results** (couverture et écarts de chaque audit), **Changes** (appareils ajoutés, mis au rebut, transférés et ayant changé de statut sur la période) |

Tous les rapports partagent un même jeu de filtres : période (ce mois, ce trimestre, cette année ou personnalisée), emplacement, département et catégorie. Chaque section s’affiche sous forme de graphique, dont le tableau détaillé peut être déplié ; chaque tableau peut être exporté avec **Export CSV**. Le bouton **Interpret this report** demande à Asset Steward d’interpréter le rapport avec les filtres actifs : les chiffres et évolutions clés, les anomalies éventuelles et une recommandation.
