---
title: "Équipements"
description: "Gérez les ordinateurs, écrans, téléphones et autres équipements un par un dans NocoITAM : créez leurs fiches, faites évoluer leur statut par des opérations d’attribution, de prêt, de retour et de transfert, et suivez les prêts en retard."
---

Les équipements sont des actifs gérés un par un, avec une fiche dédiée pour chacun, comme les ordinateurs portables, les écrans, les téléphones et les serveurs. Les accessoires, consommables et composants sont gérés en quantité ; consultez [Accessoires, consommables et composants](stock.md).

## Fiches d’équipement

Une fiche d’équipement indique ce qu’est l’appareil, qui le détient et quelle est sa valeur :

| Section | Contenu |
| --- | --- |
| **Basic information** | Le statut et l’attributaire, le responsable, le numéro, le nom, le numéro de série et le modèle ; la catégorie et le fabricant suivent le modèle |
| **Ownership & location** | Le régime de propriété (en propriété, en location, emprunté ou personnel), le département propriétaire, l’emplacement et la date d’attribution |
| **Purchase & finance** | Le bon de commande, le fournisseur, la date et le prix d’achat, la date de fin de garantie, la date de remplacement prévue, la méthode d’amortissement, la valeur comptable et le montant amorti |
| **Extended fields** | Les champs supplémentaires définis par la catégorie, comme la mémoire et la capacité de stockage |

Un équipement loué ou emprunté nécessite également le prêteur et la date de retour.

L’**Owner** est le membre de l’équipe IT responsable de l’équipement, et non l’employé qui l’utilise : lorsqu’un prêt est en retard, le responsable est notifié, et lorsque l’utilisateur remonté par le MDM diverge du registre des actifs, le plan d’action lui est envoyé.

Les numéros de série doivent être uniques ; la comparaison ignore la casse ainsi que les espaces en début et en fin de chaîne. Lorsque vous créez un équipement, les champs étendus renseignés sur son modèle sont copiés comme valeurs par défaut, puis chaque fiche évolue indépendamment. La date de remplacement prévue correspond à la date d’achat augmentée du cycle de renouvellement de la catégorie, et la valeur comptable est amortie automatiquement le 1er de chaque mois selon la méthode d’amortissement de la catégorie. Pour les paramètres des catégories, consultez [Données de référence](master-data.md).

Les équipements achetés via un bon de commande sont enregistrés automatiquement lors de leur [réception](purchases.md#receiving) et reliés au bon de commande. Enregistrez les autres équipements depuis la liste **Devices** avec **New device** ; à la création, vous pouvez les placer directement en stock, en service ou en prêt. La suppression d’un équipement se trouve sous **More** sur sa fiche et est réservée aux administrateurs système.

La fiche d’un équipement comporte les onglets suivants :

- **History** : chaque opération effectuée sur l’équipement et chaque modification de champ. Vous pouvez également y laisser des commentaires et @mentionner des collègues.
- **Related assets** : les autres équipements rattachés à cet appareil, les composants qui y sont installés et les licences qui lui sont attribuées.
- **Attachments** : factures, photos et autres fichiers.
- **Related work** : les bons de commande, réparations et mises au rebut liés à l’équipement.

Lorsque Intune ou Jamf est connecté, la fiche affiche également les informations remontées par la plateforme ; consultez [Connecter Intune et Jamf](device-sync.md).

## La liste des équipements

![La liste des équipements](https://static-docs.nocobase.com/v3/apps/itam/devices.webp)

Dans la barre d’outils de la liste, vous pouvez basculer entre la vue tableau et la vue kanban, utiliser **Filters**, ainsi qu’importer et exporter ; consultez [Import et export](import-and-export.md). Cliquez sur un en-tête de colonne pour trier.

<span id="table-settings"></span>
### Paramètres du tableau

Cliquez sur **Table settings** pour agencer le tableau à votre convenance. Les modifications s’appliquent immédiatement, sont enregistrées automatiquement et ne concernent que vous :

| Onglet | Ce que vous pouvez modifier |
| --- | --- |
| **Columns** | Les colonnes affichées, leur ordre et leurs libellés, ainsi que le nombre de colonnes figées à gauche. Faites glisser le bord d’une colonne dans l’en-tête pour ajuster sa largeur |
| **Sort** | Les champs utilisés pour trier le tableau à son ouverture |
| **Default filter** | Les lignes affichées à l’ouverture du tableau ; les filtres appliqués ensuite sur le tableau affinent encore cet affichage |
| **Display** | La hauteur des lignes et le nombre de lignes par page |

**Restore defaults** efface vos réglages personnels. Les IT Asset Managers peuvent également utiliser **Set as default for everyone**, qui s’applique alors aux utilisateurs n’ayant pas défini leurs propres réglages. Le stock, les licences, les achats, les réparations, les mises au rebut, les audits et les autres listes principales disposent des mêmes paramètres de tableau.

## Statuts et évolution

Le statut d’un équipement évolue automatiquement au fil des opérations et ne peut pas être modifié directement :

| Statut | Comment un équipement atteint ce statut |
| --- | --- |
| **In stock** | Nouvellement enregistré ou réceptionné, retourné, réservation libérée, retrouvé ou réactivé |
| **In use** | Attribué à un collaborateur, un emplacement ou un autre équipement |
| **On loan** | Prêté à un collaborateur avec une date de retour convenue |
| **In repair** | Une [réparation](repairs.md) a été créée |
| **Retired** | Un équipement en stock qui n’est ni utilisé ni attribué pour le moment, mais reste présent dans le registre des actifs et dans les audits |
| **Pending disposal** | Une [mise au rebut](disposals.md) a été validée, ou une réparation s’est conclue par un passage en attente de mise au rebut |
| **Disposed** | La mise au rebut a été exécutée. L’équipement passe alors définitivement en lecture seule |
| **Lost** | Déclaré perdu. S’il est retrouvé, sélectionnez **Restore to stock** pour le remettre en stock |

La liste s’affiche en tableau par défaut ; en vue kanban, elle présente une colonne par statut et chaque carte indique le détenteur, l’emplacement et l’éventuel retard de prêt.

Si une fiche est erronée, sélectionnez **Correct status** sous **More** sur la fiche de l’équipement, indiquez un motif et corrigez le statut. La correction sert uniquement à réparer une erreur ; pour les opérations courantes, utilisez l’action correspondante.

## Attribuer, retourner et transférer

| Opération | Depuis le statut | Effet |
| --- | --- | --- |
| **Assign** | In stock | Attribue l’équipement à un collaborateur, un emplacement ou un autre équipement. L’emplacement prend par défaut celui du destinataire, mais vous pouvez le modifier |
| **Transfer** | In use | Transfère l’équipement à un autre collaborateur ou emplacement ; l’historique consigne l’ancien et le nouveau détenteur |
| **Return** | In use, On loan | Récupère l’équipement. Renseignez son état et choisissez son statut après retour : en stock, en réparation, en attente de mise au rebut ou retiré du service |
| **Reserve** | In stock | Bloque l’équipement pour un collaborateur jusqu’à une date limite ; tant qu’il est réservé, il n’est pas compté comme disponible |
| **Release reservation** | In stock (réservé) | Rend l’équipement de nouveau disponible |

Un équipement réservé ne peut être attribué qu’à la personne pour laquelle il est réservé et ne peut pas être prêté ; pour le confier à quelqu’un d’autre, libérez d’abord la réservation. Les réservations dont la date limite est dépassée sont libérées automatiquement chaque nuit. Les équipements d’un nouveau collaborateur sont généralement réservés avant son arrivée, puis attribués le jour de sa prise de poste ; consultez [Collaborateurs, arrivées et départs](people.md#onboarding-kits-and-preparing-joiners).

Lorsqu’un employé quitte l’entreprise, les équipements à son nom sont repris ensemble depuis **In their name** sur sa fiche collaborateur ; consultez [Départ et restitution](people.md#offboarding-and-handover).

## Prêts et rappels de retard

Pour un équipement utilisé temporairement, sélectionnez **Loan**. L’emprunteur et la date de retour prévue sont obligatoires. Au retour de l’équipement, sélectionnez **Return**.

Lorsqu’un équipement dépasse sa date de retour prévue sans avoir été restitué :

- Il apparaît dans la colonne **Loans overdue** du [Poste de travail](workbench-and-reports.md#workbench), et sa carte affiche le nom de l’emprunteur ainsi que le nombre de jours de retard. Cette colonne est visible par toute l’équipe, et pas seulement par le responsable.
- La nuit suivante, le système notifie le responsable de l’équipement dans l’[Inbox](inbox.md#inbox). Chaque prêt ne déclenche qu’une seule notification.

Les emprunteurs étant des employés inscrits au registre qui n’ont généralement pas de compte, c’est le responsable qui assure la relance pour le retour.
