---
title: "Données de référence"
description: "Gérez les catégories, modèles, produits logiciels, fabricants, fournisseurs, emplacements, départements et collaborateurs dans NocoITAM. Ils définissent ce qu’est un actif, où il se trouve et à qui il appartient."
---

Les données de référence constituent le socle du registre des actifs : chaque appareil, fiche de stock et licence s’y réfère. Le menu **Reference data** regroupe les pages ci-dessous, et **Overview** présente en un seul schéma la manière dont elles s’articulent.

| Page | Ce qu’elle enregistre |
| --- | --- |
| **Categories** | Les types d’actifs et leurs règles, structurés en arborescence par type d’actif, par exemple « Computers › Laptops » |
| **Models** | Les modèles précis d’appareils, d’accessoires, de consommables et de composants, par exemple « Dell Latitude 5440 » |
| **Software products** | Les logiciels auxquels se rapportent les licences, par exemple « Figma Professional » |
| **Manufacturers** | Les fabricants des modèles et éditeurs des produits logiciels, avec leur site web et leurs coordonnées de support |
| **Vendors** | Les tiers auprès desquels vous achetez, ou qui assurent la réparation, la location ou le recyclage ; un fournisseur peut cumuler plusieurs types |
| **Locations** | Une arborescence d’entreprises, de campus, de bâtiments, d’étages, de salles, de baies et d’entrepôts |
| **Departments** | L’arborescence des départements, avec leurs responsables, postes et dotations d’arrivée |
| **People** | Les collaborateurs et les actifs à leur nom ; voir [Collaborateurs, arrivées et départs](people.md) |

**Catégories.** Une catégorie de premier niveau détermine un type d’actif — appareil, accessoire, consommable, composant ou licence — dont héritent ses sous-catégories. Les règles et valeurs par défaut définies sur une catégorie s’appliquent aux actifs qu’elle contient :

- **Règles** : obligation ou non d’un numéro de série, et possibilité d’attribuer l’actif à une personne. Les appareils nécessitant un numéro de série doivent chacun en recevoir un lors de la réception.
- **Valeurs par défaut** : mode d’amortissement (sans amortissement, ou linéaire avec une durée d’utilité et un taux résiduel), durée de garantie en mois, cycle de renouvellement et cycle d’audit. La date de renouvellement prévue d’un appareil correspond à sa date d’achat augmentée du cycle de renouvellement, et sa valeur nette comptable est recalculée chaque mois selon le mode d’amortissement.
- **Champs étendus** : informations complémentaires à consigner au-delà des champs standard, comme la mémoire vive et la taille d’écran d’un ordinateur portable. Un champ peut être de type texte, nombre, date, choix unique ou oui / non. Un champ déjà renseigné sur des fiches existantes peut uniquement être masqué, pas supprimé.

Lorsque vous créez une catégorie, indiquez son nom et son usage — par exemple « Projectors, for meeting rooms » — et l’IA complète la catégorie parente, les règles, les valeurs par défaut et les champs étendus ; sur une catégorie existante, sélectionnez **Refine**.

**Modèles et produits logiciels.** Un modèle appartient à une catégorie et consigne le fabricant, la référence modèle, les spécifications, la durée de garantie en mois, ainsi que les dates de fin de vie et de fin de support ; vous pouvez également importer une photo. Lorsque la catégorie définit des champs étendus, les valeurs saisies sur le modèle servent de valeurs par défaut pour les nouveaux appareils. Lors de la création d’un modèle ou d’un produit logiciel, saisissez le fabricant et le nom pour que l’IA complète le reste ; si un service de modèle capable de rechercher sur le web est connecté, elle effectue des recherches en ligne et cite ses sources, que vous vérifiez avant d’enregistrer. Sur une fiche existante, cliquez sur **Refine** pour la vérifier et la compléter. Lorsque l’IA structure une fiche dont le nom est identique ou proche d’une fiche existante, elle vous avertit afin d’éviter les doublons. La page d’un modèle liste ses appareils ou son stock, et celle d’un produit logiciel liste ses licences.

**Fabricants et fournisseurs.** Pour un fabricant, il suffit d’indiquer son nom ; l’IA renseigne le site web et les coordonnées de support depuis le web. Un fournisseur peut relever des types suivants : Equipment vendor, Software reseller, Service provider, Repair provider, Lessor, Recycler et Other ; la page d’un fournisseur liste les bons de commande, réparations et mises au rebut qui le concernent.

**Emplacements et départements.** Tous deux s’organisent en arborescence : l’arbre se trouve à gauche, les détails du nœud sélectionné à droite, et vous modifiez la hiérarchie par glisser-déposer. La page d’un emplacement liste les appareils et le stock qui y sont conservés ainsi que les collaborateurs qui y travaillent ; celle d’un département liste ses collaborateurs, les appareils qu’il possède et ses sous-départements. L’onglet **Onboarding kits** d’un département définit la dotation par défaut du département ainsi que celle de chaque poste ; voir [Dotations d’arrivée et préparation des nouveaux collaborateurs](people.md#onboarding-kits-and-preparing-joiners).

Un système nouvellement installé comporte déjà un jeu initial de catégories, d’emplacements, de départements et de dotations d’arrivée par département, rédigés dans la langue par défaut du système, sur lesquels vous pouvez vous appuyer. Les données existantes peuvent être importées depuis un fichier CSV ; voir [Import et export](import-and-export.md).
