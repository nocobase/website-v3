---
title: Sécurité et permissions
metaDescription: "Renforcez la sécurité de connexion de la console Multi-tenant Platform NocoBase et gouvernez les équipes fournisseur grâce à cinq rôles prédéfinis, au cloisonnement par périmètre de locataires et aux journaux d'audit conservés 180 jours."
minimumEdition: enterprise
---

Les administrateurs système appliquent la sécurité globale de la console sous **System settings › Login & security**, et administrent les rôles des équipes fournisseur ainsi que les pistes d'audit sous **Accounts**, **Roles & permissions** et **Logs**.

## Politiques de connexion et de sécurité

Ouvrez **System settings › Login & security** pour appliquer les contrôles de sécurité à l'échelle de l'organisation sur la console fournisseur (les modifications prennent effet immédiatement sur les requêtes suivantes) :

![Page System settings › Login & security de la Multi-tenant Platform affichant l'état de la 2FA, les règles et l'expiration des mots de passe, le verrouillage et l'expiration de session inactive, ainsi que la liste blanche d'adresses IP](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-security.webp)

- **Authentification à deux facteurs (TOTP)** : les membres activent la 2FA dans leurs paramètres personnels ; les administrateurs peuvent réinitialiser un appareil perdu depuis **Accounts**.
- **Règles de mot de passe et expiration** : imposez une longueur minimale et des catégories de caractères (majuscules, minuscules, chiffres, symboles). Définir une **période de validité (en jours)** oblige les utilisateurs à renouveler un mot de passe expiré avant de reprendre leur travail (`0` désactive l'expiration).
- **Verrouillage et expiration d'inactivité** : verrouille par défaut un compte pendant **30 minutes** après **5 échecs de connexion consécutifs** (que la connexion se fasse par nom d'utilisateur ou par e-mail ; les administrateurs peuvent déverrouiller de manière anticipée). Définir un **délai d'inactivité (en heures)** révoque les sessions inactives dans tous les onglets du navigateur.
- **Liste blanche d'adresses IP de la console** : laissez ce champ vide pour autoriser toutes les adresses, ou saisissez des adresses IPv4/IPv6 ou plages CIDR séparées par des virgules (incluez toujours votre propre adresse actuelle).

## Comptes d'équipe et rôles

Gérez les collaborateurs du fournisseur sous **Accounts** (avec prise en charge de l'import CSV en masse et des dates d'expiration de comptes temporaires ; désactiver un membre sortant révoque immédiatement son accès à la fois sur la plateforme et sur tous les locataires ; **laissez les rôles plateforme vides** pour les comptes d'administrateurs locataires des clients), puis attribuez les responsabilités sous **Roles & permissions**.

Cinq rôles prédéfinis correspondent aux équipes fournisseur habituelles et peuvent être attribués directement ou clonés :

| Rôle prédéfini | Profil type | Périmètre principal |
| --- | --- | --- |
| **Operations** | Relation client / administration des ventes | Provisionner les locataires, ajuster les portails et limites d'utilisateurs, renouveler les licences et gérer les administrateurs locataires |
| **Release** | Chef de produit / gestionnaire de releases | Téléverser et publier les versions applicatives, structurer les packs de portails et exécuter les mises à niveau et retours arrière des locataires |
| **SRE / Ops** | Ingénieur infrastructure | Gérer les nœuds de déploiement, les alertes et les sauvegardes/restaurations |
| **Support** | Support client | Consulter les locataires assignés et ouvrir des sessions de dépannage auditées en lecture seule |
| **Vendor support** | Support externe temporaire | Dépannage en lecture seule limité dans le temps (à associer à une date d'expiration de compte) |

- **Périmètre opérationnel de locataires** : au-delà des droits de menus et d'actions, chaque rôle définit **sur quels locataires il peut intervenir** — **All tenants** (requis pour créer de nouveaux locataires), **Specific applications** (une seule ligne de produits) ou **Specific tenants** (uniquement les comptes assignés à un ingénieur support). Utilisez **Permissions by user** pour vérifier les permissions combinées effectives d'un membre.
- **Piste d'audit sur 180 jours** : **Logs** conserve pendant 180 jours l'historique des connexions et des opérations (provisionnements, renouvellements, modifications de licences, mises à niveau et sessions de dépannage) avec filtrage et export.

## Documentation associée

- Revenir à la vue d’ensemble multi-tenant et au guide en 7 étapes : [Multi-tenant](overview.md)
- Effectuer un diagnostic en lecture seule audité et gérer le cycle de vie des tenants : [Gestion des locataires](tenants.md)
- Gérer les sauvegardes, restaurations et politiques d’alertes regroupées : [Sauvegardes et alertes](backups-and-alerts.md)
