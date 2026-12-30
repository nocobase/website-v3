---
title: Paramètres de l'espace de travail
metaDescription: Configurez les préfixes de clés de tâches par défaut, le rôle attribué aux nouveaux membres et les étiquettes partagées à l'échelle de tous les projets dans Studio.
---

Sous **Settings › Workspace**, les administrateurs et propriétaires définissent les réglages par défaut applicables à tout l'espace de travail : le préfixe par défaut des clés de tâches, le rôle attribué aux membres nouvellement invités et les étiquettes partagées entre projets. Pour les comptes membres et les politiques d'autorisation, consultez [Membres et rôles](members-and-roles.md).

## Paramètres généraux

Ouvrez **Settings › Workspace › General** pour configurer les valeurs par défaut de votre équipe :

![Configurer le préfixe par défaut des clés de tâches et le rôle des nouveaux membres sous Settings › Workspace › General](https://static-docs.nocobase.com/v3/studio/workspace-general-en-20261225.webp)

| Paramètre | Description |
| --- | --- |
| Task key prefix | Préfixe appliqué par défaut aux nouveaux projets (par exemple `NB` génère `NB-1`, `NB-2`, etc.). Chaque projet peut surcharger ce préfixe dans [Paramètres du projet](../project/settings.md). Modifier le préfixe global ne renomme pas les tâches existantes |
| Default role for new members | Rôle attribué automatiquement lorsqu'un membre invité accepte son invitation et rejoint l'espace de travail pour la première fois (**Member** par défaut). Ce rôle est appliqué une seule fois à l'arrivée et peut être modifié ou retiré ensuite dans [Membres et rôles](members-and-roles.md) |

> [!NOTE] Supprimer un rôle défini par défaut
> Si un rôle personnalisé est actuellement sélectionné comme **Default role for new members**, choisissez un autre rôle par défaut sur cette page avant de le supprimer de la liste des rôles.

## Étiquettes globales

Ouvrez **Settings › Workspace › Labels** pour créer et administrer des étiquettes partagées disponibles dans chaque projet afin de classer les tâches, filtrer les vues et suivre vos indicateurs de livraison.

![Créer et gérer des étiquettes partagées sous Settings › Workspace › Labels](https://static-docs.nocobase.com/v3/studio/workspace-labels-en-20261225.webp)

- **Structurer selon des axes clairs** : définissez un jeu concis d'étiquettes par domaine métier, module, urgence ou type de changement, avec des couleurs distinctes afin que vos coéquipiers puissent filtrer rapidement dans [Mes tâches](../use/my-tasks.md) et **Development › Tasks**.
- **Synchronisation automatique à la modification** : renommer une étiquette ou changer sa couleur met immédiatement à jour toutes les tâches qui la portent. Supprimer une étiquette retire uniquement l'étiquette sans jamais supprimer les tâches associées.
- **Administration en CLI** : les membres connectés à `nb-studio` disposant des droits requis peuvent également consulter et gérer les étiquettes de l'espace de travail via `nb-studio label`. Consultez la [référence CLI nb-studio](../reference/cli.md).
