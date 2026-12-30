---
title: "Dialoguer avec Asset Steward"
description: "Interrogez Asset Steward sur votre registre des actifs et demandez-lui de transformer les modifications nécessaires en un plan qui s’exécute une fois que vous l’avez confirmé."
---

**Asset Steward** est l’agent avec lequel vous dialoguez dans NocoITAM. Il consulte le registre des actifs pour répondre à vos questions et, lorsqu’une modification s’impose, il propose un plan qui s’exécute dès que vous le confirmez. Il lit le registre avec exactement vos permissions.

Moyens d’ouvrir Asset Steward :

- **En-tête** : le bouton de conversation en haut à droite, ou ⌘J, ouvre le panneau de conversation sur la droite. Sur mobile, c’est le seul point d’accès.
- **Champ de saisie** : la plupart des pages affichent un champ de saisie en bas (« Ask anything… ») ; cliquez dessus pour voir les questions suggérées pour la page active. Si vous posez une question depuis la fiche d’un élément, Asset Steward sait qu’elle concerne cette fiche. Ce champ n’apparaît pas sur le Workbench, les pages de conversation ni dans **System settings**. Les administrateurs peuvent désactiver **Ask box at the bottom of pages** pour tout le monde sur la page d’Asset Steward ; voir [Modèles, skills et instructions](agents.md#models-skills-and-instructions).
- **Recherche globale** : appuyez sur ⌘K (Ctrl+K sous Windows) et basculez sur **Ask AI** ; la réponse d’Asset Steward s’affiche directement dans la fenêtre de recherche. La question est enregistrée comme une conversation ordinaire ; **Keep asking** permet de la poursuivre dans le panneau.

![Le panneau de conversation, ouvert sur la page Agents](https://static-docs.nocobase.com/v3/apps/itam/chat-panel.webp)

![La réponse d’Asset Steward dans la recherche globale](https://static-docs.nocobase.com/v3/apps/itam/global-search-ai.webp)

Depuis le panneau, vous pouvez ouvrir la page des conversations pour consulter et archiver vos échanges. Une nouvelle conversation vous accueille en tant qu’Asset Steward. Elle démarre sur le **Default model** configuré sur la page d’Asset Steward, et vous pouvez basculer vers un autre modèle disponible en cours de conversation. Voir [Modèles, skills et instructions](agents.md#models-skills-and-instructions).

Lorsqu’aucun modèle n’est disponible, le bouton de conversation apparaît comme indisponible, avec une indication vous invitant à vérifier **System settings › AI › Model services**. Lorsqu’un administrateur désactive Asset Steward sur la [page Agents](agents.md#the-agents-page), le champ de saisie, le bouton de conversation et les raccourcis IA sur les pages sont masqués, et aucune nouvelle conversation ne peut être démarrée. Sur le site de démonstration en ligne, il n’est pas possible de démarrer de nouvelles conversations, mais vous pouvez consulter les conversations d’exemple fournies.

## Interroger votre parc

Asset Steward peut consulter les appareils, le stock, les licences, les bons de commande, les réparations, les audits, les mises au rebut, les collaborateurs et les données de référence. Il peut également compter et totaliser des chiffres, vérifier le stock disponible, examiner la dotation d’arrivée d’un nouveau collaborateur et analyser les écarts MDM. Par exemple :

- « Faut-il réparer ou remplacer cet appareil ? »
- « Quels abonnements arrivent bientôt à renouvellement ? »
- « Certaines licences sont-elles surattribuées ? »
- « Qu’est-ce que les collaborateurs sortants récents n’ont pas encore restitué ? »
- « Qui en R&D n’a toujours pas d’écran ? »

Il ne voit que les fiches et les champs que vous êtes autorisé à consulter : si vous n’avez pas accès aux coûts, lui non plus. La conversation indique sur une ligne les opérations effectuées, par exemple « Searched the register » ou « Counted the figures ».

Vous pouvez utiliser **Attach files** pour poser des questions sur des fichiers. Lorsque le modèle utilisé dispose de la recherche web, Asset Steward peut aussi effectuer des recherches en ligne et citer les pages consultées ; voir [Modèles, skills et instructions](agents.md#models-skills-and-instructions).

Asset Steward répond dans la langue dans laquelle vous lui posez la question et respecte les règles de votre entreprise décrites dans les [consignes métier](agents.md#business-guidance).

## Lui faire effectuer des modifications

Asset Steward ne modifie jamais le registre des actifs de sa propre initiative. Lorsqu’un changement est nécessaire, il propose un **plan** dans la conversation. Chaque étape correspond à une opération unique, par exemple « Assign DE-000012 to Li Na » :

1. Vérifiez ce que chaque étape va exécuter ; cliquez sur **Show details** pour consulter ses paramètres.
2. Décochez les étapes que vous ne souhaitez pas exécuter.
3. Cliquez sur **Carry out** pour exécuter les étapes cochées, ou sur **Decline** pour abandonner l’ensemble du plan.

Opérations qu’un plan peut contenir :

| Objet | Opérations |
| --- | --- |
| Appareils | Attribuer, prêter, restituer, transférer, réserver, corriger le statut |
| MDM | Associer un appareil de plateforme, dissocier, exclure du registre, ignorer un écart, marquer un appareil comme ne nécessitant pas de plateforme |
| Licences | Attribuer des licences, récupérer des licences, modifier le nombre de licences, modifier le renouvellement automatique |
| Stock | Entrée en stock, remettre / installer, reprendre / retirer |
| Documents | Rédiger un brouillon de bon de commande, rédiger un brouillon de mise au rebut, réceptionner des marchandises |
| Fiches | Créer une fiche, mettre à jour un modèle ou un produit logiciel |

Un plan est vérifié au regard de vos permissions à la fois lorsqu’il est proposé et lorsqu’il est exécuté. Les étapes s’exécutent l’une après l’autre en votre nom ; si une étape est refusée, le plan s’arrête là, les étapes déjà exécutées restent appliquées et la carte indique jusqu’où l’exécution est allée. Un plan expire au bout d’un jour. Les modifications effectuées via un plan portent la mention **Proposed by Asset Steward** dans l’historique de la fiche.

La soumission pour validation, la validation, la passation de commande, l’annulation, l’exécution d’une mise au rebut et la suppression n’apparaissent jamais dans un plan ; ces actions s’effectuent uniquement depuis les pages.

<span id="ai-on-the-pages"></span>
## L’IA sur les pages

Certaines tâches s’appuient sur des documents ou requièrent un jugement ; l’IA les réalise alors directement sur la page : elle préremplit le formulaire, et vous vérifiez avant d’enregistrer. Ces points d’entrée apparaissent sous forme de boutons texte accompagnés de ✨ ou d’un onglet distinct, uniquement lorsqu’un modèle est disponible et que vous disposez de la permission correspondante. Les points d’entrée **AI organise**, **Parse a document**, **Receive from delivery note**, **Refine**, diagnostic et **Record quote** dépendent de [Form capture](form-capture.md), que les administrateurs peuvent désactiver par groupe de formulaires.

| Emplacement | Point d’entrée | Ce que fait l’IA |
| --- | --- | --- |
| Nouveau bon de commande | **AI organise** | Transforme une demande collée, un e-mail ou un devis importé en bon de commande, en associant les lignes aux modèles et produits logiciels existants. Voir [AI organise](form-capture.md#ai-organise). |
| Lignes d’un bon de commande en brouillon | **Parse a document** | Lit les devis, factures et documents similaires et les ajoute aux lignes de commande. |
| Bon de commande passé | **Receive from delivery note** | Lit le bon de livraison et renseigne les quantités, numéros de série et garanties pour la réception. Voir [Réception depuis les bons de livraison](form-capture.md#receiving-from-delivery-notes). |
| Nouveau modèle, produit logiciel, fabricant ou catégorie | **AI organise** | Complète le reste à partir du nom, en recherchant sur le web si le modèle le permet. |
| Page d’un modèle, produit logiciel, fabricant ou catégorie | **Refine** | Vérifie la fiche, la complète et la corrige. |
| Validation d’un bon de commande ou d’une mise au rebut | **Review** | Analyse la demande pour le valideur. Voir [Approval assistant](approval-review.md). |
| Nouvelle réparation | **Repair diagnosis** | Évalue le type de panne et la méthode de réparation, et suggère de réparer ou de remplacer. Voir [Réparations](repairs.md). |
| Réparation | **Record quote** | Lit le devis du prestataire, le compare à la valeur de l’appareil et suggère de réparer ou de remplacer. |
| Clôture d’une réparation | **AI organise** | Lit le rapport de réparation ou la facture et renseigne le résultat, le coût et l’intervention réalisée. |
| Nouvelle mise au rebut | **Disposal diagnosis** | Renseigne le motif, la méthode et l’effacement des données, et signale les appareils qui ne devraient pas être mis au rebut. Voir [Mises au rebut](disposals.md). |
| Exécution d’une mise au rebut | **AI organise** | Lit le certificat de recyclage ou de destruction des données et renseigne le destinataire, la date, le montant et la méthode d’effacement. |
| Carte **Onboarding** sur la fiche d’un collaborateur | **Choose** | Choisit dans le stock les appareils, accessoires et licences pour le nouveau collaborateur et explique chaque choix. Voir [Suggestions d’intégration](onboarding-suggestions.md). |
| Revue MDM | **MDM difference follow-up** | Transforme les écarts en un plan d’action pour les traiter. Voir [Suivi des écarts MDM](mdm-follow-up.md). |
| Rapports | **Interpret this report** | Interprète le rapport affiché dans une conversation. Voir [Workbench et rapports](workbench-and-reports.md#reports). |
| Éléments d’audit | **Explain the differences** | Regroupe les écarts par cause probable dans une conversation et suggère comment les traiter. Voir [Audits](audits.md). |

Les valeurs dont l’IA n’est pas certaine portent la mention **Check**. Rien n’est enregistré tant que vous ne cliquez pas sur enregistrer ; une fois enregistrées, ces modifications portent la mention **AI suggested** dans l’historique de la fiche. Le choix de l’équipement pour les nouveaux collaborateurs peut être désactivé via **Onboarding suggestions** sur la [page Agents](agents.md#the-agents-page).
