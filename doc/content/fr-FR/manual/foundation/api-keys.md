---
title: Clés API
metaDescription: Comparez les clés API personnelles et les clés système dans NocoBase, émettez des identifiants selon le principe du moindre privilège, auditez les clés des membres, définissez des règles globales et diagnostiquez les erreurs d'authentification API.
---

Lorsque des scripts, des pipelines CI/CD, des synchronisations BI, des services tiers, l'[App CLI](cli-and-mcp.md) ou des clients MCP appellent votre application sans session navigateur, ils s'authentifient via l'en-tête `x-api-key`. Toutes les requêtes par clé API passent par les mêmes vérifications côté serveur que [Rôles et permissions](roles-and-permissions.md).

- **Clés personnelles** : **Personal settings › Personal API keys** (`/main/me/api-keys`)
- **Gestion administrateur** : **System settings › API keys** (`/main/settings/api-keys`)

## Clés personnelles et clés système

N'exécutez jamais une intégration de production avec une clé personnelle (elle cesse de fonctionner dès que le collaborateur quitte l'entreprise), et ne confiez jamais une clé système à un script personnel (elle ne bénéficie pas de l'isolation des données par utilisateur) :

| Critère | Clés personnelles | Clés système |
| --- | --- | --- |
| **Identité** | Agit au nom de l'utilisateur : **permissions actuelles de l'utilisateur ∩ portées sélectionnées** | Compte de service et jeu de permissions dédiés (n'usurpe pas l'identité du propriétaire) |
| **Mouvements de personnel** | Automatiquement invalidée ou restreinte si l'utilisateur est désactivé ou perd des rôles | Le propriétaire désigné reçoit uniquement les alertes d'expiration ou d'inactivité ; **la clé continue de fonctionner s'il quitte l'entreprise** |
| **Modification ultérieure des permissions** | Non (émettez une nouvelle clé et révoquez l'ancienne) | Modifiable en ligne à tout moment, avec historique complet des changements |
| **Portée au niveau des lignes** | Suit celle de l'utilisateur, éventuellement restreinte à des enregistrements précis | **All** (tous) ou **Specific records** (enregistrements précis ; les règles de restriction restent appliquées) |
| **Usages types** | Scripts personnels, débogage local, accès CLI / MCP personnel | Synchronisation ERP/CRM, flux BI, CI/CD de production partagée |

Les deux types de clés partagent trois limites strictes : **aucun accès aux pages**, **impossible d'exécuter des actions `humanOnly`** et **impossible de créer, renouveler ou révoquer d'autres clés**.

## Émission, rotation et gouvernance

### Clés personnelles

Chaque utilisateur connecté peut consulter et révoquer ses propres clés ; la création et la rotation nécessitent la permission **Create personal API keys**. Ne sélectionnez que les actions strictement nécessaires : la valeur en clair n'est affichée qu'une seule fois lors de la création ou de la rotation. En cas de perte, renouvelez la clé sur place.

### Clés système et revue des clés des membres

Les administrateurs gèrent les clés système à l'échelle du site dans **System settings › API keys**, et peuvent auditer ou révoquer les clés de membres à risque ou inactives dans **Review member keys** (sans jamais exposer leur valeur en clair).

![System settings › API keys pour gérer les clés système d'intégration, leurs propriétaires et l'historique des modifications](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-system-v2.webp)

### Règles globales de clés

Dans **Key rules**, appliquez des règles de sécurité communes à toute l'organisation pour les clés nouvellement créées ou renouvelées (en lecture seule si elles sont verrouillées par des variables d'environnement ou `config.locked`) :

![System settings › API keys › Key rules pour configurer la politique de portée des permissions, l'expiration maximale ou par défaut et la désactivation automatique en cas d'inactivité](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-rules-v2.webp)

- Désactivez par défaut l'option « Same permissions as me » pour les clés personnelles afin d'imposer une sélection explicite des portées ;
- Plafonnez la durée de vie maximale et par défaut des clés personnelles (`90` jours par défaut) ;
- Activez éventuellement la désactivation automatique des clés inactives après 30 à 180 jours, avec notification au propriétaire une semaine à l'avance.

## Appeler les API et résoudre les erreurs

```bash
# Appeler un point de terminaison ouvert aux clés API à portée limitée
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/orders

# Récupérer le schéma OpenAPI JSON (interface Swagger disponible sur /api/swagger/docs)
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/swagger
```

| Motif d'erreur | Signification et correction |
| --- | --- |
| `401 KEY_EXPIRED` / `KEY_NOT_FOUND` | Clé expirée, révoquée, désactivée ou compte propriétaire désactivé : renouvelez la clé ou vérifiez son statut |
| `403 SCOPED_KEY_FORBIDDEN` | Le point de terminaison n'accepte pas les clés à portée limitée : demandez à votre agent de code de l'exposer si c'est voulu |
| `403 KEY_SCOPE` | Action non accordée à la clé ou perdue par l'utilisateur : vérifiez via [Permission check](roles-and-permissions.md) |
| `403 KEY_HUMAN_ONLY` | Action à haut risque réservée aux sessions navigateur : impossible à appeler avec une clé API |

## Demander à votre agent de code d'exposer des points de terminaison aux clés API

Les points de terminaison métier rejettent par défaut les clés API à portée limitée tant qu'ils ne sont pas explicitement équipés de gardes et de politiques de données :

```prompt
Active l'accès par clé API pour les commandes clients (Sales Orders) : autorise le listage des commandes et la mise à jour du statut d'expédition via clé API tout en respectant les rôles ou la portée sur les enregistrements sélectionnés ; garde « Annuler la commande » et « Rembourser » strictement réservés aux utilisateurs humains dans le navigateur.
```

## Documentation associée

- Vérifier les permissions effectives d'une clé : [Rôles et permissions](roles-and-permissions.md)
- Utiliser des clés API en CI sans interface avec la CLI : [CLI et MCP](cli-and-mcp.md)
- Variables d'environnement et verrouillage de configuration : [Configuration de l'application](../operations/configuration.md)
- Référence développeur : [Développer › Clés API et comptes de service](../../develop/app/server/authentication.md#clés-api-et-comptes-de-service)
