---
title: Organisation
metaDescription: Gérez votre arborescence de départements, les rattachements principaux et secondaires, les responsables de département et les intitulés de poste dans System settings › Departments, ainsi que l'organigramme, les lignes hiérarchiques, l'import Excel, le journal des modifications et l'import en langage naturel avec les agents de code.
---

**Organisation** maintient un référentiel unique pour vos départements, rattachements, intitulés de poste et lignes hiérarchiques. Une fois renseigné ici, ce référentiel synchronise automatiquement les champs de département propriétaire dans les formulaires, les périmètres « Mes départements / Mes départements et sous-départements » dans [Rôles et permissions](roles-and-permissions.md), ainsi que le routage « Responsable de département / Supérieur » dans les validations.

- **Administration** : **System settings › Departments** (`/main/settings/department/members`)
- **Éditions** : l'arborescence des départements, les rattachements, les responsables et les intitulés de poste sont intégrés dès l'édition Community ; **l'organigramme, les lignes de rattachement direct, l'import Excel en masse et le journal des modifications** nécessitent l'édition Enterprise.

## Départements, rattachements et intitulés de poste

Les membres proviennent de [Utilisateurs](users.md) (les comptes de service et clés API système ne peuvent pas appartenir à un département) :

![System settings › Departments : 1 onglets incluant les vues Enterprise, 2 arborescence multi-niveaux des départements, 3 membres et intitulés de poste, 4 import Excel et ajout de membres](https://static-docs.nocobase.com/v3/manual/foundation/departments-members-v2.webp)

1. **Onglets** : l'édition Community inclut **Departments & members** et **Job titles** ; Enterprise ajoute **Org chart**, **Reporting** et **Change log**.
2. **Arborescence des départements** : imbrication illimitée et plusieurs départements racines possibles (les noms ne peuvent pas contenir `/`). Chaque nœud affiche l'effectif dédupliqué incluant les sous-départements, avec un filtre rapide pour repérer les utilisateurs non affectés. La suppression d'un département guide la réaffectation des membres et des enregistrements historiques.
3. **Membres et intitulés de poste** :
   - **Rattachement principal et rattachements multiples** : un membre peut appartenir à plusieurs départements, avec exactement un **département principal** (utilisé comme point de départ pour la résolution du supérieur hiérarchique).
   - **Responsables de département** : zéro, un ou plusieurs responsables par département pour le routage des validations — être désigné responsable **n'accorde aucune permission de données supplémentaire**.
   - **Intitulés de poste (Job titles)** : catalogue partagé ; un membre peut porter un intitulé différent selon le département, et un intitulé utilisé peut être désactivé plutôt que supprimé.
4. **Ajout et import en masse** : ajoutez des membres depuis l'interface, importez un classeur Excel dans l'édition Enterprise, ou demandez en langage naturel à votre agent de code d'importer un annuaire existant ou de le synchroniser depuis votre SIRH, Feishu ou DingTalk.

### Périmètres de données par département et routage des validations

- **Périmètres de données** : toute table métier dotée d'une colonne de département propriétaire (`departmentId`) débloque automatiquement les portées **My departments** et **My departments and subdepartments** dans [Rôles et permissions](roles-and-permissions.md).
- **Résolution des responsables et supérieurs** : le routage des validations et workflows identifie le responsable du département principal du demandeur, puis remonte l'arborescence jusqu'à l'ancêtre le plus proche disposant d'un responsable si aucun n'est défini directement.

## Capacités Enterprise

L'activation du plugin d'organisation Enterprise conserve intacts vos départements et permissions existants tout en ajoutant quatre capacités :

- **Organigramme (Org chart)** : visualisation hiérarchique interactive signalant les départements **No head** (sans responsable), avec focus sur une branche et export PNG/SVG propre sur fond clair.

![Organigramme Enterprise visualisant les départements, les responsables et l'effectif actif avec focus sur branche et export PNG/SVG](https://static-docs.nocobase.com/v3/manual/foundation/departments-org-chart-v2.webp)

- **Lignes hiérarchiques et supérieurs directs (Reporting)** : en complément des **supérieurs de département déduits automatiquement (lignes pleines)**, assignez jusqu'à 10 **supérieurs directs (lignes pointillées)** pour les organisations matricielles ou transverses. Chaque modification **bloque les boucles hiérarchiques circulaires** en affichant la chaîne complète ; inspectez toute la chaîne ascendante d'une personne sous **Reporting**.

![Graphe de rattachement affichant en lignes pleines les supérieurs de département et en lignes pointillées les supérieurs directs transverses](https://static-docs.nocobase.com/v3/manual/foundation/departments-reporting-v2.webp)

- **Import Excel en masse** : prévalide l'ensemble du classeur avant d'appliquer les changements de manière atomique — toute erreur bloque l'écriture partielle et génère un fichier d'erreurs annoté.
- **Journal des modifications et export (Change log)** : enregistre automatiquement chaque changement de département, membre, responsable, intitulé, ligne hiérarchique et import, avec recherche par opérateur, date et type, ainsi que l'export.

## Permissions d'administration

Dans [Rôles et permissions](roles-and-permissions.md), `department.read` donne accès en lecture seule aux départements, intitulés et chaînes hiérarchiques ; `department.manage` autorise les modifications de structure, la gestion des supérieurs directs, l'import en masse ainsi que la consultation et l'export du journal des modifications.

## Demander à votre agent de code d'importer ou de connecter vos départements

Au-delà de l'édition dans l'interface ou de l'import Excel, fournissez directement votre organigramme, un annuaire CSV/Excel ou votre répertoire RH à votre agent de code pour l'importer ou le brancher sur vos validations et permissions :

```prompt
Importe org-roster.csv depuis le répertoire du projet dans les départements et utilisateurs de cette application :
Crée l'arborescence multi-niveaux des départements, crée les comptes membres et affecte les départements principaux/secondaires, les intitulés de poste et les responsables de département. Montre-moi un aperçu récapitulatif avant d'appliquer les changements.
```

```prompt
Ajoute un champ département propriétaire aux Commandes clients (Sales Orders) initialisé par défaut avec le département principal du créateur.
Les responsables commerciaux peuvent consulter les commandes de leur département et de ses sous-départements ; les commandes dépassant 500 k$ passent d'abord par le responsable de département, puis par le manager direct.
```

## Documentation associée

- Gérer les comptes membres et les rôles : [Utilisateurs](users.md)
- Synchroniser les départements et les départements principaux depuis LDAP / Active Directory : [Synchronisation des utilisateurs](user-sync.md)
- Configurer les périmètres de lignes par département : [Rôles et permissions](roles-and-permissions.md)
- Référence développeur : [Développer › Service tokens](../../develop/reference/service-tokens.md)
