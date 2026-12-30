---
title: Membres et rôles
metaDescription: Invitez et gérez les membres de Studio, consultez la matrice des permissions des rôles intégrés, créez des rôles personnalisés et comprenez les limites d'autorisation des agents.
---

Le modèle de contrôle d'accès basé sur les rôles (RBAC) de Studio permet aux équipes de gérer de façon homogène l'intégration des utilisateurs, l'état des comptes et les périmètres opérationnels — en déterminant précisément ce que chaque membre et chaque agent peut consulter ou modifier dans les projets, les tâches, les runtimes, la base de connaissances et les paramètres système. La gestion des membres et des rôles se trouve sous **Settings › Members & permissions**. Pour les réglages par défaut de l'espace de travail (préfixe des clés de tâches, rôle par défaut des nouveaux membres, étiquettes partagées), consultez [Paramètres de l'espace de travail](workspace.md).

![Consulter les comptes membres, leurs rôles et leur statut](https://static-docs.nocobase.com/studio-en-members-20261111-normal-2x.webp)

## Inviter des membres

Les administrateurs et propriétaires peuvent inviter de nouveaux membres depuis **Settings › Members & permissions › Members**. Pour envoyer automatiquement les e-mails d'invitation, configurez d'abord votre origine publique et votre fournisseur de messagerie dans `config.yml` ; voir [Notifications](notifications.md#invitation-email).

1. Ouvrez **Settings › Members & permissions › Members** et cliquez sur **Invite members**.
2. Saisissez une ou plusieurs adresses e-mail séparées par des retours à la ligne, des virgules ou des espaces (jusqu'à 50 adresses par lot).
3. Sélectionnez les projets auxquels ajouter les invités en tant que membres projet, puis cliquez sur **Send invitations**.

![Saisir les adresses e-mail des membres et choisir les projets à rejoindre](https://static-docs.nocobase.com/studio-en-invite-20261111-normal-2x.webp)

Si aucun service de messagerie n'est configuré ou si l'envoi échoue, Studio affiche **Email not sent**. Cliquez sur **Copy invitation link** pour transmettre le lien directement. Les liens d'invitation restent valides 7 jours. Dès qu'un invité ouvre le lien et définit son nom et son mot de passe, il rejoint automatiquement l'espace de travail avec le rôle par défaut défini dans [Paramètres de l'espace de travail](workspace.md).

<span id="personal-settings"></span>

## Accepter une invitation et régler ses paramètres personnels

Lorsqu'un membre reçoit un lien d'invitation, il confirme l'adresse e-mail invitée, saisit son nom et choisit un mot de passe (au moins 8 caractères) pour se connecter. Si cette adresse possède déjà un compte, connectez-vous d'abord au compte existant avant d'ouvrir le lien d'invitation.

Une fois connecté, cliquez sur votre avatar en haut à droite et ouvrez **Account settings** pour configurer sept sections personnelles :

| Section | Éléments configurables |
| --- | --- |
| Profile | Mettre à jour le nom d'affichage et le nom d'utilisateur. Contactez un propriétaire de l'espace de travail pour modifier votre adresse e-mail associée |
| Account & security | Modifier votre mot de passe de connexion. L'enregistrement déconnecte automatiquement toutes les autres sessions actives sur vos appareils |
| Preferences | Changer la langue de l'interface, le thème de couleur et la densité d'affichage ; paramètres synchronisés entre vos sessions |
| Notifications | Activer ou désactiver les alertes sonores, notifications de bureau et notifications push par appareil (le push nécessite HTTPS ; sur iPhone, ajoutez d'abord Studio à l'écran d'accueil depuis Safari — voir [Notifications](notifications.md)) |
| Agent | Définir **Runner preference** (**Auto**, **Prefer shared runtimes** ou **Prefer personal runtimes**) ainsi que **Commit attribution** (suit les paramètres du projet par défaut ; permet optionnellement d'indiquer l'agent comme co-auteur) |
| API keys | Créer des [clés personnelles](api-keys.md) pour appeler les API Studio sous votre propre identité |
| Git | Connecter un compte Git personnel (via OAuth, code d'appareil ou jeton d'accès personnel, selon les réglages dans [Intégrations de plateformes Git](../configure/git.md)) afin que les pushs de branches, PR et fusions soient attribués à votre compte personnel |

![Configurer la langue de l'interface et les préférences d'affichage](https://static-docs.nocobase.com/studio-en-preferences-20261111-normal-2x.webp)

![Paramètres Git personnels et prérequis de connexion](https://static-docs.nocobase.com/studio-en-personal-git-20261111-normal-2x.webp)

L'autorisation d'un compte Git personnel est facultative. Pour les dépôts connectés dans Studio, les agents dans les tâches et **Mes sessions** appliquent l'ordre **autorisation Git personnelle → connexion d'équipe / d'organisation** et ne basculent pas sur la connexion locale du runner (voir [Ordre des identifiants Git](../configure/git.md#git-credential-order)). Une fois intégré, un membre peut commencer à collaborer directement depuis [Mes sessions](../join/runner-agent.md) ou [Soumettre une demande](../use/raise-a-request.md).

## Gestion des comptes

La liste des membres permet de rechercher par nom, identifiant ou adresse e-mail, ainsi que de filtrer entre comptes actifs et désactivés.

| Action sur un compte | Rôles autorisés par défaut |
| --- | --- |
| Consulter la liste des membres et les rôles | Member, Admin, Owner, System Admin |
| Inviter des membres, attribuer des rôles, définir des rôles | Admin, Owner, System Admin |
| Modifier le profil d'autres comptes, désactiver/réactiver des comptes, réinitialiser le mot de passe d'autres membres | Owner, System Admin |
| Attribuer ou retirer le rôle Owner | Owner, System Admin |

- **Désactiver et réactiver** : la désactivation d'un compte bloque immédiatement la connexion, met fin aux sessions actives et invalide les [clés API](api-keys.md) personnelles du membre, tout en préservant l'ensemble des tâches, commentaires et commits historiques. Réactivez le compte à tout moment pour rétablir l'accès.
- **Modifier et réinitialiser les mots de passe** : chaque membre modifie son propre mot de passe dans **Account settings › Account & security**. Les rôles Owner et System Admin peuvent réinitialiser le mot de passe d'un autre membre depuis la liste des membres.
- **Protection des comptes à privilèges élevés** : Studio empêche la suppression du dernier Owner. Seul un System Admin peut modifier un compte System Admin, et seul un Owner ou un System Admin peut modifier un compte Owner.

## Rôles intégrés et matrice des permissions

Studio inclut quatre rôles intégrés couvrant de la collaboration quotidienne jusqu'à l'administration au niveau de l'instance :

| Rôle | Responsabilité |
| --- | --- |
| Member | Soumettre, suivre et réceptionner des tâches dans les projets accessibles, administrer les projets dont il est responsable et connecter/maintenir ses runtimes personnels |
| Admin | Gérer les paramètres de l'espace de travail, les runtimes partagés, les agents, les connexions Git, les clés d'organisation, les journaux de diagnostic, les invitations et les rôles |
| Owner | Toutes les capacités d'Admin, plus l'édition des profils membres, la désactivation/réactivation de comptes, la réinitialisation de mots de passe tiers et l'attribution ou le retrait du rôle Owner |
| System Admin | Compte administrateur initial disposant de tous les privilèges sur l'instance ; son rôle et son statut sont protégés par le système et ne peuvent pas être modifiés depuis la liste standard des rôles |

Le tableau ci-dessous résume les autorisations par défaut pour les opérations métier et système courantes selon chaque rôle intégré :

| Catégorie d'opération | Member | Admin | Owner | System Admin |
| --- | --- | --- | --- | --- |
| Consulter et travailler sur les tâches | Projets accessibles et tâches liées | Tous | Tous | Tous |
| Paramètres projet et connaissances projet | Projets dont il est responsable | Tous | Tous | Tous |
| Supprimer des projets et des tâches | Non autorisé | Autorisé | Autorisé | Autorisé |
| Gestion des connaissances système | Uniquement si accordé | Tous | Tous | Tous |
| Runtimes | Connecter et maintenir ses runtimes personnels | Gérer les runtimes partagés | Gérer les runtimes partagés | Tous |
| Configuration des agents et Skills | Utiliser les capacités activées | Gérer | Gérer | Gérer |
| Connexions Git et clés d'organisation | Non autorisé | Gérer | Gérer | Gérer |
| Clés API personnelles | Contrôlé par option du rôle | Autorisé | Autorisé | Autorisé |
| Export des journaux de diagnostic | Non autorisé | Autorisé | Autorisé | Autorisé |
| Inviter des membres et gérer les rôles | Non autorisé | Autorisé | Autorisé | Autorisé |
| Modifier d'autres profils, désactiver des comptes, réinitialiser d'autres mots de passe | Non autorisé | Non autorisé | Autorisé | Autorisé |
| Attribuer ou retirer le rôle Owner | Non autorisé | Non autorisé | Autorisé | Autorisé |

Même lorsqu'un membre standard dispose de droits d'action sur les tâches, son accès reste encadré par la **visibilité des projets** : il ne voit que les projets publics ou ceux dont il est membre.

## Rôles personnalisés

Pour un contrôle d'accès plus fin, ouvrez **Settings › Members & permissions › Roles** afin de créer un nouveau rôle ou de dupliquer un rôle intégré comme point de départ, puis ajustez les permissions selon trois axes : **Pages**, **Settings** et **Business actions**.

![Consulter et administrer les rôles de l'équipe](https://static-docs.nocobase.com/studio-en-roles-20261111-normal-2x.webp)

- **Portées des actions métier** : proposent généralement **None**, **Related** et **All**. La signification exacte de **Related** dépend de l'opération et est précisée directement dans l'éditeur de permissions (par exemple uniquement les projets dont le membre est responsable).
- **Associer permissions de pages et de paramètres** : les permissions de pages contrôlent l'affichage des entrées de navigation, tandis que les permissions métier et de paramètres régissent les capacités réelles de lecture/écriture. Par exemple, pour autoriser un membre à utiliser les pages Agents, Runtimes, Skills ou Usage, accordez d'abord l'accès à la page, puis accordez les droits de lecture ou de gestion sur les réglages souhaités (comme la tarification des modèles).
- **Prérequis avant de supprimer un rôle** : avant de supprimer un rôle, réaffectez tous les membres qui le détiennent et vérifiez qu'il n'est pas sélectionné comme **Default role for new members**.
- **Protéger les permissions de gestion des rôles** : toute personne autorisée à définir ou attribuer des rôles peut s'octroyer des privilèges étendus ou les accorder à autrui. Réservez ces droits aux administrateurs chargés de la gouvernance des accès.

<span id="agent-permission-boundaries"></span>

## Limites d'autorisation des agents

Dès qu'un agent exécute une tâche ou une session, il est simultanément contraint par **les autorisations actuelles de l'initiateur** et par **la liste blanche d'actions permises aux agents** (les tâches agissent généralement au nom du responsable de la tâche ; les sessions agissent au nom du membre qui les a lancées). Un agent ne peut jamais outrepasser les droits de son initiateur ni accomplir des actions sensibles ou de validation réservées aux humains :

| Capacité | Agent coordinateur | Agent d'exécution | Précisions |
| --- | --- | --- | --- |
| Transitions d'état d'une tâche | Uniquement entre **In progress**, **Blocked** et **In review** | Ne peut pas changer le statut d'une tâche | Les tâches en backlog nécessitent qu'un humain clique sur **Start** ; la réception exige la confirmation du responsable ou la fusion de toutes les PR liées |
| Branches, pushs et PR | Coordonne et répartit | Peut créer des commits sur des branches, pousser du code et ouvrir des PR | Ne peut ni réceptionner une tâche ni fusionner une PR à la place d'un humain |
| Publication des prévisualisations de PR | Coordonne et répartit | Dépend de la configuration du dépôt | Publiée par les Agents d'exécution lorsque le dépôt utilise **Agent build** ; voir [Prévisualisations de PR](../configure/pr-previews.md) |
| Opérations sur la base de connaissances | Lecture, édition et gestion dans la limite des droits de l'initiateur | Lecture, édition et gestion dans la limite des droits de l'initiateur | Ne peut pas archiver d'entrées de connaissance au nom d'un humain ; peut proposer l'archivage de pièces jointes via `nb-studio kb offer` — voir [Base de connaissances](../project/knowledge-base.md) |
| Mémoire de projet | Lit pour obtenir le contexte | Met à jour dans les PR liées aux tâches | Évolue en continu au fil des revues et fusions de PR ; voir [Mémoire de projet](../project/project-memory.md) |
| Membres, rôles, clés API et journaux de diagnostic | Non autorisé | Non autorisé | Réservé aux comptes humains autorisés via l'interface web ou une session CLI personnelle |

> [!TIP] Les mêmes limites s'appliquent aux agents de code locaux
> Un agent de code local connecté à Studio via `nb-studio` opère sous votre identité personnelle et avec vos autorisations. Il ne peut ni accéder aux projets non autorisés ni effectuer d'opérations dépassant votre rôle. Consultez [Utiliser Studio dans un agent de code local](../join/local-agent.md).
