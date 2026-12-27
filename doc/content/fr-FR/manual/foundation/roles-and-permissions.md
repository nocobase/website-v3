---
title: Rôles et permissions
metaDescription: Comprenez le modèle d'autorisation unifié de NocoBase — accès aux pages, opérations métier, périmètres de lignes, permissions de lecture/écriture par champ, règles par défaut/de partage/de restriction, revue avant enregistrement et vérification des permissions partagée entre utilisateurs, clés API et agents métier.
---

**Rôles et permissions** (**Roles and permissions**) fournit un modèle d'autorisation unifié couvrant les menus et pages, les opérations métier, les **périmètres de données par ligne**, les **permissions de lecture/écriture par champ** ainsi que la confirmation humaine sur les actions à haut risque. Les requêtes provenant du navigateur, des [agents métier](business-agents.md), de la [CLI applicative](cli-and-mcp.md) et des [clés API](api-keys.md) passent toutes par les mêmes contrôles côté serveur, avec application des règles de lignes et de champs directement au niveau des requêtes en base de données.

- **Administration** : **System settings › Roles & permissions** (`/main/settings/roles`)

## Modèle de permissions unifié

| Acteur | Source des permissions | Accès aux pages | Périmètre de données par ligne | Actions `humanOnly` |
| --- | --- | --- | --- | --- |
| **Rôle (personne)** | Un ou plusieurs rôles attribués (**union** des rôles) | **Oui** | Périmètres des rôles combinés aux règles de données | **Autorisées** (session navigateur) |
| **Clé API** | Clé personnelle = permissions de l'utilisateur ∩ portées sélectionnées ; Clé système = jeu de permissions dédié | Non | Les clés personnelles suivent l'utilisateur et peuvent restreindre davantage ; les clés système ignorent les portées « mes ... » tout en respectant les règles de restriction | **Bloquées** |
| **Agent métier** | Suit par défaut les opérations métier de l'utilisateur appelant (hors System settings), avec plafond personnalisé optionnel | Non | Hérite toujours du membre appelant | **Bloquées** |

Les opérations à haut risque — comme la modification des rôles, la gestion des clés API, la suppression d'utilisateurs ou l'annulation définitive de commandes critiques — sont marquées **`humanOnly`** afin que seuls des humains connectés dans un navigateur puissent les exécuter, jamais des clés API ni des agents métier.

## Rôles et dimensions de permissions

![System settings › Roles & permissions : 1 onglets principaux, 2 liste des rôles, 3 quatre dimensions de permissions, 4 opérations métier et périmètres par ligne](https://static-docs.nocobase.com/v3/manual/foundation/roles-editor-v2.webp)

Faites correspondre chaque zone de la capture ci-dessus :

1. **Roles / Data rules / Permission check** : configurez les permissions de base par rôle, superposez des règles de partage inter-équipes ou des plafonds, et diagnostiquez les droits effectifs de tout membre ou clé API.
2. **Liste des rôles** : le rôle intégré **System administrator (`root`)** détient un accès complet (au moins un membre doit y rester affecté) et **Member (`member`)** détient les permissions de base — attribuez les opérations métier sensibles à des rôles métier dédiés (par exemple commercial, responsable commercial, finance).
3. **Quatre dimensions** :
   - **Page access** : contrôle la visibilité dans les menus et l'accès direct par URL (rôles uniquement) ; masque les pages décochées et bloque la visite directe sans filtrer les données de l'API.
   - **Business operations** : applique le contrôle d'accès côté serveur aux API et à la base de données.
   - **System settings** : délègue certains modules d'administration précis (par exemple uniquement Notifications et Tâches planifiées).
   - **Members** : gère l'affectation des membres au rôle (partagée avec [Utilisateurs](users.md), appliquée immédiatement) ; les modifications des trois autres onglets ouvrent d'abord **Review & save**, qui récapitule chaque droit ajouté, retiré ou élargi et signale les changements à haut risque avant prise d'effet.
4. **Opérations, périmètres de lignes et permissions de champs** :
   - **Périmètres par ligne** : sélectionnez le périmètre directement sur chaque opération — prêts à l'emploi : **All records, Records I own, Records I created, My departments, My departments and subdepartments, Custom filter, Specific records**, ou alignez une action sur le périmètre de lecture (**Same as view**). Sur la capture pour `sales_rep`, Commandes et Clients sont limités à **Records I own**, Modifier suit **Same as view**, et **Approve** est marqué **Sensitive** et laissé décoché.
   - **Permissions par champ** : contrôlez indépendamment les **champs lisibles et modifiables par opération** (lecture, création, modification, export) — par exemple masquer `costPrice` et `margin` lorsque les commerciaux consultent des commandes, ou n'autoriser la modification que des notes tout en verrouillant le prix final. Les règles de champs sont filtrées ou bloquées côté serveur afin que l'interface, l'API, les exports et les agents soient strictement identiques.

## Règles de données (Data rules)

Lorsque les périmètres de rôles seuls ne suffisent pas à exprimer un accès de base, un partage inter-équipes conditionnel ou ciblé, ou un plafond strict, passez sur **Data rules** :

> **Lignes effectives = (Accès par défaut + Périmètres de rôles + Règles de partage) ∩ Règles de restriction**

Prérequis : **les règles de données n'accordent jamais une action** — l'utilisateur doit déjà disposer de l'opération (par exemple `Orders › View`).

![System settings › Roles & permissions › Data rules affichant Default access, Sharing rules et Restriction rules](https://static-docs.nocobase.com/v3/manual/foundation/roles-data-rules-v2.webp)

- **Default access (accès de base)** : par exemple, toute personne disposant de `Orders › View` voit ses propres commandes, ou tout le monde peut lire les annonces publiées — configuré une seule fois au lieu de le répéter sur chaque rôle. Comme cette règle s'unit aux périmètres de rôles, la régler sur « All records » ne pourra plus être restreinte par un rôle seul.
- **Sharing rules (partage conditionnel ou sur enregistrements précis)** : partagez des enregistrements correspondant à une **condition de filtre** (par exemple toutes les commandes de la région Est supérieures à `500 k$` partagées en continu avec le directeur grands comptes) ou des **enregistrements spécifiques** (par exemple trois commandes clés partagées avec le responsable après-vente lors des livraisons de fin de mois) avec les utilisateurs ou rôles choisis sans exposer toute la table (impossible de partager « All records »).
- **Restriction rules (plafond strict, priorité maximale)** : par exemple, des stagiaires affectés au rôle Commercial ne doivent jamais voir les contrats archivés ou confidentiels — ajoutez une règle de restriction **précisant ce qui reste autorisé** (comme `status ≠ archived`) ; tout ce qui sort de ce cadre est refusé par le serveur, en prenant le pas sur tous les rôles et règles de partage.

## Vérification des permissions (Permission check)

Lorsqu'un membre signale des enregistrements manquants — ou pour auditer une clé API ou un module nouvellement créé — ouvrez **Permission check** (réservé aux administrateurs système) :

![System settings › Roles & permissions › Permission check inspectant les droits effectifs et la cohérence pages/opérations](https://static-docs.nocobase.com/v3/manual/foundation/roles-permission-check-v2.webp)

- **Check access** : sélectionnez un membre, une clé système ou une clé personnelle pour inspecter ses permissions effectives et la cohérence entre pages et opérations (par exemple une page autorisée sans son opération de lecture). Cliquez sur **Why?** sur n'importe quel élément pour tracer précisément les rôles, règles de données ou blocages `humanOnly`.
- **Configuration health** : détecte les droits obsolètes, les ressources non montées ou les routes sans titre.

## Demander à votre agent de code de déclarer des permissions métier

Les pages sans permissions déclarées sont par défaut réservées aux administrateurs système, les périmètres de lignes sont compilés dans les requêtes SQL et `pnpm nocobase authorization check` détecte statiquement les gardes manquantes :

```prompt
Construis un module Contrats :
Les juristes peuvent consulter et modifier uniquement leurs propres contrats ; les responsables juridiques peuvent consulter tous les contrats de leur département et de ses sous-départements.
Marque « Annuler le contrat » comme action à haut risque et human-only pour les responsables juridiques (bloquée pour les clés API et les agents métier), et ne rattache aucune permission de contrat au rôle intégré Member.
```

## Documentation associée

- Gérer les comptes et l'attribution des rôles : [Utilisateurs](users.md)
- Périmètres de lignes par département : [Organisation](organization.md)
- Identifiants personnels et système : [Clés API](api-keys.md)
- Masquer des menus vs révoquer un accès : [Pages et menus](pages-and-menus.md)
- Référence développeur : [Développer › Permissions](../../core/using-plugins/authorization/permissions.md)
