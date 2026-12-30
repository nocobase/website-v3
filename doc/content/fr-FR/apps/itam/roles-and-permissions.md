---
title: "Rôles et permissions"
description: "Les rôles intégrés de NocoITAM, ce que chaque rôle permet de faire, les règles métier applicables à tous, ainsi que la manière d’ajouter des membres et d’ajuster les permissions d’un rôle."
---

NocoITAM n’attribue de comptes qu’à l’équipe IT. Les employés figurent comme personnes dans le registre des actifs : ils peuvent détenir des équipements, des licences et du stock, mais ils ne se connectent pas à l’application. Ce qu’un membre peut consulter et faire dans NocoITAM dépend de ses rôles ; une même personne peut cumuler plusieurs rôles, et leurs permissions s’additionnent.

| Rôle | Permissions |
| --- | --- |
| **System administrator** | Accès complet : tous les paramètres, les utilisateurs et les rôles, ainsi que les services de modèles, les skills et la consommation dans **System settings › AI**. Ce rôle est le seul à pouvoir supprimer des équipements, et il peut supprimer des fiches quel que soit leur statut métier (tant qu’aucune autre fiche n’en dépend). |
| **IT Asset Manager** | Toutes les opérations sur le registre des actifs, y compris la validation des bons de commande et des mises au rebut ainsi que la suppression de fiches. |
| **IT Support** | Mêmes permissions que IT Asset Manager, sans la validation ni la suppression. |

Les rôles **IT Support** et **IT Asset Manager** accèdent aux mêmes pages. Tous deux peuvent consulter les coûts et les clés de produit, gérer les données de référence et les collaborateurs (y compris marquer un collaborateur comme sortant), consulter les rapports, les tâches planifiées et les paramètres métier, ainsi que modifier les consignes métier et les interrupteurs des agents. Le compte administrateur créé à l’installation (`nocobase`) possède également le rôle **IT Asset Manager**, afin que le premier compte d’une nouvelle instance puisse être choisi comme valideur ou responsable.

Un utilisateur sans rôle peut se connecter, mais ne voit aucune donnée du registre des actifs.

Quel que soit le rôle, les règles suivantes s’appliquent à tous :

- Un bon de commande, une mise au rebut ou une réparation est piloté par son **responsable** : seul ce responsable peut le clôturer ou le transférer à une autre personne.
- Seuls les valideurs désignés dans une demande peuvent la valider ; les suggestions de l’[Approval assistant](approval-review.md) ne s’affichent d’ailleurs que pour eux.
- Lorsque vous sélectionnez un responsable ou un valideur, seuls apparaissent les comptes disposant d’un rôle métier tel que **IT Asset Manager** ou **IT Support** et n’ayant pas quitté l’entreprise.
- Lorsqu’une personne est marquée comme collaborateur sortant, le compte utilisateur qui lui est lié est désactivé automatiquement, et réactivé si le départ est annulé. Le dernier administrateur système et votre propre compte ne sont jamais désactivés.

**Ajouter des membres et attribuer des rôles**

1. Ouvrez **System settings › Users** et cliquez sur **New user** ; ou cliquez sur **Invite users** et saisissez les adresses e-mail. Chaque adresse reçoit un lien de création de compte valable sept jours.
2. Sélectionnez les rôles de la personne dans le formulaire.
3. Si cette personne figure aussi dans le registre des actifs, renseignez **Linked user account** sur sa fiche collaborateur afin d’associer la personne et le compte.

L’auto-inscription est désactivée par défaut.

**Ajuster les permissions d’un rôle**

Ouvrez **System settings › Roles & permissions** et modifiez un rôle. Pour chaque rôle, vous pouvez définir :

- Les pages qu’il peut ouvrir, organisées selon l’arborescence du menu.
- Les opérations métier qu’il peut exécuter, classées par objet : par exemple attribuer, restituer, transférer, prêter, réserver, corriger le statut et exporter des équipements ; soumettre, valider, commander et réceptionner des bons de commande ; attribuer des licences et afficher les clés de produit ; marquer des collaborateurs comme sortants.
- Les éléments de configuration qu’il peut utiliser, comme les paramètres métier et les tâches planifiées.

L’accès aux pages et les permissions sur les fiches sont gérés séparément. Masquer une page ne retire pas la permission d’exécuter une opération : chaque API vérifie les permissions de manière indépendante.

Les deux rôles métier ne sont créés qu’une seule fois, lors de l’installation, et vos personnalisations sont conservées ; lors d’une mise à niveau, les pages introduites par la nouvelle version sont ajoutées automatiquement aux deux rôles.

> [!NOTE]
> N’attribuez pas les rôles métier à tous les utilisateurs connectés par commodité, et n’élargissez pas le rôle intégré **Member** de la plateforme. Lorsqu’une personne a besoin d’un accès, attribuez-lui explicitement un rôle dans **Users**.
