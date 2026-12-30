---
title: Authentification
metaDescription: "Découvrez les méthodes de connexion prises en charge par NocoBase (mot de passe, 2FA intégrée, connexion sociale, OIDC, Feishu/DingTalk/WeCom en édition Professional, passkeys et LDAP), leur gestion en ligne, les règles de session et la sécurité des comptes personnels."
---

L'**authentification** vérifie l'identité des personnes qui accèdent à votre application. Elle prend en charge les mots de passe, l'authentification à deux facteurs (2FA) intégrée, la connexion sociale, l'authentification unique d'entreprise (OIDC), la connexion via les plateformes de travail (Feishu / Lark, DingTalk et WeCom, à partir de l'édition Professional), les passkeys et LDAP. S'y ajoutent l'auto-inscription, la récupération du mot de passe par e-mail et la gestion des sessions sur plusieurs appareils. Une fois connecté, ce que chacun peut voir et faire dépend des [Rôles et permissions](roles-and-permissions.md) ; les comptes des membres se gèrent dans [Utilisateurs](users.md).

- **Accès administrateur** : **System settings › Authentication** (`/main/settings/authentication`)
- **Accès personnel** : **Personal settings › Account & security** (`/main/me/security`)
- **Éditions** : la connexion par mot de passe, l'authentification à deux facteurs (2FA), la connexion sociale, l'authentification unique (OIDC), les passkeys, LDAP, la connexion en ligne de commande et les clés API sont disponibles dès l'édition Community. La connexion avec **Feishu / Lark, DingTalk et WeCom**, ainsi que les notifications via ces mêmes applications, nécessitent l'édition Professional ou supérieure.

## Méthodes de connexion prises en charge

| Catégorie | Méthodes incluses | Mise en service |
| --- | --- | --- |
| **Activées par défaut** | **E-mail et mot de passe** (e-mail ou nom d'utilisateur), **Connexion en ligne de commande** (validée sur `/device` pour la [CLI de l'application](cli-and-mcp.md)), **[Clés API](api-keys.md)** | Prêtes à l'emploi, activables et désactivables en ligne (au moins une méthode utilisable seule doit rester active) |
| **Intégrées, à configurer en ligne** | **Authentification à deux facteurs (2FA)** (application d'authentification + codes de secours à usage unique), **Connexion sociale** (GitHub, Google, Microsoft, Apple, GitLab, Discord, Slack, WeChat, LINE), **Authentification unique (OIDC)** (Okta, Microsoft Entra ID, etc.) | À activer ou à ajouter avec **`+`** dans l'onglet **Authenticators** ; effet immédiat après l'enregistrement, sans redémarrage |
| **Plugins préinstallés** | **Passkeys** (préinstallé dans l'édition Community), **Feishu / Lark**, **DingTalk**, **WeCom** (préinstallés à partir de l'édition Professional) | Activez le plugin et redémarrez, puis configurez-le en ligne dans l'onglet **Authenticators** |
| **À la demande** | **LDAP / Active Directory** (correspondance entre groupes d'annuaire et rôles, test de connexion), **Nouvelle vérification avant les actions sensibles** (code SMS et seconde confirmation) | Installez le plugin au besoin et confiez l'intégration à votre agent de code |

## Gérer les méthodes de connexion en ligne

**System settings › Authentication** comporte deux onglets : **Authenticators** et **Sessions & security**. L'onglet **Authenticators** réunit toutes les méthodes de connexion, avec la liste à gauche et les réglages à droite. Les modifications et les interrupteurs prennent effet immédiatement, sans incidence sur les membres déjà connectés.

![System settings › Authentication : 1 onglets des méthodes de connexion et des sessions, 2 liste des méthodes et bouton d'ajout, 3 réglages et interrupteur à effet immédiat, 4 onglets mot de passe, inscription et récupération](https://static-docs.nocobase.com/v3/manual/foundation/authentication-two-pane-20261229-en.webp)

1. **Onglets des méthodes et des sessions** : **Authenticators** gère toutes les méthodes de connexion ; **Sessions & security** règle la durée de connexion, le stockage des sessions et la limite de tentatives de connexion.
2. **Liste des méthodes et bouton `+`** : le point à côté de chaque élément indique s'il est actif. Cliquez sur **`+`** au-dessus de la liste pour ajouter une connexion sociale, OIDC, les passkeys ou une plateforme de travail. Si un plugin préinstallé n'est pas encore activé, la page affiche une commande d'une ligne à copier. Les méthodes que vous avez ajoutées se suppriment depuis le menu à côté de chaque élément (si un canal de notification en utilise une, dissociez-la d'abord).
3. **Réglages et interrupteur** : l'interrupteur en haut prend effet immédiatement. Pour éviter que plus personne ne puisse se connecter, la dernière méthode utilisable seule ne peut être ni désactivée ni supprimée. Pour OIDC et les plateformes de travail, vous pouvez cliquer sur **Test connection** avant d'enregistrer, et la page fournit l'URL de rappel à copier.
4. **Règles pour l'e-mail et le mot de passe** : sélectionnez **Email & password** pour ajuster trois onglets : **Sign-in & password** (connexion par nom d'utilisateur, longueur du mot de passe), **Registration & invitations** (auto-inscription, connexion directe après l'inscription, vérification de l'e-mail) et **Password recovery** (récupération par e-mail et choix du service d'envoi). Les réglages verrouillés par le déploiement sont en lecture seule.

- **Activer l'authentification à deux facteurs (2FA)** : sélectionnez **Two-factor authentication** dans la liste et activez-la. Ajustez au besoin **Name in the authenticator app** et **Trust devices for (days)** (`0–365`, `30` par défaut) ; aucun redémarrage n'est nécessaire. Elle n'est pas imposée à tous : chaque membre la configure lui-même dans **Account & security**. Les connexions par SSO, réseau social, LDAP ou passkey ne passent pas par cette étape.
- **Une page de connexion toujours à jour** : les fournisseurs tiers et les passkeys activés apparaissent automatiquement sur la page de connexion. Si une autre méthode est disponible et que vous désactivez **Email & password**, le formulaire de mot de passe est masqué.

## Connexion avec Feishu, DingTalk et WeCom

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Les plugins Feishu / Lark, DingTalk et WeCom sont préinstallés dans les éditions Professional et Enterprise, mais ne sont pas activés par défaut.

### Activer et configurer en ligne

1. Exécutez la commande correspondant à votre plateforme dans le répertoire de l'application (ou cliquez sur **`+`** dans **System settings › Authentication** et copiez la commande pour votre agent de code) :

```bash
pnpm nocobase plugin register feishu    # Feishu / Lark
pnpm nocobase plugin register dingtalk  # DingTalk
pnpm nocobase plugin register wecom     # WeCom
```

2. Redémarrez l'application.
3. Revenez dans **System settings › Authentication**, cliquez sur **`+`** et choisissez la plateforme. Saisissez les identifiants et déclarez l'URL de rappel comme indiqué sur la page. Une fois le test **Test connection** réussi, cliquez sur **Add and turn on** : l'effet est immédiat.

![Configurer Feishu / Lark dans System settings › Authentication : 1 test de connexion et interrupteur, 2 URL de rappel, 3 plateforme et identifiants de l'application, 4 connexion automatique dans le client](https://static-docs.nocobase.com/v3/manual/foundation/authentication-im-platform-20261229-en.webp)

### Permissions à demander sur chaque plateforme

**Feishu / Lark**

Ouvrez votre application dans la console développeur Feishu / Lark et, sous **Permissions & Scopes**, activez séparément les permissions utilisateur et les permissions d'application (les deux types sont indépendants). Après chaque modification, publiez une nouvelle version et définissez qui peut utiliser l'application :

| Permission | Scope | Obligatoire | Utilité |
| --- | --- | --- | --- |
| Lire l'adresse e-mail de l'utilisateur | `contact:user.email:readonly` | Oui | Permission utilisateur ; enregistre la véritable adresse e-mail à la connexion |
| Lire l'ID de l'utilisateur | `contact:user.employee_id:readonly` | Si l'identifiant choisi est `user_id` | Permission utilisateur ; lit `user_id` |
| Envoyer des messages au nom de l'application | `im:message:send_as_bot` | Pour les notifications par message direct | Permission d'application ; la fonction bot doit aussi être activée |
| Trouver l'ID d'un utilisateur par téléphone ou e-mail | `contact:user.id:readonly` | Facultatif | Permission d'application ; retrouve par numéro de téléphone les membres non associés lors de l'envoi de notifications |

**DingTalk**

Ouvrez votre application dans la console développeur DingTalk et activez les permissions suivantes dans la gestion des permissions. Définissez aussi la portée d'accès à l'annuaire et la visibilité de l'application, puis publiez une version après chaque modification :

| Permission | Scope | Obligatoire | Utilité |
| --- | --- | --- | --- |
| Lire les informations personnelles de l'annuaire | `Contact.User.Read` | Oui | Obtient le nom, la photo et l'e-mail lors de la connexion dans le navigateur |
| Lire les informations des membres | `qyapi_get_member` | Pour la connexion par micro-application ou les notifications | Obtient les détails du membre dans la micro-application et permet de notifier les comptes associés |
| Informations personnelles telles que l'e-mail | `fieldEmail` | Facultatif | Obtient la véritable adresse e-mail d'un nouvel utilisateur lors de la connexion par micro-application |
| Trouver un membre par numéro de téléphone | `qyapi_get_member_by_mobile` | Facultatif | Retrouve par numéro de téléphone les membres non associés lors de l'envoi de notifications de travail |
| Numéros de téléphone des employés | `fieldMobile` | Facultatif | Complète la permission précédente pour la recherche par numéro de téléphone |

**WeCom**

Dans la console d'administration WeCom, ouvrez votre application interne sous **App Management › Apps** et effectuez ces réglages :

| Réglage / permission | Obligatoire | Utilité |
| --- | --- | --- |
| Périmètre de visibilité | Oui | Détermine quels membres et services peuvent se connecter et recevoir les messages de l'application |
| Adresses IP de confiance | Oui | Autorise l'IP sortante de votre serveur (ou proxy) ; sans elle, WeCom renvoie l'erreur `60020` |
| Champs sensibles (e-mail, e-mail professionnel, photo) | Facultatif | Enregistre la véritable adresse e-mail et la photo, avec l'accord du membre, lors d'une connexion dans le client |
| Permission de consulter l'annuaire | Facultatif | Retrouve par numéro de téléphone ou e-mail vérifié les membres non associés lors de l'envoi de notifications |

### Règles générales

- **Plusieurs applications et connexion automatique** : vous pouvez ajouter plusieurs méthodes pour une même plateforme, mais une seule par plateforme peut connecter automatiquement les utilisateurs dans le client.
- **Nouveaux utilisateurs et association de comptes** : sous **New users**, choisissez **Create a user** (par défaut ; DingTalk exige alors un **CorpId**, afin que seuls les membres de votre organisation puissent se connecter) ou **Only linked users may sign in**. Les comptes ne sont jamais fusionnés d'après l'adresse e-mail : les membres existants se connectent d'abord autrement, puis associent leur compte dans **Account & security**. Modifier le nom d'une méthode ou ses champs d'identité principaux rompt les associations existantes.
- **Réutiliser les identifiants pour les notifications** : une fois la méthode configurée, vous pouvez ajouter dans [Notifications](notifications.md) un canal de message direct Feishu, de notification de travail DingTalk ou de message WeCom. Il reprend les mêmes identifiants, sans ressaisir le secret.

## Passkeys

Connectez-vous avec votre empreinte, votre visage ou une clé de sécurité matérielle, sans mot de passe. Les passkeys ne sont pas activées par défaut ; activez d'abord le plugin :

1. Dans le répertoire de l'application, exécutez :

```bash
pnpm nocobase plugin register auth-passkey
```

2. Redémarrez l'application.
3. Dans **System settings › Authentication**, cliquez sur **`+`**, ajoutez **Passkey** et activez-la.

![Configurer les passkeys dans System settings › Authentication : 1 méthode Passkey, 2 interrupteur, 3 nom affiché par le navigateur](https://static-docs.nocobase.com/v3/manual/foundation/authentication-passkey-20261229-en.webp)

- Les navigateurs ne prennent en charge les passkeys qu'en HTTPS ou sur `localhost` (pas avec une adresse IP). La connexion par passkey ne demande pas de code à deux facteurs.
- Une fois l'option activée, chaque membre ajoute, renomme ou supprime ses propres passkeys dans **Personal settings › Account & security**. Au moins une autre méthode de connexion doit rester disponible : les passkeys ne peuvent pas être la seule.

La page de connexion affiche automatiquement les méthodes activées (à partir de trois options tierces et passkey, seules leurs icônes apparaissent) :

![Page de connexion : 1 formulaire compte et mot de passe, 2 boutons Feishu, DingTalk et WeCom, 3 connexion par passkey](https://static-docs.nocobase.com/v3/manual/foundation/authentication-login-20261229-en.webp)

## Règles de session et de sécurité

Gérez les sessions et la protection des connexions dans **System settings › Authentication › Sessions & security** :

- **Sessions** : réglez **Stay signed in for** (durée de connexion), **Refresh interval** (intervalle de rafraîchissement), **Stored in** (base de données ou cache uniquement) et **Cookie cache**.
- **Limite de tentatives de connexion** : activez ou désactivez la limite et définissez **Time window** (fenêtre de temps) et **Requests per window** (requêtes par fenêtre).
- **Clés, cookies et comptes sans accès** : consultez l'état des clés de signature, la sécurité des cookies et le chiffrement des jetons tiers, ainsi que le nombre de **Disabled users** (utilisateurs désactivés) et de **Service accounts** (comptes de service).
- **Nouvelle vérification avant les actions sensibles** : avec le plugin de vérification activé, les membres doivent confirmer à nouveau leur identité avant une action à risque, comme l'export de données sensibles ou la désactivation d'un compte important.

## Sécurité personnelle et appareils connectés

Chaque membre gère sa propre sécurité dans **Personal settings › Account & security** (`/main/me/security`) :

- **Profil et mot de passe** : modifier le nom affiché et le mot de passe, avec la possibilité de déconnecter en même temps les autres appareils.
- **Comptes associés** : consulter les comptes SSO d'entreprise, Feishu / DingTalk / WeCom et sociaux disponibles, les associer ou les dissocier (l'unique moyen de connexion restant ne peut pas être dissocié).
- **Authentification à deux facteurs et passkeys** : visibles dès qu'un administrateur les active. Les membres scannent un code QR avec leur application d'authentification et enregistrent ou régénèrent leurs codes de secours, ou cliquent sur **Add passkey** et suivent l'invite pour l'empreinte, le visage, le verrouillage de l'écran ou la clé de sécurité.
- **Appareils connectés** : voir toutes les sessions actives, dans le navigateur ou en ligne de commande, en fermer une seule ou utiliser **Sign out of all other devices** pour déconnecter tous les autres appareils.

![Personal settings › Account & security : 1 association de comptes tiers, 2 authentification à deux facteurs, 3 gestion des passkeys, 4 appareils connectés](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-20261229-en.webp)

## Permissions d'administration

Dans [Rôles et permissions](roles-and-permissions.md), l'accès à la page d'authentification est distinct des permissions **View** et **Configure** (sensible) sur ses réglages. Toutes deux ne valent que dans une session de navigateur connectée ; les clés API sont refusées.

## Confier la mise en place à votre agent de code

```prompt
Active les plugins préinstallés Feishu et passkey, puis dis-moi ce que je dois configurer ensuite dans l'administration.
```

```prompt
Connecte l'Active Directory de notre entreprise pour la connexion, associe le groupe Sales-East au rôle de commercial et garde la connexion par mot de passe comme solution de secours.
```

## Documentation associée

- Gérer les comptes des membres, envoyer des invitations et révoquer des sessions en tant qu'administrateur : [Utilisateurs](users.md)
- Configurer l'envoi d'e-mails et les canaux de notification Feishu, DingTalk et WeCom : [Notifications](notifications.md)
- Émettre des identifiants pour les scripts et les intégrations : [Clés API](api-keys.md)
- Guide de configuration et d'extension de l'authentification pour les développeurs : [Développer › Authentification](../../develop/app/server/authentication.md)
