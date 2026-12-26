---
title: "Logiciels et licences"
description: "Gérez les produits logiciels et leurs licences dans NocoITAM : licences perpétuelles et abonnements, attribution aux collaborateurs ou aux équipements, dates de renouvellement et fins de maintenance, et contrôle des licences surattribuées ou inutilisées."
---

Une licence représente le droit d’utiliser un produit logiciel que vous avez acheté. Il en existe deux types :

- **Perpetual** : acquise définitivement. La licence elle-même n’expire jamais ; seule sa maintenance expire.
- **Subscription** : facturée au mois, au trimestre ou à l’année, et renouvelée automatiquement ou arrêtée à la date de renouvellement. Les licences à durée déterminée sont également enregistrées comme abonnements.

Les deux types sont gérés dans la liste **Entitlements** ; licences perpétuelles et abonnements ne forment pas deux registres distincts.

## Produits logiciels

Un produit logiciel décrit le logiciel que vous avez acheté. Les produits sont conservés dans **Reference data › Software products**, avec leur nom, catégorie, fabricant et mode de déploiement (sur site, SaaS ou les deux). Lors de la création, indiquez l’éditeur et le nom du produit, par exemple « Figma Professional », et l’IA complète le reste pour que vous puissiez vérifier et enregistrer ; consultez [Données de référence](master-data.md).

Un produit logiciel peut comporter plusieurs fiches de licence, par exemple deux lots achetés à des années différentes ou des abonnements distincts pour deux départements. La catégorie et le fabricant d’une fiche de licence suivent automatiquement son produit logiciel et ne se saisissent pas séparément. L’onglet **Entitlements** de la fiche d’un produit logiciel récapitule toutes ses licences.

## Licences et attributions

Lorsque vous créez une fiche de licence, choisissez le produit logiciel et le type de licence, puis le **Licensing model** :

| Modèle de licence | Destinataires des licences | Licences décomptées |
| --- | --- | --- |
| **Per user** | Collaborateurs | Oui |
| **Per device** | Équipements | Oui |
| **Site license** | Non attribuées | Non |
| **Free** | Non attribuées | Non |

**Total seats** est saisi à la création de la fiche et ne peut plus être modifié directement par la suite. Ce nombre n’évolue que de deux façons :

- Lorsqu’un bon de commande est [réceptionné](purchases.md#receiving), les licences achetées sont ajoutées à une fiche existante ou à une nouvelle fiche.
- Pour les ajustements hors achat, utilisez **Adjust seats** : indiquez le nombre de licences ajoutées ou retirées ainsi que le motif, et l’opération est consignée dans l’historique. Les licences déjà attribuées constituent la limite inférieure ; récupérez d’abord des licences avant de réduire en dessous de ce seuil.

Dans l’onglet **Seats** de la fiche, sélectionnez **Assign seat** puis choisissez un collaborateur ou un équipement selon le modèle de licence. Une licence d’abonnement peut également mentionner un compte : saisissez un collaborateur, un compte ou les deux. Chaque attribution peut disposer de sa propre clé ; à défaut, elle utilise la **Shared key** de la fiche. Les clés sont masquées par défaut ; sélectionnez **Show key** lorsque vous en avez besoin. Lorsqu’une licence n’est plus nécessaire, sélectionnez **Reclaim**.

Lorsqu’un détenteur quitte l’entreprise, sa licence est marquée « Left » dans l’onglet **Seats**, et la fiche vous invite à récupérer l’ensemble de ces licences. Vous pouvez également les reprendre en même temps que ses autres actifs depuis **In their name** sur sa fiche collaborateur ; consultez [Départ et restitution](people.md#offboarding-and-handover).

## Abonnements et renouvellements

Le coût d’un abonnement dépend de trois paramètres : **Billing**, **Billing cycle** et **Unit price** :

- **Per seat** : le prix unitaire correspond au prix d’une licence par période.
- **Flat fee** : le prix unitaire correspond au prix forfaitaire total par période. Les licences de site et les abonnements gratuits sont facturés au forfait.

À partir de ces données, le système calcule l’**Annualised cost** sur la base des licences achetées, et non des licences attribuées.

La **Renewal date** correspond à la fin de la période en cours, et **Auto-renews** détermine ce qui se passe à cette date :

- Lorsqu’elle est activée, le fournisseur vous facture automatiquement à la date de renouvellement et, une fois cette date passée, le système l’avance d’une période.
- Lorsqu’elle est désactivée, l’abonnement prend fin à la date de renouvellement. Si quelqu’un détient encore une licence après son terme, l’alerte « Subscriptions ended but still holding seats » s’affiche.

La section **Needs attention** du [Poste de travail](workbench-and-reports.md#needs-attention) vous avertit à l’avance de trois types d’échéances, chacun appelant une action différente :

| Rappel | Action à mener |
| --- | --- |
| **Subscriptions auto-renewing within N days** | Vous serez facturé automatiquement. Si vous ne souhaitez pas renouveler, résiliez dès maintenant. Les renouvellements mensuels ne sont pas inclus |
| **Subscriptions ending within N days** | Le renouvellement automatique est désactivé : l’abonnement s’arrêtera à cette date. Si vous souhaitez continuer à l’utiliser, renouvelez-le dès maintenant |
| **Perpetual maintenance ending within N days** | La licence elle-même n’expire pas ; ce sont le support et les mises à jour qui prennent fin |

Avant un renouvellement, la carte de rappel indique également le nombre de licences utilisées et le nombre de licences encore détenues par des collaborateurs sortants, afin de vous aider à décider combien de licences renouveler. Le délai d’anticipation de ces alertes se règle dans les [seuils de rappel](settings.md#reminder-thresholds).

## Contrôles de conformité

À chaque attribution ou récupération de licence, le système recalcule le statut **Compliance** de la fiche :

| Statut | Signification |
| --- | --- |
| **Compliant** | Le nombre de licences attribuées ne dépasse pas le nombre acquis, et la part de licences libres ne dépasse pas le seuil |
| **Over-allocated** | Davantage de licences sont attribuées que de licences acquises |
| **Idle** | La part de licences non attribuées dépasse le seuil configuré (**Idle seat ratio**) |

Les licences sans décompte (**Site license**, **Free**) sont toujours conformes. Les licences surattribuées et les abonnements comportant trop de licences libres apparaissent dans **Needs attention** ; le rapport **Software compliance** dans [Rapports](workbench-and-reports.md#reports) liste pour chaque fiche le total de licences et le nombre de licences attribuées, en mettant en évidence les licences surattribuées et inutilisées.

La conformité compare uniquement les licences achetées aux licences attribuées. NocoITAM n’analyse pas les logiciels installés sur les équipements et ne mesure pas l’usage réel des licences.
