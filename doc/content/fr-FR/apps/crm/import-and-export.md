---
title: "Import et export"
description: "Importez des leads, opportunités, entreprises et contacts dans NocoCRM depuis des fichiers CSV, et exportez les fiches auxquelles vous avez accès."
---

Les leads, opportunités, entreprises et contacts peuvent être importés et exportés au format CSV directement depuis leurs listes. Les tâches et les validations ne sont pas prises en charge.

## Importer des fiches

Les utilisateurs autorisés à créer des fiches voient le bouton **Import CSV** dans la barre d'outils de la liste.

1. Sélectionnez **Import CSV**, puis **Download template**. Les en-têtes de colonnes du modèle correspondent aux noms de champs attendus par NocoCRM.
2. Remplissez les lignes. Pour les fiches associées, comme l'entreprise d'une opportunité ou le responsable d'une fiche, indiquez leur identifiant (`ID`). Les [champs personnalisés](custom-fields.md) des entreprises et des contacts disposent chacun de leur propre colonne ; séparez plusieurs choix par des virgules ou des points-virgules.
3. Sélectionnez votre fichier. NocoCRM le vérifie et affiche le nombre de lignes pouvant être importées.

Un fichier peut contenir jusqu'à 500 lignes et peser au maximum 5 Mo. Toutes les lignes sont enregistrées ensemble : si une seule ligne échoue, aucune n'est enregistrée.

Les leads importés ne sont pas relancés automatiquement par l'IA. Pour les faire examiner, lancez une relance sur chaque lead ou attendez la vérification quotidienne.

## Exporter des fiches

**Export CSV** exporte toutes les fiches correspondant aux filtres actifs de la liste, avec les champs que vous êtes autorisé à consulter. L'export requiert la permission **Export records**, attribuée aux responsables commerciaux ; consultez [Rôles et permissions](roles-and-permissions.md).
