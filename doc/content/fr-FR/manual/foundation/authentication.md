---
title: Authentification
metaDescription: Découvrez les méthodes de connexion prises en charge par NocoBase (mot de passe, SSO d'entreprise, connexion sociale, 2FA, passkeys, CLI, clés API), ainsi que l'inscription, la réinitialisation de mot de passe, la sécurité des sessions et la gestion des appareils.
---

L'**Authentification** vérifie l'identité des visiteurs et s'adapte sans rupture, de la connexion intégrée par mot de passe jusqu'au SSO d'entreprise, aux connexions sociales, à l'authentification à deux facteurs (2FA) et aux passkeys, avec auto-inscription, réinitialisation par e-mail et contrôle multi-appareils des sessions. Une fois l'utilisateur connecté, ses accès sont régis par [Rôles et permissions](roles-and-permissions.md) et son compte par [Utilisateurs](users.md).

- **Accès administrateur** : **System settings › Authentication** (`/main/settings/authentication`)
- **Accès personnel** : **Personal settings › Account & security** (`/main/me/security`)

## Méthodes de connexion prises en charge

| Catégorie | Méthodes incluses | Mise en service |
| --- | --- | --- |
| **Intégrées** | **E-mail/nom d'utilisateur et mot de passe**, **connexion par appareil CLI** (validation navigateur sur `/device` pour l'[App CLI](cli-and-mcp.md)), **[Clés API](api-keys.md)** | Prêtes à l'emploi |
| **À la demande** | **SSO d'entreprise** (Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID et autres fournisseurs OIDC / SAML), **LDAP / Active Directory** (correspondance des rôles et test de connexion intégré), **Connexion sociale** (Google, GitHub, Microsoft), **Authentification à deux facteurs (2FA)** (applications d'authentification + codes de récupération à usage unique), **Passkeys** (empreinte, reconnaissance faciale et clés de sécurité matérielles) | Demandez à votre agent de code d'ajouter la configuration/le code puis redéployez (la 2FA et les passkeys exécutent aussi des migrations) |

![System settings › Authentication : 1 onglets de méthodes et politiques, 2 méthodes intégrées et à la demande, 3 aperçu de la page de connexion active](https://static-docs.nocobase.com/v3/manual/foundation/authentication-methods-v2.webp)

1. **Onglets de méthodes et politiques** : consultez l'état des méthodes sous **Sign-in methods** et ajustez en ligne **Registration**, **Password & recovery** ainsi que **Sessions & security** (les éléments verrouillés par des variables d'environnement ou la configuration de déploiement apparaissent en lecture seule).
2. **Méthodes intégrées et à la demande** : indique le statut et la source de chaque méthode ; cliquez sur **How to enable** ou **Add provider** pour copier un prompt prérempli à transmettre à votre agent de code.
3. **Résumé de la page de connexion active** : prévisualisez exactement quels formulaires et boutons de connexion tiers apparaîtront sur l'écran de connexion avant mise en ligne.

## Inscription, récupération de mot de passe et politiques de session

- **Inscription (Registration)** : activez ou désactivez l'auto-inscription, la connexion automatique après inscription et la vérification d'e-mail, et sélectionnez le canal e-mail de [Notifications](notifications.md) utilisé pour les invitations et confirmations.
- **Mot de passe et récupération (Password & recovery)** : définissez la longueur minimale et maximale des mots de passe et activez **Reset password by email** avec l'expéditeur de votre choix.
- **Sessions et sécurité (Sessions & security)** : paramétrez la durée de vie des sessions, l'intervalle de renouvellement, le stockage des sessions (base de données ou cache uniquement) et la limitation du nombre de tentatives de connexion, et consultez le nombre d'utilisateurs désactivés et de comptes de service. Prend également en charge la **réauthentification pour les actions sensibles**, invitant l'utilisateur à confirmer de nouveau son identité avant un export, une désactivation de compte ou un changement critique de sécurité.

## Sécurité personnelle et appareils connectés

Dans **Personal settings › Account & security** (`/main/me/security`), chaque membre peut modifier son mot de passe (avec déconnexion optionnelle des autres appareils), inspecter et révoquer ses sessions navigateur ou CLI actives, et associer ou dissocier ses comptes SSO ou sociaux lorsqu'ils sont activés.

![Personal settings › Account & security affichant le changement de mot de passe et les appareils connectés actifs](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-v2.webp)

## Permissions d'administration

Dans [Rôles et permissions](roles-and-permissions.md), l'administration de l'authentification sépare l'accès à la page des permissions `authentication.settings` **View** et **Configure** (sensible) ; toutes deux exigent une session navigateur et rejettent les clés API.

## Demander à votre agent de code de brancher le SSO ou la 2FA

```prompt
Ajoute la connexion SSO Feishu à cette application. Autorise uniquement les membres déjà invités dans Users à associer leur compte et se connecter (ne crée pas de comptes automatiquement), et affiche un bouton de connexion Feishu sur la page de connexion.
```

## Documentation associée

- Gérer les comptes, invitations et révocations de session par un administrateur : [Utilisateurs](users.md)
- Configurer l'envoi d'e-mails pour les invitations et réinitialisations : [Notifications](notifications.md)
- Émettre des identifiants à portée limitée pour scripts et intégrations : [Clés API](api-keys.md)
- Configurer l’accès aux pages, les actions métier et les périmètres de données après connexion : [Rôles et permissions](roles-and-permissions.md)
- Référence développeur : [Développer › Authentification](../../develop/app/server/authentication.md)
