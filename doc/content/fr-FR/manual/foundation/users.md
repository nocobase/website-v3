---
title: Utilisateurs
metaDescription: Gérez les comptes membres, envoyez des invitations, attribuez des rôles, réinitialisez les mots de passe, révoquez les sessions actives et désactivez des comptes dans System settings › Users.
---

**Utilisateurs** (**Users**) gère le cycle de vie des comptes membres, les invitations, l'attribution des rôles et le contrôle des sessions. Les méthodes de connexion et politiques de session sont configurées dans [Authentification](authentication.md), tandis que les permissions de pages et de données sont définies dans [Rôles et permissions](roles-and-permissions.md).

- **Administration** : **System settings › Users** (`/main/settings/users`)
- **Acceptation d'invitation** : `/invite/:token` (prend en charge les nouvelles inscriptions comme les comptes existants)

## Ajouter des membres et attribuer des rôles

![System settings › Users listant les comptes membres, leur statut, les rôles attribués et les actions New user / Invite](https://static-docs.nocobase.com/v3/manual/foundation/users-list-v2.webp)

Deux façons d'ajouter des membres :

- **New user** : créez directement un compte avec nom, identifiant, adresse e-mail, mot de passe initial et rôles — idéal pour la mise en place initiale ou des comptes de test.
- **Invite users** : générez des invitations en masse par e-mail avec les rôles attribués. Lorsqu'un canal e-mail est configuré, les e-mails d'invitation partent automatiquement ; dans le cas contraire, l'invitation est tout de même créée et les administrateurs autorisés peuvent copier directement le lien d'invitation (la régénération invalide le lien précédent).

> [!TIP] Les invitations ne nécessitent pas le plugin Mail
> Les e-mails d'invitation utilisent le service d'envoi système configuré dans [Notifications](notifications.md) ; vous n'avez pas besoin d'activer le plugin bidirectionnel [Messagerie (Mail)](mail.md).

Les mises à jour de profil et les attributions de rôles sont enregistrées de façon atomique en une seule transaction, et un administrateur ne peut attribuer que les rôles relevant de son périmètre autorisé. Les nouveaux rôles métier ne sont jamais rattachés automatiquement à tous les utilisateurs connectés.

## Comparatif des actions sur un compte

| Action | Effet | Quand l'utiliser |
| --- | --- | --- |
| **Reset password** | Définit directement un nouveau mot de passe | Un membre a oublié son mot de passe et la réinitialisation par e-mail est désactivée |
| **Revoke sessions** | Déconnecte immédiatement l'utilisateur de tous ses navigateurs et appareils CLI ; il peut se reconnecter ensuite | Suspicion d'appareil perdu ou de jeton compromis |
| **Disable** | Bloque la connexion et invalide les [clés API](api-keys.md) personnelles ; réversible à tout moment | Départ d'un collaborateur, pause d'un prestataire ou gel temporaire |
| **Delete** | Exige une confirmation explicite ; conserve la propriété sur les enregistrements historiques et garde l'e-mail/identifiant réservé (empêche de vous supprimer vous-même ou de supprimer le dernier administrateur `root`) | Suppression définitive d'un compte |

Au premier démarrage sur une base vide, NocoBase crée l'administrateur initial à partir de `users.initialAdmin` dans `config.yml` ; modifiez le mot de passe par défaut avant toute mise en production.

## Demander à votre agent de code de réutiliser Users dans vos modules métier

```prompt
Ajoute un champ « Responsable » aux tickets de support qui réutilise les utilisateurs système et ne liste que les membres actifs appartenant aux rôles Agent de support et Responsable support. Ajoute également deux comptes d'exemple dans ces rôles pour les tests de recette.
```

Pour ajouter des colonnes supplémentaires telles que le matricule employé ou la date d'embauche à l'écran Utilisateurs, demandez à votre agent de code d'éjecter uniquement l'unité UI Utilisateurs afin que les autres modules intégrés continuent de se mettre à jour normalement.

## Documentation associée

- Gérer les départements, intitulés de poste et lignes hiérarchiques : [Organisation](organization.md)
- Synchroniser les comptes et les départements depuis LDAP / Active Directory : [Synchronisation des utilisateurs](user-sync.md)
- Configurer les permissions de pages, d'actions et par ligne : [Rôles et permissions](roles-and-permissions.md)
- Configurer les méthodes de connexion, l'auto-inscription et la gestion des appareils : [Authentification](authentication.md)
- Référence développeur : [Développer › Authentification](../../develop/app/server/authentication.md)
