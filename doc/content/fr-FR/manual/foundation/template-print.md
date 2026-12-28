---
title: Impression de modèles
metaDescription: Concevez des modèles Word, Excel ou PowerPoint et générez des contrats, confirmations de commande et relevés soumis aux permissions au format Office natif ou PDF dans NocoBase.
---

**Impression de modèles** (**Template printing**) vous permet de concevoir vos contrats, confirmations de commande, bons de livraison et relevés directement dans **Word (`.docx`)**, **Excel (`.xlsx`)** ou **PowerPoint (`.pptx`)**, puis de les remplir côté serveur avec vos enregistrements métier en direct afin d'exporter des fichiers Office éditables ou des PDF prêts à être transmis aux clients.

## Capacités clés

| Capacité | Ce qu'elle apporte |
| --- | --- |
| **Modèles Office natifs** | Les équipes métier éditent la mise en page, les en-têtes et les styles directement dans Word, Excel ou PowerPoint au lieu de coder du HTML d'impression à la main |
| **Lignes répétitives** | Les tableaux s'étendent automatiquement selon le nombre de lignes que contient un enregistrement, avec totaux et sections conditionnelles |
| **Images, cachets et QR codes** | Insérez dynamiquement des photos produit, cachets d'entreprise, signatures et QR codes depuis les données de l'enregistrement |
| **Fichiers natifs ou PDF** | Exportez au format Office éditable pour des retouches ultérieures, ou en PDF pour l'envoi officiel et l'archivage |
| **Export unitaire ou par lots** | Téléchargez un document depuis une page de détail ou sélectionnez plusieurs enregistrements dans une liste pour générer un lot |
| **Soumis aux permissions et auto-hébergé** | Chaque impression revérifie les permissions d'enregistrement et de champ de l'utilisateur courant ; tout le rendu s'effectue sur vos propres serveurs sans envoyer de données sensibles à un service tiers |

## Parcours dans l'application et document généré

L'impression de modèles ne passe pas par un écran d'administration vide séparé : votre agent de code suit les Skills du projet pour intégrer directement dans vos pages métier les sélecteurs de modèles, les contrôles d'autorisation, l'assemblage des données et l'historique d'impression.

Par exemple, sur une page de détail Commande, un clic sur **Print** permet à l'utilisateur de choisir **Order confirmation (PDF)**, **Purchase agreement (Word)**, **Delivery note (PDF)**, **Customer statement (Excel)** ou **Delivery plan (PPT)**, avec les générations précédentes conservées dans **Print history** :

![Menu d'impression de modèles sur une page de détail Commande affichant les modèles PDF, Word, Excel et PPT ainsi que Print history](https://static-docs.nocobase.com/v3/manual/foundation/template-print-order.webp)

Après sélection d'un modèle, le serveur remplit les champs de la commande, déroule chaque ligne d'article, calcule le total et renseigne le bloc signature/cachet — prêt pour l'aperçu, le téléchargement en Word modifiable ou l'export en PDF :

![Confirmation de commande générée depuis un modèle Word avec les lignes d'articles développées, le total de la commande et les actions Download Word / Export PDF](https://static-docs.nocobase.com/v3/manual/foundation/template-print-pdf.webp)

Gardez deux prérequis de déploiement à l'esprit :

- **Environnement de conversion PDF** : l'export vers les formats Office natifs (comme `.docx`) ne requiert aucun paquet système supplémentaire. L'export en **PDF** nécessite en revanche les dépendances de conversion locales dans votre environnement de déploiement (telles que LibreOffice et les polices requises) ; testez toujours les polices et les sauts de page sur le serveur cible.
- **Contrôle des permissions côté serveur** : les points de terminaison de téléchargement revérifient l'accès aux enregistrements et aux champs pour l'utilisateur connecté afin qu'aucune donnée restreinte ne puisse être imprimée en contournant l'interface.

## Demander à votre agent de code d'ajouter l'impression de modèles

Placez votre modèle Office dans le dépôt du projet et décrivez le besoin en langage naturel :

```prompt
Ajoute un bouton « Télécharger la confirmation de commande » sur la page de détail Commande en utilisant le modèle Word templates/order-confirmation.docx. Remplis les informations de la commande, les coordonnées client, les lignes d'articles et les totaux tout en respectant les permissions de commande et de champs de l'utilisateur connecté.
Prends en charge les téléchargements DOCX et PDF, ainsi que l'export par lots pour les commandes sélectionnées dans la vue liste.
```

Vérifiez le résultat en ouvrant directement les fichiers générés — contrôlez les lignes répétitives, les totaux, les images, les polices et les sauts de page — et assurez-vous qu'un utilisateur sans accès à la commande d'un autre commercial reçoit bien une erreur d'accès interdit.

## Documentation associée

- Stocker les fichiers générés ou pièces jointes : [Stockage de fichiers](file-storage.md)
- Appliquer les droits par enregistrement et par champ : [Rôles et permissions](roles-and-permissions.md)
- Utiliser des modèles Word personnalisés pour imprimer des fiches de validation : [Centre de validation](approvals/center.md)
