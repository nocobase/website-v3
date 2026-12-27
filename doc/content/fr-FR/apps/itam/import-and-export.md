---
title: "Import et export"
description: "Importez votre registre des actifs et vos données de référence existants dans NocoITAM depuis des fichiers CSV, et exportez les fiches visibles dans une liste."
---

Toutes les listes d’actifs, d’achats, de réparations, de mises au rebut, d’audits et de données de référence peuvent être exportées au format CSV, et les suivantes peuvent être importées :

| Groupe | Éléments importables |
| --- | --- |
| Actifs | Équipements, accessoires, consommables, composants, licences |
| Opérations | Bons de commande |
| Données de référence | Catégories, modèles, produits logiciels, fabricants, fournisseurs, emplacements, départements, collaborateurs |

Les réparations, les mises au rebut et les audits peuvent uniquement être exportés, et non importés.

**Importer des fiches**

Le menu **Import / export** dans la barre d’outils d’une liste regroupe les deux actions. Les personnes autorisées à créer un type de fiche y voient l’option **Import CSV**. Les listes qui ne prennent pas en charge l’import affichent uniquement le bouton **Export CSV**.

1. Sélectionnez **Import CSV**, puis cliquez sur la zone de dépôt pour choisir un fichier CSV ou glissez-déposez-y un fichier. La première ligne du fichier contient les noms de colonnes.
2. Sous **Column mapping**, chaque champ apparaît à gauche avec la colonne correspondante du fichier à droite ; les champs sans colonne associée sont grisés avec la mention **Not mapped**. Les colonnes portant le nom d’un champ sont associées automatiquement, y compris les noms de colonnes d’un fichier exporté depuis NocoITAM dans votre langue : un fichier exporté peut donc être réimporté sans remappage. Pour les fiches associées, comme le modèle, l’emplacement ou le département d’un équipement, saisissez leur nom ; le rapprochement se fait par nom.
3. Sélectionnez **Validate**. NocoITAM indique combien de fiches seront créées, combien seront mises à jour et quelles lignes comportent des erreurs ; aucune donnée n’est écrite à cette étape. Les dates doivent être de vraies dates calendaires au format YYYY-MM-DD. Si vous modifiez ensuite le mappage, relancez la validation.
4. Sélectionnez **Import N records**. Les lignes en erreur sont ignorées et les autres sont importées ; vous pouvez cliquer sur **Download error rows** pour les corriger et les réimporter.

L’import détermine s’il faut créer ou mettre à jour une fiche à partir d’un champ unique : le numéro d’équipement ou le numéro de série pour les équipements, le matricule ou l’adresse e-mail pour les collaborateurs, et le nom pour les autres fiches. Les fiches existantes sont mises à jour, mais le modèle et le numéro d’un équipement, le type et la quantité d’une fiche de stock ainsi que le type d’une licence ne sont pas modifiés. Les équipements importés entrent dans le registre des actifs avec le statut **In stock** et sont ensuite attribués à leurs utilisateurs. Un équipement loué ou emprunté doit mentionner son prêteur et sa date de restitution dans le fichier.

Pour les bons de commande, chaque ligne du fichier correspond à une ligne de commande, et les lignes partageant le même numéro de commande forment un seul bon de commande : la première ligne renseigne les informations du bon de commande lui-même, et chaque ligne constitue un poste. Les numéros de commande figurant dans le fichier ne servent qu’au regroupement ; NocoITAM attribue ses propres numéros. En l’absence de colonne de numéro de commande, chaque ligne devient un bon de commande distinct. Les bons de commande ne peuvent être que créés, jamais mis à jour ; si une ligne d’un bon de commande comporte une erreur, l’ensemble de ce bon de commande n’est pas importé, et **Import N records** compte les bons de commande, et non les lignes.

Les fiches importées portent la mention **through a data import** dans leur historique.

**Exporter des fiches**

Cliquez sur **Import / export** et choisissez le format d’export souhaité afin d’exporter les fiches correspondant aux filtres actifs de la liste, dans la limite de 5 000 fiches. Choisissez **Visible columns** pour exporter les colonnes affichées dans la liste, ou **All fields** pour inclure tous les champs. Les bons de commande peuvent également être exportés **By line**, à raison d’une ligne par poste avec les colonnes du bon de commande répétées, dans le format attendu par l’import de bons de commande. Les noms de colonnes et valeurs d’options du fichier sont dans votre langue. L’export ne contient que les champs que vous êtes autorisé à voir ; par exemple, une personne qui n’a pas accès aux coûts ne les retrouve pas dans le fichier. Les fiches liées (modèles, emplacements, collaborateurs, etc.) sont exportées sous forme de noms, ce qui vous permet de modifier le fichier exporté puis de le réimporter. Lorsque la liste des équipements est filtrée par **Sync status**, l’export inclut également les équipements filtrés.

Les tableaux des [Rapports](workbench-and-reports.md) peuvent eux aussi être exportés au format CSV.
