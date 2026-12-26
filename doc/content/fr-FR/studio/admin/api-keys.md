---
title: Clés API
metaDescription: Créez et gérez des clés d'organisation et des clés personnelles afin d'accorder un accès programmatique selon le principe du moindre privilège à vos pipelines CI, scripts et intégrations.
---

Les clés API vous permettent d'appeler Studio par programmation sans session navigateur — par exemple pour téléverser des artefacts de build depuis un pipeline CI, déployer des applications de test ou exécuter des scripts planifiés de reporting et de contrôle d'état. Chaque clé peut être limitée par groupe d'autorisations et restreinte à des projets ou applications spécifiques, conformément au principe du moindre privilège.

## Types de clés

Studio propose deux types de clés API : les **clés d'organisation** pour les automatisations partagées de l'équipe et les **clés personnelles** pour les scripts individuels.

| Type | Emplacement de gestion | Modèle d'identité et portée des autorisations | Cas d'usage typiques |
| --- | --- | --- | --- |
| Clé d'organisation | **Settings › Members & permissions › API keys** | Identité de compte de service indépendante, non liée à un membre en particulier ; ne détient que les autorisations sélectionnées sur la clé | Pipelines CI, intégrations système durables, builds et déploiements automatisés |
| Clé personnelle | **Account settings › API keys** | Agit au nom du membre qui l'a créée ; les autorisations effectives correspondent à l'intersection des autorisations actuelles du membre et de la portée choisie pour la clé | Scripts CLI personnels et outils d'automatisation ponctuels |

- **Les mouvements de personnel n'interrompent pas les clés d'organisation** : les clés d'organisation existent indépendamment des comptes utilisateurs individuels et continuent de fonctionner même si leur créateur quitte l'équipe ou change de rôle. Les journaux d'audit affichent le nom de la clé accompagné d'un badge **API key**.
- **Les autorisations d'une clé personnelle suivent celles de son propriétaire** : si un membre perd une autorisation ou si son compte est désactivé, toutes les clés personnelles rattachées à ce compte perdent immédiatement l'accès correspondant.
- **Privilégiez les clés gérées automatiquement pour la CI d'un dépôt** : pour configurer la remontée des résultats CI et le déploiement d'un dépôt, utilisez la clé d'organisation gérée par dépôt générée automatiquement dans [Vérifications de dépôt](../configure/checks.md) plutôt que de maintenir les portées manuellement.

## Créer une clé

Suivez ces étapes depuis la page de gestion correspondante pour émettre une clé respectant le principe du moindre privilège :

1. Cliquez sur **Create key**, puis saisissez un nom explicite et une description.
2. Choisissez un préréglage d'autorisations intégré, ou sélectionnez manuellement des droits de lecture, d'écriture et de gestion par groupe en restreignant la portée à des projets ou applications précis.
3. Définissez une durée d'expiration (90 jours par défaut).
4. Copiez et stockez immédiatement la clé en clair après sa création. Une fois la boîte de dialogue fermée, la clé complète ne peut plus être consultée.

![Créer une clé d'organisation et sélectionner la portée de ses autorisations](https://static-docs.nocobase.com/studio-en-api-key-create-20261111-normal-2x.webp)

### Préréglages d'autorisations courants

| Préréglage | Actions autorisées |
| --- | --- |
| **CI deploy** | Téléverser des artefacts de build, déclencher des déploiements et exécuter des opérations applicatives sur les applications sélectionnées |
| **CI upload** | Téléverser uniquement des artefacts de build vers les applications sélectionnées, sans droit de déploiement |
| **Read only** | Consulter les projets, tâches, rapports et détails d'applications dans la portée autorisée |

### Garde-fous anti-élévation de privilèges

- **Aucune élévation de privilèges** : lors de la création ou de la modification d'une clé, vous ne pouvez accorder que les autorisations que vous détenez actuellement et limiter la portée aux projets ou applications auxquels vous avez accès.
- **Aucune administration des clés, comptes ou journaux** : aucune clé API ne peut créer, renouveler ou révoquer d'autres clés, gérer des comptes membres, modifier des rôles ni exporter des journaux de diagnostic.
- **Les environnements protégés exigent toujours une validation humaine** : même avec le préréglage **CI deploy**, une clé API ne peut pas déployer directement dans un environnement protégé ; elle peut uniquement soumettre une demande de déploiement qu'un approbateur devra valider dans Studio.

## Renouveler et révoquer des clés

Vous pouvez gérer l'ensemble du cycle de vie des clés d'organisation et des clés personnelles depuis la liste des clés :

- **Modifier les autorisations** : les clés d'organisation vous permettent d'ajuster les groupes d'autorisations ou la portée projet/application sans modifier la valeur de la clé.
- **Renouveler (Rotate)** : conserve le nom, la portée d'autorisations et l'identité de la clé tout en générant une nouvelle valeur secrète. L'ancienne valeur est immédiatement invalidée ; pensez à mettre à jour sans délai vos secrets CI ou vos scripts.
- **Désactiver et réactiver** : bloque temporairement les appels API effectués avec cette clé ; réactivez-la une fois le diagnostic terminé ou lorsque l'accès est de nouveau nécessaire.
- **Supprimer** : révoque définitivement la clé et supprime son jeu d'autorisations tout en conservant le nom de la clé dans l'historique d'audit.

Les clés d'organisation disposent d'un historique d'activité complet retraçant la création, les renommages, les mises à jour d'autorisations, les rotations, les désactivations et la suppression. Les clés CI gérées par dépôt affichent leur dépôt source dans la liste ; la désactivation ou la suppression manuelle d'une telle clé interrompt immédiatement la remontée des contrôles CI et les déploiements automatisés de ce dépôt.

### Bonnes pratiques de gouvernance et de sécurité

- **Restreignez la création de clés personnelles si nécessaire** : si votre équipe souhaite empêcher les membres standards de créer des clés personnelles, retirez le droit de création de clés API personnelles de leur rôle dans [Membres et rôles](members-and-roles.md). Les membres peuvent toujours consulter et révoquer les clés personnelles qu'ils possèdent déjà.
- **Injectez les clés via des variables d'environnement** : dans vos pipelines CI, transmettez `NB_STUDIO_SERVER` et `NB_STUDIO_API_KEY` à `nb-studio` via le gestionnaire de secrets de votre plateforme CI (consultez la [référence CLI nb-studio](../reference/cli.md)). Ne validez jamais de clés en clair dans un dépôt Git et ne les affichez pas dans les journaux de build.
