---
title: Notifications
metaDescription: Découvrez les 5 canaux de notification pris en charge par NocoBase (in-app, e-mail, bots Feishu/DingTalk, SMS, web push), ainsi que les modèles, journaux d'envoi, préférences personnelles et la boîte de réception.
---

**Notifications** envoie des alertes unidirectionnelles aux membres via la boîte de réception intégrée, par e-mail, par bot de messagerie, par SMS ou par notification push navigateur dès qu'un événement système ou métier survient, le tout accompagné de préférences personnelles et d'une boîte de réception dédiée. Ce module est distinct des boîtes mail des membres et des échanges clients, qui relèvent de [Messagerie (Mail)](mail.md).

- **Administration** : **System settings › Notifications** (`/main/settings/notifications`)
- **Préférences personnelles** : **Personal settings › Notifications** (`/main/me/notifications`)
- **Boîte de réception** : icône **Inbox** dans la barre supérieure et `/main/inbox`

## Canaux de notification pris en charge

| Canal | Configuration clé | Remarques |
| --- | --- | --- |
| **In-app** | Intégré par défaut | Diffusé en temps réel via **WebSocket** vers l'icône **Inbox** et `/main/inbox` (les compteurs de non-lus se mettent à jour instantanément sans polling), avec prise en charge d'actions métier en ligne |
| **E-mail** | Identifiants et expéditeur **SMTP** ou **Resend** | Partagé avec la réinitialisation de mot de passe et les invitations ; configurez `app.publicOrigin` pour les liens profonds |
| **Bot Feishu / DingTalk** | URL de webhook et secret de signature optionnel | Publie des messages texte et liens dans une discussion de groupe |
| **SMS** | Signature Alibaba Cloud ou Tencent Cloud, ID de modèle et clés | Nécessite un modèle préapprouvé chez le fournisseur comportant les variables `title` et `body` |
| **Web push** | Clé privée VAPID et contact sous **Runtime configuration** | Délivre les alertes même lorsque l'onglet est fermé ; la rotation de la clé invalide les abonnements existants |

Dans **System settings › Notifications › Channels**, ajoutez, modifiez, désactivez et testez les canaux en ligne (les messages de test sont consignés dans **Delivery logs**). Les canaux déclarés dans `config.yml` peuvent être surchargés depuis l'interface et restaurés à tout moment ; les champs issus de variables d'environnement sont en lecture seule.

![System settings › Notifications › Channels affichant l'état et les volumes d'envoi de la boîte de réception intégrée et du web push](https://static-docs.nocobase.com/v3/manual/foundation/notifications-channels-v2.webp)

## Modèles, journaux d'envoi et configuration d'exécution

- **Modèles de notification (Notification templates)** : liste les modèles enregistrés par vos modules métier, leurs politiques de canal (obligatoire, activé par défaut, désactivé par défaut ou choisi par l'expéditeur) et le volume sur 7 jours. Les modèles personnalisables permettent aux administrateurs d'éditer les titres et contenus par langue avec insertion de variables et aperçu en direct.

![System settings › Notifications › Notification templates regroupés par catégorie avec leurs politiques de canal](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

- **Journaux d'envoi (Delivery logs)** : filtrez chaque tentative d'envoi par statut (échoué, en réessai, inconnu, en attente, accepté), par canal et par plage horaire. Les envois en échec peuvent être relancés avec un motif ; pour un statut **unknown**, vérifiez d'abord le canal destinataire avant de renvoyer.
- **Configuration d'exécution (Runtime configuration)** : ajustez le nombre de réessais (`1` par défaut), l'intervalle de réessai (`5` s par défaut), les limites de débit par utilisateur et les clés VAPID Web Push, et inspectez le moteur de file d'attente actif.

## Préférences personnelles et boîte de réception

- **Paramètres personnels (`/main/me/notifications`)** : chaque membre active ou désactive les canaux optionnels par catégorie de notification (les canaux obligatoires restent verrouillés) et abonne ses navigateurs aux notifications push via HTTPS (sur iOS/iPadOS, ajoutez d'abord l'application à l'écran d'accueil dans Safari).
- **Boîte de réception (`/main/inbox`)** : filtrez par **Pending**, **Unread** ou **All**, marquez comme lu, ouvrez directement les enregistrements liés ou déclenchez les actions en ligne enregistrées par les plugins (par exemple approuver ou rejeter une demande).

![Espace Inbox avec filtres Pending et Unread à gauche et détail du message à droite](https://static-docs.nocobase.com/v3/manual/foundation/notifications-inbox-v2.webp)

## Permissions d'administration

Dans [Rôles et permissions](roles-and-permissions.md), l'administration des notifications sépare l'accès à la page des droits **View**, **Manage** (tester, relancer, modifier le texte des modèles — sensible) et **Configure** (modifier les canaux et la configuration d'exécution — sensible).

## Demander à votre agent de code de câbler des notifications

```prompt
Ajoute deux notifications pour les validations d'achat :
1. À la soumission, notifie les valideurs (in-app obligatoire, e-mail activé par défaut, web push désactivé par défaut) avec un lien vers la page de validation et des actions en ligne Approuver/Rejeter dans la boîte de réception.
2. En cas d'approbation ou de rejet, notifie le demandeur en in-app et par e-mail par défaut.
Empêche les alertes en double lors d'événements répétés et permets aux administrateurs de personnaliser les textes des modèles par langue dans System settings.
```

## Documentation associée

- Boîtes mail personnelles et d'équipe : [Messagerie (Mail)](mail.md)
- Attribuer les permissions de notification : [Rôles et permissions](roles-and-permissions.md)
- Références développeur : [Développer › Notifications](../../core/using-plugins/notifications/notification.md) · [Fournisseurs](../../core/using-plugins/notifications/providers.md) · [In-app](../../core/using-plugins/notifications/in-app.md) · [Web push](../../core/using-plugins/notifications/web-push.md)
