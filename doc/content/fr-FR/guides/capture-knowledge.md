---
title: Capitaliser les méthodes et l'expérience
metaDescription: "Consignez les politiques de gestion des actifs dans la base de connaissances, formalisez la check-list ITAM sous forme de Skill et consultez ce que les agents ont noté dans la mémoire de projet, afin que le contexte et les méthodes survivent aux changements de personnes ou d'agents."
deprecated: true
---

Les règles tranchées par Xu Ning (collègue métier) — comme les durées avant mise au rebut ou la confirmation manuelle des écarts d'inventaire — sont pour l'instant dispersées dans les sessions et les commentaires de deux tâches. Studio les organise en trois emplacements :

| | Contenu | Rédigé par |
| --- | --- | --- |
| Base de connaissances | Fonctionnement du métier : politiques, règles, décisions clés | Humains |
| Skills | Méthodes de travail : standards de développement, check-lists | Humains |
| Mémoire de projet | Approches sur lesquelles les agents ont été corrigés, pièges rencontrés | Agents |

## 1. Consigner les politiques de gestion des actifs dans la base de connaissances

Ouvrez **Development › Knowledge**, sélectionnez l'espace du projet `itam-lite`, créez un dossier nommé « Asset management policies » (Politiques de gestion des actifs), puis téléversez vos documents de politique existants ou créez un article :

```markdown
# Règles de demande, de mise au rebut et d'inventaire des équipements

## Dotation standard
- Les nouveaux employés reçoivent un ordinateur portable et un écran.
- Les demandes au-delà de la dotation standard nécessitent un motif saisi par le responsable de département dans la demande d'équipement, et sont approuvées par le gestionnaire d'actifs.

## Règles de mise au rebut
- Les ordinateurs portables peuvent être mis au rebut après 4 ans et les écrans après 5 ans. Avant cette durée, il faut décrire les dommages et joindre des photos.
- Un équipement encore détenu par un employé ne peut pas être mis au rebut directement : il doit d'abord être retourné.
- Les équipements mis au rebut sont masqués par défaut dans le registre et consultables en filtrant par statut. Les audits doivent permettre de voir qui a soumis la demande, qui l'a approuvée et pour quel motif.

## Calendrier d'inventaire
- Un inventaire par trimestre, par lots selon l'emplacement, et un inventaire complet chaque mois de décembre.
- Les écarts relevés lors d'un inventaire ne mettent pas le registre à jour automatiquement : le gestionnaire d'actifs confirme chaque écart avant mise à jour.
```

Ne consignez que les règles et décisions qui ne se lisent pas directement dans le code. Pour permettre à Xu Ning de maintenir cet espace directement, accordez-lui la permission **Edit** sur ce dossier. Pour en savoir plus sur les espaces, les permissions et la lecture par les agents, consultez [Base de connaissances](../studio/project/knowledge-base.md).

![La base de connaissances : espaces et dossiers à gauche, documents à droite](https://static-docs.nocobase.com/20261028205037978.png)

**Terminé lorsque** : lorsque vous demandez dans une session « Au bout de combien d'années un ordinateur portable peut-il être mis au rebut ? », l'agent répond 4 ans en indiquant qu'il cite cet article.

## 2. Rédiger une Skill : la check-list ITAM

À chaque réception, vous vous connectez avec différents rôles pour vérifier les permissions et contrôler que les modifications du registre laissent une trace. Formalisez ces contrôles dans une Skill afin que les agents de développement et de revue vérifient systématiquement ces points.

Demandez d'abord à votre agent de code local d'en rédiger une première version :

```prompt
Lis le code d'itam-lite ainsi que les rapports de livraison des tâches d'inventaire et de mise au rebut des équipements, puis rédige une Skill nommée itam-checklist : les exigences de permissions et de piste d'audit qui doivent être vérifiées pour toute modification de ce système. N'y inscris que les conventions propres à ce projet.
```

Le résultat ressemble à ceci :

```markdown
---
name: itam-checklist
description: À lire lors du développement, de l'auto-test ou de la revue de toute modification dans itam-lite touchant aux équipements, demandes d'équipement, mises au rebut ou inventaires. Liste les exigences de permissions et de piste d'audit à vérifier pour ce système.
---

# Check-list ITAM

## Tester les trois rôles
- Employé : ne voit que les équipements qui lui sont attribués et n'a pas accès aux inventaires ni aux mises au rebut.
- Support IT : traite les demandes d'équipement, saisit les résultats de vérification d'inventaire et soumet les demandes de mise au rebut, sans pouvoir les approuver.
- Gestionnaire d'actifs : approuve les demandes d'équipement et les mises au rebut, lance et clôture les inventaires et confirme les écarts d'inventaire.
- Pour chaque scénario d'acceptation, se connecter avec au moins deux des rôles concernés et joindre des captures d'écran au rapport de livraison.

## Les modifications du registre laissent une trace
- Lorsqu'un statut, un emplacement ou un utilisateur attribué change sur un équipement, il doit être possible de savoir qui a effectué le changement, à quel moment et à la suite de quelle demande.
- Les enregistrements d'équipement ne doivent jamais être supprimés directement. La mise au rebut modifie le statut sans supprimer l'enregistrement.

## La base de connaissances fixe les règles métier
- La dotation standard, les durées avant mise au rebut et le calendrier d'inventaire suivent l'article « Règles de demande, de mise au rebut et d'inventaire des équipements » dans la base de connaissances. Ne pas deviner ni coder ces règles en dur.
```

Une fois le contenu satisfaisant, demandez à l'agent de l'ajouter dans Studio :

```prompt
Utilise nb-studio pour créer itam-checklist comme Skill Studio et l'associer au projet itam-lite.
```

Elle apparaît alors dans **Agent management › Skills**, et **Project settings › Default skills** d'`itam-lite` la répertorie.

![La liste des Skills : les Skills intégrées et celles de l'équipe](https://static-docs.nocobase.com/20261028210018195.png)

Les Skills peuvent être rattachées à trois niveaux : global, projet et dépôt. Consultez [Skills](../studio/project/skills.md).

![Rattachement global et association automatique aux nouveaux projets dans le détail d'une Skill](https://static-docs.nocobase.com/20261028210517252.png)

![Default skills dans les paramètres du projet](https://static-docs.nocobase.com/20261029152525192.png)

![Les Default skills peuvent s'appliquer à un seul dépôt](https://static-docs.nocobase.com/20261029152621517.png)

**Terminé lorsque** : lors de la prochaine tâche touchant aux équipements, l'agent de revue contrôle les permissions par rôle et les pistes d'audit à l'aide de la check-list, et le rapport de livraison inclut des captures d'écran prises sous plusieurs rôles.

## 3. Consulter la mémoire de projet

Les agents rédigent eux-mêmes la mémoire de projet. Elle est stockée dans le répertoire `.nb-studio/memory/` du dépôt, committée et relue avec la PR, et Claude comme Codex lisent la même copie. Vous pouvez la consulter dans **Development › Project memory**, par exemple :

| Type | Exemple |
| --- | --- |
| Feedback | Les écarts d'inventaire ne mettent pas le registre à jour automatiquement ; la mise à jour n'intervient qu'après confirmation du gestionnaire d'actifs |
| Project | La mise au rebut d'un équipement change son statut au lieu de supprimer l'enregistrement, car les audits ont besoin de conserver l'historique |
| Reference | Les durées avant mise au rebut et le calendrier d'inventaire suivent l'article « Règles de demande, de mise au rebut et d'inventaire des équipements » dans la base de connaissances |

![Mémoire de projet : consultation par projet et par dépôt, filtrage par type](https://static-docs.nocobase.com/20261028205613068.png)

Pour demander aux agents de mémoriser une règle, indiquez-le directement à l'agent sur la tâche. Consultez [Mémoire de projet](../studio/project/project-memory.md).

**Terminé lorsque** : les politiques de gestion des actifs sont enregistrées dans la base de connaissances et `itam-checklist` est rattachée à `itam-lite`.
