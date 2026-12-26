---
title: "Approval assistant"
description: "Lorsqu’un bon de commande ou une mise au rebut est soumis pour validation, l’Approval assistant analyse la demande pour le valideur, recommande une décision et rédige le brouillon du commentaire de décision."
---

Lorsqu’un bon de commande ou une mise au rebut est soumis pour validation, l’**Approval assistant** consulte les fiches associées avec les permissions du valideur, détermine si et comment la demande devrait être validée, et rédige un brouillon de commentaire de décision. La suggestion n’est visible que du valideur ; ni le demandeur ni personne d’autre ne peuvent la consulter. C’est le valideur qui tranche.

Ce qu’il analyse :

| Demande | Éléments analysés |
| --- | --- |
| Bon de commande | Le motif, le responsable, le département et les notes ; le modèle ou produit logiciel, la quantité et le prix unitaire de chaque ligne ; les appareils en stock et les appareils inutilisés du même modèle ou de la même catégorie pouvant être attribués immédiatement ; le prix unitaire du même modèle sur d’autres bons de commande (non consulté si le valideur n’a pas accès aux prix) |
| Mise au rebut | Le motif et la méthode ; la date d’achat, la valeur nette comptable et l’historique des réparations de chaque appareil |
| Les deux | Les demandes récentes de même nature déjà tranchées et leurs commentaires de décision ; les [consignes métier](agents.md#business-guidance) |

**Quand il s’exécute** : automatiquement lorsqu’une demande est soumise pour validation (déclencheur **Sent for approval** ; pour les interrupteurs, voir [Déclencheurs automatiques](agents.md#automatic-triggers)). Lorsqu’une demande attend votre validation et qu’aucune suggestion n’est en attente, la section **Waiting on you** sur la page de la demande propose **Review** pour lancer l’analyse manuellement ; si une analyse n’est pas allée à son terme, la carte propose **Review again**.

La **carte de suggestion** apparaît dans [To decide](inbox.md#to-decide) ainsi que sous **Waiting on you** sur la page de la demande :

| Section | Contenu |
| --- | --- |
| Recommandation | **Recommends approving**, **Recommends approving on conditions**, **Recommends rejecting** ou **Recommends asking for more**, accompagnée d’un résumé en une phrase |
| **What is asked** | La quantité, le montant ou la valeur nette comptable, avec le détail du calcul |
| **Conditions** | Pour une validation sous conditions, les conditions à assortir à la décision, par exemple « attribuer d’abord les 2 appareils en stock et n’acheter que les 3 restants » |
| **Basis and details** | Repliée par défaut. Regroupe **Basis**, **What could serve instead** (depuis le stock ou les appareils inutilisés), **Earlier requests of the kind**, **Risks** et **To add** |
| **Decision comment** | Le commentaire rédigé en brouillon, que vous pouvez modifier directement |

![La suggestion de l’Approval assistant dans To decide](https://static-docs.nocobase.com/v3/apps/itam/approval-suggestion.webp)

Le bouton principal de la carte suit la recommandation : **Approve** lorsqu’il recommande de valider (avec ou sans conditions), et **Reject** lorsqu’il recommande de refuser ou de demander des compléments. Un clic enregistre la décision avec le commentaire de décision. Un refus nécessite un commentaire. Il n’existe pas de statut « renvoyé pour complément d’information » : lorsque des pièces complémentaires sont nécessaires, le commentaire précise ce qu’il faut ajouter, et le demandeur modifie sa demande puis la soumet à nouveau.

- **Dismiss** : met cette suggestion de côté. La demande reste en attente de votre validation et vous pouvez trancher vous-même sur sa page.
- **Revise** : saisissez ce que vous souhaitez, par exemple « n’acheter que 3 unités », puis cliquez sur **Adjust**. L’Approval assistant refait sa suggestion selon vos consignes et remplace la précédente.

Si la demande a déjà été tranchée ou retirée ailleurs, la suggestion est marquée **Handled elsewhere**. La suppression d’un bon de commande ou d’une mise au rebut entraîne la suppression de ses suggestions.

**Ajuster son jugement** : l’Approval assistant ne comporte aucun seuil intégré de montant ou de quantité. Inscrivez vos budgets, vos dotations standard et vos cycles de renouvellement dans les [consignes métier](agents.md#business-guidance), et il les suivra en priorité. Sa méthode est définie dans le skill `approval-review`, modifiable dans **System settings › AI › Skills** ; son modèle, ses skills et ses instructions se configurent sur sa page dans **Agents** ; voir [Modèles, skills et instructions](agents.md#models-skills-and-instructions). Les personnes autorisées à valider se configurent dans les [paramètres métier](settings.md#who-may-approve).
