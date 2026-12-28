---
title: Réutiliser et personnaliser les capacités intégrées
metaDescription: Découvrez comment les agents de code réutilisent les capacités intégrées de NocoBase à partir d'instructions métier, comment vérifier cette réutilisation dans System settings et comment activer ou personnaliser localement les fonctionnalités standard.
---

Sur NocoBase, vous n'avez **pas** besoin de retenir les noms de plugins ni de mentionner des tables, des API ou des modules internes dans vos prompts. Décrivez simplement le besoin métier en langage naturel : votre agent de code réutilise automatiquement le socle applicatif.

## Réutilisation automatique

NocoBase embarque des conventions de projet et des Skills. En décrivant normalement vos règles métier, votre agent de code les raccorde aux bons modules du socle :

| Ce que vous demandez | Capacité intégrée réutilisée | Ce que vous obtenez en production |
| --- | --- | --- |
| Les commerciaux ne voient que leurs commandes ; les responsables voient tout et approuvent (action sensible) | [Rôles et permissions](../foundation/roles-and-permissions.md) | Les permissions apparaissent dans **System settings** et s'appliquent à l'interface, aux agents métier et à la CLI — ajustables sans toucher au code |
| Notifier le commercial lorsqu'une commande est approuvée, avec envoi optionnel par e-mail ou messagerie instantanée | [Notifications](../foundation/notifications.md) | Les alertes arrivent dans la boîte de réception (**Inbox**) de la barre supérieure ; les administrateurs peuvent modifier les modèles, configurer les canaux, consulter les journaux et relancer les envois |
| Téléverser, prévisualiser et contrôler l'accès aux pièces jointes sur les commandes et contrats | [Stockage de fichiers](../foundation/file-storage.md) | Basculez plus tard du disque local vers S3 ou OSS par simple configuration, sans modifier le code métier |
| Vérifier chaque matin les commandes en retard et alerter les responsables | [Tâches planifiées](../foundation/schedules.md) | Les administrateurs consultent au même endroit la planification, l'historique d'exécution, le déclenchement manuel, les relances et la mise en pause |

## Contrôler la réutilisation en un coup d'œil

En développement courant, les agents de code se branchent automatiquement sur les capacités intégrées grâce aux Skills. Toutefois, **une hallucination ponctuelle du modèle ou une dérive sur un contexte long** peut parfois amener un agent à contourner un module intégré pour bricoler un substitut simplifié. Un contrôle rapide dans **System settings** lors de la recette suffit à repérer cet écart sans lire une seule ligne de code :

| Domaine fonctionnel | Réutilisation attendue | Signal d'alerte à renvoyer à l'agent |
| --- | --- | --- |
| **Permissions et portées** | Les pages et opérations figurent sous **Roles & permissions**, et les comptes non administrateurs restent bien cloisonnés | Seul un bouton frontend a été masqué ; aucune opération métier correspondante dans **Roles** |
| **Notifications** | Le modèle apparaît sous **Notifications › Notification templates** et alimente la boîte de réception (**Inbox**) de la barre supérieure | Création d'une table de notifications personnalisée ou d'une fenêtre surgissante absente des réglages de **Notifications** |
| **Pièces jointes** | Une entrée figure sous **File storage › Features** avec le disque et la politique d'accès | Écriture directe des fichiers dans un dossier non suivi hors de **File storage** |
| **Tâches planifiées** | La tâche apparaît sous **Schedules** avec sa règle cron, son historique d'exécution et son interrupteur d'activation | Utilisation d'un minuteur interne au processus, invisible pour les administrateurs |

![Modèles de notifications métier enregistrés automatiquement sous System settings › Notifications › Notification templates](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

![Tables de pièces jointes, disques de stockage et politiques d'accès enregistrés sous System settings › File storage › Features](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

Si une fonctionnalité semble marcher en surface mais n'apparaît pas dans **System settings**, renvoyez-la simplement en langage naturel :

```prompt
Le rappel d'approbation de commande n'est pas raccordé au centre de notifications intégré. Supprime l'implémentation de messagerie personnalisée et utilise les notifications intégrées de l'application afin que les administrateurs puissent gérer les modèles et les canaux depuis System settings.
```

## Activer les capacités optionnelles à la demande

Au-delà des modules actifs par défaut, NocoBase propose des plugins optionnels tels que **Approvals** (validations), **Knowledge Base** (base de connaissances), **Template Printing** (impression de modèles) et **Audit Logs** (journaux d'audit). Mentionnez votre besoin métier à votre agent de code pour qu'il active le plugin adapté ; vous pouvez consulter à tout moment les plugins activés et disponibles dans [Plugins](../foundation/plugins.md).

## Personnalisation locale (Eject)

Les capacités intégrées fonctionnent immédiatement sans jamais brider la personnalisation. Lorsqu'un écran ou une API standard doit être ajusté — par exemple pour ajouter une colonne Matricule employé au tableau **Users** — ne modifiez jamais `node_modules`. Demandez à votre agent de code de personnaliser uniquement cette brique :

```prompt
Ajoute un champ Matricule employé à la liste et au tiroir d'édition de Users en éjectant uniquement l'interface de gestion Users, afin que les autres capacités intégrées continuent de se mettre à niveau normalement.
```

L'agent éjecte uniquement cette page ou cette route API dans votre dépôt : vous pouvez la faire évoluer librement pendant que le reste du socle continue de bénéficier des mises à niveau de NocoBase.

## Étapes suivantes

- Consulter l’état des plugins activés, préinstallés et commerciaux : [Plugins](../foundation/plugins.md)
- Copier des prompts réutilisables pour le cadrage, la recette et les mises à niveau : [Prompts courants](prompts.md)
- Référence développeur sur les contrats `plugin eject` et la compatibilité des mises à niveau : [Développer › Personnalisation du code source](../../develop/plugins/delivery/source-customization.md)
