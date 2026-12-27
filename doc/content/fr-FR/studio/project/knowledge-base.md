---
title: Base de connaissances
metaDescription: Organisez les règles métier partagées et les fichiers de référence dans des espaces système et projet, suivez leur statut de vérification, gérez les permissions, collaborez avec les agents et prévisualisez les fichiers HTML.
---

La **Base de connaissances** (**Knowledge Base**) rassemble les règles métier partagées, spécifications produit, politiques et fichiers de référence de votre équipe afin que membres et agents travaillent à partir de la même source de vérité pendant la planification, le développement et la réception. Contrairement à la [Mémoire de projet](project-memory.md) — qui accumule automatiquement le contexte technique dans chaque dépôt de code — la base de connaissances est conçue pour la curation humaine sur le long terme, la navigation structurée et un contrôle d'accès fin.

## Gérer les documents de la base de connaissances

La base de connaissances s'organise en deux types d'espaces :

| Espace | Rôle | Administré par |
| --- | --- | --- |
| Connaissances système | Politiques d'entreprise, glossaires et références transverses partagés entre projets | Administrateurs |
| Connaissances projet | Besoins, règles métier, brouillons sources et pièces jointes propres à un projet | Chefs de projet et membres autorisés |

Parcourez tous les contenus auxquels vous avez accès depuis **Develop › Knowledge Base** dans la barre latérale, ou ouvrez l'onglet **Knowledge** d'un projet pour vous concentrer sur celui-ci. Les tâches de développement peuvent s'appuyer à la fois sur la base de connaissances du projet courant et sur toute connaissance système que l'initiateur est autorisé à consulter. Appuyez sur <kbd>⌘K</kbd> (<kbd>Ctrl</kbd>+<kbd>K</kbd> sous Windows et Linux) pour rechercher dans les titres et le texte extrait à travers tous les espaces.

![Organisez la documentation métier et les fichiers de référence dans la base de connaissances du projet](https://static-docs.nocobase.com/studio-en-knowledge-20261111-normal-2x.webp)

Pour ajouter ou importer un contenu :

1. Sélectionnez l'espace ou le dossier cible (les dossiers peuvent être imbriqués jusqu'à quatre niveaux).
2. Créez un nouvel article Markdown ou téléversez un fichier existant.
3. Enregistrez, vérifiez le rendu ainsi que le texte extrait, puis mettez à jour le statut de vérification une fois validé.

Studio extrait automatiquement le texte des fichiers PDF, Word, Excel, PowerPoint, CSV, texte brut, Markdown et JSON pour la recherche plein texte et la lecture par les agents. Les images ne font pas l'objet d'une reconnaissance optique (OCR), mais les fichiers originaux restent téléchargeables. Lors de la lecture d'un article Markdown, passez en mode **Preview** pour un affichage plein écran. Lorsque vous ouvrez un fichier depuis un lien de citation d'un agent, la vue **Extracted text** met en surbrillance les lignes citées afin de vérifier la source immédiatement.

## Statut de vérification

Chaque article et fichier importé porte un statut de vérification permettant aux membres comme aux agents de distinguer les règles validées des brouillons non relus :

- **Verified** : relu et confirmé par l'équipe comme référence faisant foi pour le développement et la réception.
- **Unverified** : document fraîchement importé ou modifié qui n'a pas encore été relu — vérifiez son exactitude avant de vous y appuyer.

Chaque enregistrement crée une nouvelle version dans l'historique du document pour suivre l'évolution des modifications dans le temps. Les documents obsolètes peuvent être **Archived** afin d'être exclus de la recherche et de la récupération par les agents, puis restaurés si besoin.

## Contrôle d'accès

Les permissions peuvent être configurées indépendamment sur les espaces, dossiers, articles et fichiers (avec héritage par défaut depuis le parent) et attribuées à des membres, des rôles ou des membres de projet :

- **View** : consulter et télécharger les documents. Studio ne repose pas sur une file d'approbation de propositions de modification : si un membre en lecture seule repère une information obsolète, il peut demander une mise à jour dans un commentaire de tâche.
- **Edit** : créer, modifier et mettre à jour directement les documents.
- **Manage** : modifier les permissions d'accès et archiver ou restaurer les éléments.

## Accès en lecture et écriture des agents

Les agents opèrent strictement dans la limite des permissions de la personne ayant initié la tâche ou la session. Dès lors que l'initiateur dispose d'un accès en lecture, édition ou gestion sur un espace, l'agent peut rechercher, lire, rédiger, mettre à jour et organiser les entrées de la base de connaissances en son nom — sans toutefois jamais pouvoir archiver un élément à la place d'un humain.

```prompt
Transforme les « règles d'approbation des commandes de fournisseurs de niveau C » que nous venons de confirmer dans cette tâche en document et enregistre-le dans le dossier « Règles achats » de la base de connaissances du projet.
```

## Enregistrer des pièces jointes de tâche dans la base de connaissances

Lorsqu'un membre dépose une ressource réutilisable dans une tâche ou une session — telle qu'une grille de notation, une spécification d'API ou un schéma de workflow — un agent peut utiliser `nb-studio kb offer` pour afficher une carte de suggestion **Save to Knowledge Base**. Si l'auteur du dépôt ou le responsable de la tâche dispose des droits d'édition dans l'espace cible, il lui suffit de choisir l'espace et le dossier sur la carte pour enregistrer le fichier en un clic. Les fichiers utiles à une seule tâche peuvent tout simplement rester sur la tâche.

## Prévisualiser les fichiers HTML

Les fichiers `.html` et `.htm` importés dans la base de connaissances, les tâches ou les sessions permettent de basculer entre les vues **Rendered page** et **Source**. Copier le lien d'aperçu permet de le partager avec vos collègues ; seuls les membres disposant d'un droit de lecture sur le fichier sous-jacent peuvent l'ouvrir.

Par sécurité, les aperçus HTML restituent par défaut des pages statiques sans exécuter de scripts. Pour autoriser l'exécution de scripts dans les aperçus (par exemple pour des prototypes HTML interactifs), demandez à un administrateur de configurer `studio.htmlPreview.origin` sur un domaine dédié, distinct de l'origine principale de Studio — consultez la [référence de configuration](../reference/config.md#html-file-previews).
