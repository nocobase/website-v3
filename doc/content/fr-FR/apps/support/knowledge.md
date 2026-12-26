---
title: "Base de connaissances"
description: "La base de connaissances de NocoSupport : le Help center destiné aux clients, la documentation produit externe synchronisée et les articles internes réservés à votre équipe, ainsi que la manière dont l’Agent les utilise et les cite."
---

La base de connaissances est partagée par votre équipe et l’Agent : les membres du support y cherchent des réponses, l’Agent la cite dans ses brouillons de réponse et ses réponses automatiques, et les clients trouvent des réponses par eux-mêmes dans le Help center. Ouvrez **Knowledge** dans la barre latérale. La page comporte trois onglets en haut : **Help center**, **External documents** et **Internal**.

![L’onglet Help center de la base de connaissances, affichant les articles récemment mis à jour et ceux qui n’ont pas été vérifiés récemment](https://static-docs.nocobase.com/v3/apps/support/knowledge.webp)

| Onglet | Contenu | Qui peut le voir | Utilisation par l’Agent |
| --- | --- | --- | --- |
| **Help center** | Articles destinés aux clients | Lorsque le Help center est ouvert, tout le monde, sans connexion | Cité dans les [brouillons de réponse](summary-and-drafts.md#draft-a-reply) et les [réponses automatiques](auto-reply.md), avec un lien vers l’article |
| **External documents** | Pages importées depuis votre site de documentation produit | Uniquement l’Agent ; elles n’apparaissent pas dans le Help center | Citées dans les brouillons de réponse et les réponses automatiques, avec un lien vers les pages d’origine |
| **Internal** | Articles réservés à votre équipe, tels que les procédures internes et les guides de dépannage | Uniquement votre équipe | Les brouillons de réponse peuvent s’y référer sans jamais recopier leur texte pour le client ; les réponses automatiques ne les lisent pas |

Les articles du Help center et les articles internes sont rédigés en Markdown et organisés en dossiers ; chaque enregistrement crée une nouvelle version. Par défaut, les membres du support peuvent consulter les articles et suggérer des modifications, tandis que les superviseurs peuvent éditer et administrer la base de connaissances.

<span id="help-center"></span>
## Help center

Le Help center est un site public accessible à l’adresse `<application address>/help`, sans connexion. Les clients peuvent y rechercher des articles, parcourir les dossiers à gauche et passer d’un article au suivant.

Le contenu du Help center provient des articles de l’espace **Help center**. Dans les actions situées à côté du titre de l’onglet **Help center** de la base de connaissances, vous pouvez désactiver **Open the help center** (activé par défaut). Lorsqu’il est désactivé, le Help center n’est plus public et les réponses automatiques cessent de le lire.

Lorsqu’une réponse ou une réponse automatique cite un article d’aide, elle se termine par « Reference: » suivi du lien vers l’article. Ce lien s’appuie sur l’[adresse publique](deploy-from-source.md#configure-before-going-live) `app.publicOrigin`, qu’il convient donc de configurer pour un usage en production.

![Le Help center public, avec les dossiers d’articles à gauche et la barre de recherche au centre](https://static-docs.nocobase.com/v3/apps/support/help-center.webp)

<span id="external-documents"></span>
## Documents externes

Si vous disposez déjà d’un site de documentation produit, vous n’avez pas besoin de le recopier dans la base de connaissances. Ajoutez-le comme source dans **External documents** afin que le système le lise régulièrement.

1. Cliquez sur **Add source** et choisissez le type : **Sitemap** (l’adresse d’un sitemap, ou d’un site dont le fichier `robots.txt` indique le sitemap) ou **Single page**.
2. Définissez un **Path prefix** (pour ne lire que les pages situées dans certains dossiers) et des **Exclude paths** si nécessaire.
3. Choisissez la fréquence de synchronisation : **Daily**, **Weekly** ou **Manual only**.

Chaque source lit au maximum 500 pages et respecte le fichier `robots.txt` du site. Pendant une synchronisation, sa progression s’affiche et vous pouvez cliquer sur **Stop sync** ; vous pouvez aussi lancer **Sync now** à tout moment. Cliquez sur le nombre de pages pour consulter chaque page lue ainsi que son texte.

Le contenu importé est stocké séparément : il ne devient ni un article du Help center ni un article interne, et seul l’Agent l’utilise. Lorsque l’Agent le cite, le lien renvoie vers la page d’origine. Si une synchronisation échoue, le système avertit la dernière personne ayant enregistré la source (**Document sync failed**). Lorsque vous supprimez une source, l’Agent cesse immédiatement d’en utiliser le contenu.

L’ajout, la modification et la synchronisation de sources nécessitent la permission d’éditer la base de connaissances, attribuée par défaut aux superviseurs.

## Articles internes

Les articles de l’onglet **Internal** sont réservés à votre équipe. Utilisez-les pour tout ce que vous ne pouvez pas communiquer directement aux clients : procédures internes, étapes de dépannage, solutions de contournement de problèmes connus, modalités de collaboration avec l’ingénierie, etc. Ils fonctionnent comme ceux du Help center : organisés en dossiers, rédigés en Markdown, avec création d’une nouvelle version à chaque enregistrement.

Les articles internes n’apparaissent jamais dans le Help center. Lorsque l’Agent [rédige un brouillon de réponse](summary-and-drafts.md#rules-for-writing-to-customers), il peut s’y référer mais n’en recopie jamais le texte à l’intention du client. Les réponses automatiques et la recherche côté client ne lisent pas les articles internes.

Lorsqu’un article interne est prêt à être publié, retravaillez son contenu pour l’intégrer au Help center. Les conseils associés à un [Knowledge gap](knowledge-gaps.md) peuvent également vous suggérer cette démarche, ou proposer d’ajouter un nouvel article interne.

## Faire grandir la base de connaissances

- **[Knowledge gaps](knowledge-gaps.md)** : les questions auxquelles l’Agent n’a pas pu répondre lors de la rédaction d’un brouillon sont enregistrées comme Knowledge gaps, et l’Agent peut suggérer quel article enrichir et quoi écrire.
- **[Insights](insights.md)** : les synthèses hebdomadaires récapitulent les thèmes sur lesquels les clients ont le plus posé de questions au cours de la semaine.
