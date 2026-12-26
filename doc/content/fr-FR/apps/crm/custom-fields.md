---
title: "Champs personnalisés"
description: "Ajoutez vos propres champs aux entreprises et aux contacts dans NocoCRM sans écrire de code, et utilisez-les dans les formulaires, les filtres, l'import-export et l'IA."
---

Lorsque les champs intégrés des entreprises et des contacts ne suffisent pas, un administrateur peut en ajouter d'autres sans modifier le code : un niveau de compte, un lien vers un appel d'offres ou la date du premier contact.

![La page Custom fields listant les champs personnalisés des entreprises](https://static-docs.nocobase.com/v3/apps/crm/custom-fields.webp)

## Ajouter un champ

1. Ouvrez **System settings › Custom fields** et sélectionnez **Companies** ou **Contacts**.
2. Sélectionnez **Add field**, saisissez le **Field name** et choisissez le **Field type**. Un champ à choix unique ou multiple requiert également ses **Choices**, un par ligne, jusqu'à 100 au maximum.
3. Activez **Required** si le champ doit être obligatoire dans les formulaires.

Les types disponibles sont **Text**, **Long text**, **Number**, **Date**, **Single choice**, **Multiple choice** et **Link**. Le type d'un champ ne peut plus être modifié après sa création. Les entreprises et les contacts peuvent chacun compter jusqu'à 30 champs personnalisés.

Faites glisser les champs pour les réordonner, ou utilisez **Move up** et **Move down** dans le menu d'actions du champ. Les champs de type **Long text** apparaissent toujours en dernier.

**Required** ne s'applique qu'aux formulaires et aux modifications manuelles : la conversion d'un lead, la capture par l'IA et l'import peuvent laisser le champ vide.

## Où apparaissent les champs

| Emplacement | Ce que vous pouvez faire |
| --- | --- |
| Entreprises et contacts | Les renseigner dans les formulaires et sur la page de la fiche ; les modifications sont consignées dans la chronologie |
| Leads | Un lead embarque à la fois les champs personnalisés des entreprises et ceux des contacts, et les transmet respectivement lors de sa conversion |
| Listes | Filtrer par champs à choix unique ; les champs personnalisés ne s'affichent pas en colonnes |
| Recherche | Retrouver des fiches d'après le contenu de ces champs |
| [Import et export](import-and-export.md) | Une colonne par champ ; séparez plusieurs choix par des virgules ou des points-virgules |
| IA | **Lead follow-up**, **Opportunity follow-up**, **Approval review** et **Task preparation** les lisent, et le [Sales Expert](assistant.md) peut proposer de les renseigner à partir de ce que vous lui indiquez |

Les droits de consultation et de modification des champs personnalisés suivent ceux de la fiche qui les porte : ils ne disposent pas de permissions propres.

## Désactiver ou supprimer un champ

- **Désactiver** : le champ est masqué partout. Ses valeurs sont conservées et réapparaissent dès que vous le réactivez.
- **Supprimer** : le champ ainsi que ses valeurs sur toutes les fiches sont effacés définitivement. La boîte de confirmation vous indique combien de fiches contiennent une valeur.

Les champs personnalisés ne peuvent être ajoutés qu'aux entreprises et aux contacts, et les leads les reprennent automatiquement. Pour ajouter un champ aux opportunités, aux tâches ou à d'autres fiches, ou pour utiliser des types tels que les formules et les relations, modifiez le code ; consultez [Modèle de données](data-model.md#changing-the-data-model).
