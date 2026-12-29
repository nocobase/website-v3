---
title: "Dois-je sélectionner un Skill pour chaque tâche ? Que faire si mes propres Skills entrent en conflit ?"
deprecated: true
---

En règle générale, vous pouvez décrire votre besoin métier sans sélectionner manuellement un Skill à chaque fois. Votre agent de code doit prendre en charge la découverte de Skills et être capable de lire les Skills du projet. La sélection automatique n'est pas garantie. Si l'agent passe à côté des conventions du projet, demandez-lui explicitement de lire le fichier `AGENTS.md` du projet ainsi que le Skill concerné, puis vérifiez son journal d'exécution.

Les applications V3 utilisent le Skill local au projet `nocobase-app-development` comme point d'entrée principal pour le développement. Les Skills issus de la plateforme no-code tels que `nocobase-data-modeling` et `nocobase-ui-builder` ne doivent pas être appliqués directement à une application V3 Core. Le modèle d'application actuel exclut explicitement les Skills NocoBase 2 installés globalement. Voir [Développer votre première application](../../getting-started/develop-your-first-app.md).

Vos propres Skills peuvent ajouter des règles métier, des conventions de conception et des critères de recette. Lorsque des instructions entrent en conflit, vérifiez leurs versions et leurs périmètres de tâche, puis suivez la hiérarchie d'instructions de votre agent. Il n'existe pas de règle universelle selon laquelle les Skills NocoBase prévaudraient toujours. Maintenez les règles convenues par votre équipe dans les consignes propres au projet plutôt que de modifier les Skills générés par la synchronisation des dépendances.

Dans Studio, les Skills globaux, de projet et de dépôt sont combinés, le périmètre le plus spécifique l'emportant en cas de nom de Skill identique. Cette règle de montage ne résout pas automatiquement les contradictions entre des Skills différents. Voir [Skills dans Studio](../../studio/project/skills.md).
