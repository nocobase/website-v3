---
title: "Dialoguer avec le Sales Expert"
description: "Interrogez le Sales Expert de NocoCRM sur vos fiches, demandez-lui de rédiger et de planifier des modifications, puis confirmez-les avant toute exécution."
---

Le **Sales Expert** est l’agent avec lequel vous dialoguez dans NocoCRM. Il répond à vos questions sur vos clients et vos ventes, et propose des modifications que vous devez confirmer. Il consulte le CRM avec exactement vos permissions.

![Le panneau du Sales Expert ouvert à côté d’une fiche](https://static-docs.nocobase.com/v3/apps/crm/assistant-panel.webp)

## Ouvrir le Sales Expert

- **En-tête** : le bouton **Open chat** en haut à droite, ou le raccourci ⌘J (Ctrl+J sous Windows), ouvre un panneau latéral à côté de la page en cours. Sur une fiche, celle-ci est automatiquement jointe à la conversation : il vous suffit de demander « Que dois-je faire ensuite ? ».
- **Overview** : la page [Overview](overview-and-reports.md#overview) propose un champ de question accompagné de jusqu’à trois suggestions issues de vos données, ainsi que vos conversations récentes.
- **Recherche** : dans la recherche globale (⌘K), la dernière ligne, **Ask AI**, répond directement dans la fenêtre de recherche. **Continue asking** enregistre cette réponse sous forme de conversation.
- **Cartes de suggestion et rapports** : **Discuss** sur une carte ouvre une conversation en y joignant la fiche et la carte. **Analyze sales and make a report** dans les rapports demande une analyse rédigée.

Dans le panneau, vous pouvez démarrer une nouvelle conversation, parcourir les précédentes ou passer en plein écran. Toutes vos conversations figurent sur la page **My conversations**, accessible depuis **View all** dans **Overview** ; vous pouvez y effectuer des recherches, filtrer et archiver vos échanges.

![La page My conversations, avec une conversation portant sur la négociation d’une remise](https://static-docs.nocobase.com/v3/apps/crm/conversation.webp)

<span id="ask-and-look-things-up"></span>
## Poser des questions et rechercher des informations

Le Sales Expert peut lire vos fiches, les e-mails de votre propre boîte de messagerie, les rapports, les cartes des agents et leurs skills. Par exemple :

- « Que dois-je faire ensuite pour l’opportunité H World ? »
- « Quelles sont mes opportunités prévues pour être conclues ce mois-ci, et lesquelles semblent à l’arrêt ? »
- « Résume les derniers e-mails échangés avec Kevin Liang. »

Ajoutez des pièces jointes à l’aide de l’icône trombone. Le Sales Expert lit le contenu des images, mais uniquement le nom des autres fichiers. Vous pouvez changer de modèle dans la zone de message parmi ceux autorisés par un administrateur ; voir [Choisir les modèles de conversation](#choose-the-conversation-models).

Le Sales Expert répond dans la langue dans laquelle vous lui écrivez. Il s’appuie sur les données présentes dans le CRM. Pour l’autoriser à effectuer aussi des recherches sur le web, activez **Search the web** (l’icône en forme de globe) dans la zone de message ; ce bouton ne fonctionne qu’avec un modèle compatible avec la recherche web, voir [Recherche web](agents.md#web-search).

Pour conserver l’actualité récente d’une entreprise dans le CRM, demandez au Sales Expert de vérifier les signaux de cette entreprise. Aucun plan n’est à confirmer ; vous avez simplement besoin de la permission de modifier l’entreprise. L’agent [Company signals](company-signals.md) effectue la recherche en arrière-plan, puis le résultat revient dans la conversation et est enregistré sur la fiche de l’entreprise.

Lorsqu’une question demande un avis sur un lead, une opportunité, une validation ou une tâche — par exemple « Devons-nous continuer à poursuivre cette opportunité ? » —, le Sales Expert la transmet à l’agent de travail responsable de cette fiche et affiche sa carte dans la conversation.

## Laisser le Sales Expert modifier des fiches

Le Sales Expert ne modifie jamais rien de lui-même. Chaque changement apparaît sous forme de bloc **Suggested changes** sur une carte dans la conversation :

1. Chaque étape affiche l’ancienne valeur barrée avec la nouvelle valeur juste à côté.
2. Vous pouvez décocher une étape ou modifier sa valeur, puis exécuter ou ignorer la carte.

Une carte expire au bout d’une journée. Si la fiche concernée par une étape a été modifiée entre-temps, cette étape n’est pas exécutée. L’envoi d’un e-mail peut constituer l’une des étapes : la carte affiche l’e-mail complet, il n’est envoyé depuis votre boîte de messagerie que lorsque vous exécutez le plan, et le destinataire doit correspondre à une adresse enregistrée dans le CRM.

Le Sales Expert ne supprime jamais de fiches, n’exporte jamais de données, ne statue jamais sur une validation en dehors d’un plan confirmé par le valideur et ne modifie jamais le message d’origine d’un lead.

<span id="choose-the-conversation-models"></span>
## Choisir les modèles de conversation

Un administrateur ouvre le Sales Expert dans **AI › Agents** et configure :

- **Available models** : les modèles que les utilisateurs peuvent employer dans les conversations (au moins un). Sans modèle disponible, personne ne peut démarrer de conversation.
- **Default model** : le modèle utilisé par défaut au démarrage de chaque nouvelle conversation.

## Désactiver le Sales Expert

Un administrateur peut désactiver le Sales Expert à l’aide de l’interrupteur situé sur sa carte dans **AI › Agents**. Le bouton d’en-tête, le champ de question dans **Overview**, **Ask AI** dans la recherche, **Discuss** sur les cartes de suggestion et l’analyse dans les rapports disparaissent alors. Les agents d’arrière-plan ne sont pas affectés.
