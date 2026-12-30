---
title: Connecter d’autres sources de données
description: Connectez le contenu de votre site, vos dépôts GitHub, paquets, forums et réseaux sociaux, et lisez Bilibili et Xiaohongshu avec votre propre collecteur.
---

En dehors de Google et de DataForSEO, les autres sources de données se connectent aussi dans **Paramètres › Sources de données**. Le panneau de chacune vérifie d’abord votre saisie et montre un échantillon de ce qui a été lu ; vous pouvez ainsi vous assurer que tout est correct avant de connecter.

<span id="website-content"></span>
## Contenu du site

Saisissez l’adresse de votre site : NocoReach lit son sitemap, répertorie toutes les pages et reconnaît le blog et la documentation. Vous pouvez saisir jusqu’à 5 adresses, comme votre site principal et votre site de documentation. Les pages sont relues une fois par semaine et servent à la rubrique [Pages](pages-and-audit.md), à l’audit du site et à déterminer si un sujet est déjà traité.

<span id="github-and-packages"></span>
## GitHub et paquets

**Dépôt GitHub** : saisissez l’adresse d’un dépôt public pour lire ses étoiles, forks, issues et versions. Pour voir ses visites, ses clones et ses Discussions, indiquez aussi un jeton fine-grained en lecture seule limité à ce dépôt ; le panneau explique comment en créer un. GitHub ne garde les données de trafic que 14 jours : connectez-le donc tôt.

**Paquets** : saisissez les noms ou adresses de paquets sur npm, PyPI ou Docker Hub, jusqu’à 10 par projet. PyPI fournit les 180 derniers jours ; Docker Hub n’a qu’un total cumulé, et les hausses quotidiennes sont donc comptées à partir de la connexion.

<span id="community-platforms"></span>
## Plateformes communautaires

| Plateforme | Comment la connecter | Remarques |
| --- | --- | --- |
| Forum | Saisissez l’adresse d’un forum Discourse | Ne lit que les catégories publiques et n’enregistre aucun nom d’utilisateur |
| Hacker News | Saisissez jusqu’à 5 noms de produit ou domaines | Aucun compte requis ; complète près d’un an d’historique après la connexion |
| Reddit | Saisissez jusqu’à 5 noms de produit | Recherche hebdomadaire via DataForSEO |
| YouTube | Saisissez jusqu’à 5 termes de recherche | Lu via DataForSEO |
| Google Trends | Saisissez le nom de votre produit ; les concurrents viennent de la page **Concurrents** | Recherche hebdomadaire via DataForSEO |
| X | Saisissez le Bearer Token de la console développeur de X | Facturé par publication ; limite mensuelle possible |
| Discord | Créez un bot, activez Message Content Intent et invitez-le sur le serveur | Ne demande que les autorisations View Channels et Read Message History |
| Slack | Créez une application interne et saisissez son Bot User OAuth Token, qui commence par `xoxb-` | Scopes : `channels:read`, `channels:history` et `channels:join` |

Pour Discord et Slack, choisissez jusqu’à 10 canaux chacun. Ils sont lus une fois par jour, et la première lecture couvre les 14 derniers jours. Les messages sont conservés 30 jours, sans leurs auteurs.

Lorsque le nom de votre produit est un mot courant, les résultats comprennent du contenu sans rapport. Utilisez votre domaine ou ajoutez un mot qui précise la recherche.

<span id="your-own-collector"></span>
## Votre propre collecteur

Bilibili et Xiaohongshu n’ont pas d’API ouverte en lecture ; vous devez donc faire fonctionner un collecteur sur un ordinateur ou un serveur que vous gérez. Il ne lit que du contenu public et ne publie ni ne commente jamais.

1. Placez le répertoire `collectors/` du dépôt NocoReach sur cet ordinateur et démarrez-le comme indiqué pour [Bilibili](https://github.com/nocobase/NocoReach/blob/main/docs/BILIBILI-COLLECTOR.md) ou [Xiaohongshu](https://github.com/nocobase/NocoReach/blob/main/docs/XIAOHONGSHU-COLLECTOR.md).
2. Assurez-vous que le serveur NocoReach peut joindre le collecteur. Utilisez HTTPS pour un accès à distance.
3. Ouvrez la plateforme dans **Sources de données**, saisissez l’adresse et le jeton d’accès du collecteur, puis les termes de recherche.

Bilibili est lu automatiquement chaque jour. Xiaohongshu demande un navigateur connecté et n’est lu que lorsque vous cliquez sur **Lire maintenant**. Avant de l’utiliser, assurez-vous que cela respecte les règles de la plateforme et les exigences applicables là où vous êtes.
