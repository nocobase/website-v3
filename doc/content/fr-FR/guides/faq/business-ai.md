---
title: "Comment ajouter un assistant IA à mon application ? Puis-je réutiliser les employés IA ?"
deprecated: true
---

Le plugin Agents ajoute à une application métier les conversations IA, les connexions aux modèles, les Skills et les appels d'outils. Il s'adresse aux utilisateurs de l'application, un rôle différent de celui d'un agent de code modifiant le code source dans votre répertoire de développement. Voir le [plugin Agents](../../core/using-plugins/agents-and-knowledge/agents.md).

Enregistrez le plugin, connectez les interfaces de chat et d'administration, configurez un modèle disponible et décidez quels outils métier l'assistant est autorisé à appeler. Pour consulter des commandes, par exemple, connectez un outil de requête sur les commandes et restreignez son périmètre de données à l'aide de l'identité réelle de l'appelant. Connecter un modèle n'expose pas automatiquement vos données métier. Ajoutez le [plugin Base de connaissances](../../core/using-plugins/agents-and-knowledge/knowledge.md) lorsque vous avez besoin de rechercher des documents de connaissance.

Une configuration d'employé IA provenant de NocoBase 2 ne peut pas simplement être activée comme un plugin V3. Réutilisez ses responsabilités et ses prompts comme expression de besoins, puis reconnectez et vérifiez les outils, les connaissances et les permissions via les interfaces V3. Ne partez pas du principe que les configurations ou conversations existantes peuvent être importées directement.

Après le déploiement, l'IA métier a toujours besoin d'accéder à son service de modèles et à la configuration correspondante. Le compte de l'agent de développement ne configure pas automatiquement les modèles de l'application en production.
