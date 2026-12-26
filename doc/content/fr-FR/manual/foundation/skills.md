---
title: Skills
metaDescription: "Gérez des paquets Agent Skills versionnés dans NocoBase 3 : comprenez comment les Skills se rattachent aux Chat Agents et aux agents de code via l'attachement global ou par périmètre métier, éditez en ligne ou importez/exportez des archives zip, et comparez ou restaurez vos versions en toute sécurité."
---

**Skills** permet aux équipes d'empaqueter leurs procédures opérationnelles (SOP), règles de SLA, listes de contrôle de validation, standards de réponse client et scripts utilitaires afin que les [Agents métier](business-agents.md) en ligne (Chat Agents comme agents de code) appliquent systématiquement les mêmes règles — sans répéter les consignes dans chaque conversation ni modifier le code source lorsque les politiques évoluent.

- **Administration** : **System settings › AI › Skills** (`/main/settings/skills`)

![Liste System settings › AI › Skills affichant les noms des Skills, leurs descriptions, les badges d'attachement global, le nombre de fichiers, les versions et les horodatages](https://static-docs.nocobase.com/v3/manual/foundation/agents/skills-list.webp)

## Comment les Skills s'attachent aux agents métier

Dans NocoBase 3, les Skills ne s'activent pas une par une sur la fiche de chaque agent. Elles s'appliquent par **périmètre** selon deux modalités :

1. **Attachement global en un clic (s'applique à tous les agents en ligne)** :
   Ouvrez la page de détail d'une Skill et activez **Global attachment** sous **Attachments** (enregistrement immédiat). À compter de cet instant :
   - Toute nouvelle conversation **Chat Agent** démarrée depuis le panneau de discussion charge automatiquement toutes les Skills attachées globalement ;
   - Toute nouvelle exécution d'**agent de code** distribuée sur un runtime reçoit par défaut toutes les Skills attachées globalement.
   Les Skills attachées globalement affichent un badge **Global** dans la liste.
2. **Attachement ciblé par module, projet ou point d'entrée dédié** :
   Si une règle ne doit s'appliquer que dans un contexte précis — par exemple charger `order-approval-check` uniquement sur le point d'entrée de pré-revue des validations de commandes, ou charger des conventions propres à un projet dans un seul projet ou répertoire de travail — laissez **Global attachment désactivé** et demandez à votre agent de code de lier cette Skill au périmètre métier, projet ou point d'entrée cible. Toutes les liaisons actives apparaissent sous **Attachments** sur la page de détail de la Skill.

### Ordre de priorité et lecture à la demande

- **Priorité à trois niveaux** : lorsque plusieurs niveaux attachent des Skills portant le même `name`, le niveau le plus spécifique l'emporte sur le plus général :
  ```text
  Global attachment → Business scope (module, project, or dedicated entry) → Workdir
  ```
- **Chargement à la demande** : les agents en ligne voient d'abord uniquement le `name` et la `description` de chaque Skill attachée depuis l'en-tête YAML de `SKILL.md`, et ne lisent le corps complet ou les fichiers de `references/` et `scripts/` que lorsque la tâche le requiert — ce qui évite d'encombrer le contexte avec des règles hors sujet.

## Structure d'un paquet et limites

Les Skills suivent le standard ouvert de répertoires **Agent Skills** et prennent en charge à la fois l'édition directe dans l'atelier et l'import/export `.zip` pour la sauvegarde ou la migration :

- **`SKILL.md` (obligatoire)** : en-tête YAML déclarant un `name` unique (nom du dossier) et une `description` (indiquant aux agents quand la lire), suivi des instructions (`200 KB` max).
- **`references/`, `scripts/`, `assets/` (optionnels)** : tableaux de référence, scripts utilitaires exécutables et fichiers modèles (jusqu'à 200 fichiers annexes, `5 MB` par fichier, `20 MB` au total par Skill, `25 MB` max pour l'upload `.zip`). Les fichiers sont dédupliqués sur le [Stockage de fichiers](file-storage.md) ; les répertoires vides ne sont pas enregistrés.

## Historique de versions, restauration et permissions

- **Versions immuables et restauration sûre** : chaque enregistrement ou import zip crée une nouvelle version avec détection optimiste des conflits, et les agents en ligne lisent toujours la dernière version. Utilisez **Compare** pour inspecter les différences fichier par fichier ; **Restore** enregistre l'instantané choisi en avant comme `vN+1` sans effacer l'historique intermédiaire.
- **Séparation des rôles** : la consultation, l'export et la comparaison requièrent la permission de lecture des Skills ; la création, l'import, la suppression et l'activation de l'attachement global requièrent la permission de gestion des Skills ; l'édition de Skills existantes peut en outre être déléguée aux responsables métier via des permissions métier.

## Skills vs Base de connaissances

- **[Skills](skills.md)** : règles et procédures indiquant aux agents *comment travailler* (grilles de validation, garde-fous de réponse, formats de sortie, scripts utilitaires), lues à la demande selon le périmètre et la description.
- **[Base de connaissances](knowledge.md)** : documentation de référence dans laquelle *humains et agents recherchent* selon leurs permissions (politiques d'entreprise, manuels produit, fichiers PDF/Office), récupérée et citée à la demande.

## Demander à votre agent de code de créer et lier une Skill

```prompt
Crée une Skill métier nommée order-approval-check qui demande à notre Agent de validation de vérifier, dans l'ordre, si la remise dépasse 15 %, si le client a des factures en retard de plus de 30 jours et si le stock couvre la date de livraison, puis de renvoyer un bloc structuré Synthèse / Risques / Recommandation sans jamais approuver ni rejeter à la place du valideur.
Ne l'attache pas globalement — lie-la uniquement au point d'entrée de l'Agent de validation sur la page de détail Validation de commande.
```

## Documentation associée

- Configurer les assistants en ligne qui lisent les Skills : [Agents métier](business-agents.md)
- Stocker les politiques d'équipe et documents de référence consultables : [Base de connaissances](knowledge.md)
- Configurer le disque sous-jacent pour les ressources des Skills : [Stockage de fichiers](file-storage.md)
- Guide développeur pour la liaison par périmètre : [Développer › Plugin Agents](../../core/using-plugins/agents-and-knowledge/agents.md)
