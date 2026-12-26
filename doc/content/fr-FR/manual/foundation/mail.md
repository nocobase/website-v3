---
title: Messagerie (Mail)
metaDescription: Connectez Gmail, Microsoft 365 ou toute boîte IMAP/SMTP dans NocoBase avec envois programmés, envois séparés, marqueurs de suivi, notes privées et étiquettes, signatures et modèles d'enregistrements, boîtes d'équipe et brouillons rédigés par des agents.
---

**Messagerie (Mail)** permet aux membres de connecter **Gmail / Google Workspace**, **Microsoft 365** ou toute boîte professionnelle **IMAP / SMTP** directement dans l'application, de gérer plusieurs comptes dans un seul espace de travail et d'afficher les échanges clients juste à côté des commandes et des comptes. Les responsables autorisés peuvent également consulter l'historique client de toute l'équipe en lecture seule dans **Team mailboxes**. Les alertes système unidirectionnelles (invitations, réinitialisations de mot de passe, alertes métier) sont quant à elles gérées séparément par [Notifications](notifications.md).

- **Espace personnel** : **Mailboxes** (`/main/mailboxes`)
- **Boîtes d'équipe** : **Team mailboxes** (`/main/mailboxes/team`)
- **Paramètres de compte** : **Mail settings** (`/main/mailboxes/accounts`)
- **Administration** : **System settings › Mailboxes** (`/main/settings/mail`)

## Capacités clés

| Capacité | Fonctionnement |
| --- | --- |
| **Fournisseurs et comptes multiples** | Connectez **Gmail / Google Workspace**, **Microsoft 365** ou tout serveur **IMAP / SMTP** ; associez plusieurs boîtes par utilisateur et changez de compte expéditeur ou d'alias depuis une boîte de réception unifiée |
| **Synchronisation résiliente et push temps réel** | Les points de contrôle de synchronisation sont enregistrés par page afin que toute reprise redémarre proprement sans doublons ni trous ; Gmail et Microsoft 365 prennent en charge les webhooks push pour une réception instantanée |
| **Envois programmés, séparés et idempotents** | Planifiez des envois côté serveur (annulables avant expédition), utilisez **Send separately** jusqu'à `100` destinataires sans qu'ils se voient entre eux, et protégez chaque envoi par une clé d'idempotence afin qu'un réessai ne génère jamais de doublon |
| **Signatures et modèles d'enregistrements** | Enregistrez des signatures et des modèles réutilisables avec variables de champs (comme `{{record.customer.name}}`), prêts à être lancés depuis une fiche client ou une commande |
| **Suivis, notes privées et étiquettes** | Marquez des relances comme **to-dos**, joignez des **notes privées** et classez vos messages avec des étiquettes de couleur stockées strictement en local — jamais renvoyées aux serveurs mail ni visibles dans **Team mailboxes** |
| **Enregistrements liés et filtre `@domain`** | Filtrez par adresse exacte ou `@domain` pour afficher tous les échanges clients directement dans les pages de détail client et commande |
| **Boîtes d'équipe et rédaction par agents** | Permettez aux responsables de consulter en lecture seule les échanges clients de l'équipe (y compris après un départ) et aux [agents métier](business-agents.md) de préparer des brouillons de réponse à partir du contexte commande et stock, à relire et envoyer par le propriétaire |

## Espace personnel

Une fois qu'un administrateur a configuré un fournisseur de messagerie et qu'un membre a connecté son compte dans **Mail settings**, il gère sa messagerie quotidienne depuis un espace unifié :

![Espace Messagerie : 1 rédaction et sélecteur de compte, 2 accès aux boîtes d'équipe et paramètres, 3 recherche et filtre @domain, 4 détail de la conversation et réponse rapide](https://static-docs.nocobase.com/v3/manual/foundation/mail-workspace-v2.webp)

1. **Rédaction et sélecteur de compte** : regroupe les boîtes de réception et dossiers de tous les comptes connectés ; permet de changer de compte ou d'alias, d'enregistrer automatiquement les brouillons locaux, d'appliquer signatures et modèles, et de déclencher **Scheduled send** ou **Send separately**.
2. **Accès boîtes d'équipe et paramètres** : naviguez vers **Team mailboxes**, **Mail settings** (comptes, signatures, modèles, étiquettes, activité) et **Mail management** selon vos permissions, sans perdre un brouillon en cours de rédaction.
3. **Recherche et filtre `@domain`** : filtrez par adresse e-mail exacte ou `@domain` (par exemple `@acme-corp.example`) pour lister toutes les conversations synchronisées avec un client sans faux positifs issus de mentions dans le corps du message.
4. **Vue conversation et tri privé** : lisez les fils de discussion complets, répondez ou transférez, et marquez les suivis comme **to-dos**, ajoutez des **notes privées** ou appliquez des étiquettes de couleur. (La synchronisation IMAP en arrière-plan récupère les corps jusqu'à `2 MiB` et charge les messages plus volumineux à la demande jusqu'à `16 MiB` ; IMAP ne prend pas en charge la synchronisation distante des brouillons ni les déplacements inter-dossiers.)

## Boîtes d'équipe et frontières de confidentialité

**Team mailboxes** (`/main/mailboxes/team`) agrège les messages synchronisés entre membres — y compris les comptes désactivés (non supprimés) pour faciliter les passations :

- **Lecture seule par défaut** : ouvrir un fil ne le marque jamais comme lu chez le propriétaire et ne propose aucune action de réponse ou de transfert ; filtrez par membre, compte, adresse ou `@domain` et téléchargez les pièces jointes.
- **Les éléments privés restent privés** : notes personnelles, to-dos, étiquettes locales et dossiers non synchronisés n'apparaissent jamais dans **Team mailboxes**.
- **Tri par lots soumis à permission** : l'accès en lecture seule (`mail.team` View) peut également être accordé à des agents métier pour synthétiser l'historique client. Les actions par lots (marquer comme lu, favori, archiver) n'apparaissent que lorsque `mail.team` **Process** est accordé.

## Connexion de comptes et paramètres personnels

Dans **Mail settings** (`/main/mailboxes/accounts`), chaque membre gère ses comptes, signatures, modèles, étiquettes et son journal d'envoi/synchronisation :

- **Connecter un compte** : choisissez un fournisseur activé, définissez la date de début de synchronisation initiale requise, finalisez OAuth ou saisissez vos identifiants IMAP / SMTP, puis sélectionnez **All folders** ou **Selected folders**.
- **Désactiver ou supprimer** : **Disable** met en pause la synchronisation et masque la boîte de l'espace personnel tout en conservant l'historique synchronisé dans **Team mailboxes**. **Remove** supprime les copies locales et les identifiants de l'application sans toucher aux messages sur le serveur mail.
- **Diagnostic d'activité** : consultez les envois unitaires, programmés et en lots séparés sous **Activity**, relancez les envois en échec ou annulez les messages en attente. Pour un statut **unknown**, vérifiez le dossier Envoyés de la boîte source avant de réessayer.

## Fournisseurs et paramètres d'administration

Les administrateurs configurent les fournisseurs, les paramètres globaux de synchronisation et les journaux de comptes/synchronisation/envois dans **System settings › Mailboxes** (`/main/settings/mail`). **Les écrans d'administration affichent uniquement l'état de connexion et les métadonnées — jamais les objets, contenus d'e-mails ni secrets en clair.**

![System settings › Mailboxes affichant les fournisseurs configurés, leur statut et le nombre de comptes connectés](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

- **Fournisseurs de messagerie** : ajoutez **Gmail / Google Workspace** (OAuth + push Pub/Sub optionnel), **Microsoft 365** (OAuth Entra + tenant) ou **IMAP / SMTP** (vérification TLS et gestion de la copie dans Envoyés). Les identifiants sont chiffrés via `secrets.keys` ou déclarés dans `config.yml`.
- **Configuration d'exécution** : ajustez l'intervalle de synchronisation automatique (`5` min par défaut), la taille de lot (`100` par défaut), la rétention des journaux (`90` jours par défaut) et le **Real-time mail push** (nécessite un webhook HTTPS public et un secret pour Gmail / Microsoft 365). Les [déploiements en cluster](../operations/cluster/overview.md) multi-instances doivent utiliser une file Redis partagée (`MAIL_JOBS`).
- **Isolation des permissions** : [Rôles et permissions](roles-and-permissions.md) distingue `mail.workspace` (utilisation / envoi), `mail.team` (consultation / traitement), `mail.admin` (consultation / gestion des tâches) et `mail.settings` (modification des fournisseurs et paramètres d'exécution — sensible). L'administration opérationnelle reste isolée de la lecture du contenu des e-mails des membres.

## Demander à votre agent de code d'intégrer la messagerie aux pages métier

```prompt
Ajoute une section « E-mails client » sur les pages de détail Client et Commande affichant les fils synchronisés du membre connecté qui correspondent au domaine de l'entreprise cliente, avec un bouton pour rédiger un message à partir d'un modèle prérempli avec les champs de la commande et du client. Garde les boîtes des autres collègues strictement privées.
```

## Documentation associée

- Invitations système, réinitialisations de mot de passe et alertes événementielles : [Notifications](notifications.md)
- Attribuer les permissions de messagerie personnelle, d'équipe et d'administration : [Rôles et permissions](roles-and-permissions.md)
- Files multi-instances et configuration verrouillée : [Configuration](../operations/configuration.md) · [Déploiement en cluster](../operations/cluster/overview.md)
- Références développeur : [Développer › Messagerie (Mail)](../../core/using-plugins/notifications/mail.md)
