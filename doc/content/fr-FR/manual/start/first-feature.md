---
title: Développer votre première fonctionnalité métier
metaDescription: Décrivez en langage naturel un module de commandes commerciales à votre agent de code, puis vérifiez l'interface, le schéma de base de données, les permissions de rôles et les notifications dans l'application.
---

Une fois votre application démarrée, ouvrez votre agent de code dans le répertoire du projet et décrivez votre première fonctionnalité en termes métier simples. Le parcours ci-dessous s'appuie sur un module **Commandes commerciales** (**Sales Orders**) pour illustrer la boucle complète, de la demande à la vérification.

## Formuler la demande et lancer l'implémentation

### Décrire les règles métier et relire le plan

Concentrez-vous sur **qui utilise la fonctionnalité, quelles données elle suit et quelles permissions ou notifications s'appliquent**. Inutile de nommer des tables, des routes API ou des plugins intégrés. Demandez d'abord un plan à l'agent :

```prompt
Développe une fonctionnalité de commandes commerciales (Sales Orders) :
- Chaque commande suit un numéro de commande, un client, un montant, un pourcentage de remise, un statut (Brouillon, En cours de validation, Approuvée, Expédiée, Terminée), un commercial, une agence et une date de commande.
- Prévois des onglets par statut, une recherche par numéro de commande ou client, ainsi qu'un filtre par agence.
- Les commerciaux peuvent créer des commandes, mais ne peuvent consulter et modifier que les leurs ; les responsables commerciaux peuvent voir toutes les commandes et les approuver (marque l'approbation comme action sensible).
- Lorsqu'une décision d'approbation est prise, envoie une notification in-app au commercial concerné.

Partage d'abord le plan de conception et attends ma confirmation avant d'écrire du code.
```

### Laisser l'agent de code implémenter

Vérifiez les champs proposés, les périmètres de rôles et la protection des actions sensibles, puis validez. L'agent lit `AGENTS.md` et les Skills du projet pour générer les migrations, les API, les pages UI, les règles de permissions, le raccordement aux notifications et les tests — tout en réutilisant automatiquement le socle NocoBase (shell applicatif, authentification, autorisations et boîte de réception).

## Vérifier dans l'application en cours d'exécution

Vérifiez toujours le résultat dans le navigateur au lieu de vous fier uniquement au résumé de l'agent :

### Contrôler la page métier et le schéma de base de données

1. Actualisez l'application et ouvrez **Orders** depuis le menu de gauche. Vérifiez le tableau, les onglets de statut, la recherche, le filtre par agence et le parcours **New order**.

![Page Orders intégrée au menu principal avec onglets de statut, recherche, filtre par agence et bouton New order](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

2. Ouvrez **System settings › Database**, sélectionnez la table `orders`, puis vérifiez que la clé primaire, l'unicité du numéro de commande, les valeurs par défaut (`draft`, `0`) et les types de champs correspondent bien au plan.

![Inspection de la définition logique de la table orders, de sa clé primaire, de son index unique et de ses valeurs par défaut dans l'explorateur Database](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

### Contrôler les rôles et la portée des données par ligne

Ouvrez **System settings › Roles & permissions** et sélectionnez le rôle commercial (`sales_rep`) :

- Sous **Page access**, vérifiez que **Orders** est autorisé et que les paramètres d'administration restent désactivés.
- Sous **Business operations**, vérifiez que **Orders › View** est limité à **Records I Own**, que **Edit** suit **Same as view**, et que **Approve** est marqué **Sensitive** et décoché.

![Vérification des opérations Orders et de la portée Records I Own pour le rôle sales_rep dans Business operations](https://static-docs.nocobase.com/v3/manual/start/first-feature-roles-v2.webp)

Connectez-vous avec un vrai compte commercial pour confirmer que **System settings** est masqué, que seules ses propres commandes apparaissent et qu'il ne peut ni approuver une commande ni ouvrir celle d'un collègue.

### Confirmer les notifications intégrées

Ouvrez **System settings › Notifications › Notification templates** pour vérifier que le nouveau modèle d'alerte est enregistré automatiquement. Déclenchez une décision d'approbation, puis connectez-vous en tant que commercial et consultez la boîte de réception (**Inbox**) dans la barre supérieure pour confirmer la réception du message et le bon fonctionnement du lien.

## Étapes suivantes

- Apprenez à itérer avec des prototypes HTML, des retours factuels et des revues croisées entre modèles : [Développement continu et collaboration](../agent/workflow.md)
- Découvrez comment vérifier la réutilisation des capacités intégrées et personnaliser localement les écrans standard : [Réutiliser et personnaliser les capacités intégrées](../agent/built-in-capabilities.md)
- Gardez des modèles prêts à l'emploi sous la main : [Prompts courants](../agent/prompts.md)
