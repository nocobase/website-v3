---
title: Skills
metaDescription: Gérez les workflows d'exécution, les Skills standards d'équipe et les Skills gérés par plugin — création, versionnage et association aux projets ou aux dimensions qualité.
---

Les Skills capitalisent les conventions de conception, les standards de code, les workflows multi-étapes et les listes de contrôle qualité de votre équipe sous forme d'actifs réutilisables afin que les agents appliquent des pratiques homogènes à chaque exécution sans avoir à répéter les consignes.

![Skills ordinaires dans la bibliothèque de Skills](https://static-docs.nocobase.com/studio-en-skills-20261126-bbe0105444.webp)

## Types de Skills

Dans **Agent Management › Skills**, les Skills sont répartis en trois catégories selon leur rôle et leur modèle de maintenance :

| Catégorie | Rôle | Maintenance et disponibilité selon l'édition |
| --- | --- | --- |
| Workflows | Définissent le cycle complet étape par étape, du développement et de la revue jusqu'à la livraison | Les workflows intégrés **Standard** et **Lightweight** sont en lecture seule ; les éditions Professional et Enterprise permettent de créer des workflows personnalisés |
| Skills ordinaires (Ordinary skills) | Guident des étapes précises (conception, implémentation, revue ou style de commentaire) et se chargent à chaque exécution | Les équipes peuvent les créer, les importer, les versionner et les exporter ; les Skills ordinaires intégrés qui ont été modifiés conservent votre version personnalisée |
| Gérés par plugin (Plugin-managed) | Skills spécialisés fournis avec des plugins, comme les dimensions et procédures intégrées de test qualité | En lecture seule ; mis à jour automatiquement avec le plugin |

Les Skills intégrés obéissent à deux règles de protection selon leur provenance :

- **Workflows intégrés et Skills gérés par plugin** : toujours en lecture seule afin de préserver les workflows de livraison de base et le moteur de test qualité. Pour personnaliser des étapes ou des contrôles, créez un nouveau workflow personnalisé ou un Skill ordinaire et associez-le dans les paramètres de votre projet ou de qualité.
- **Skills ordinaires intégrés** : modifiables pour s'adapter aux conventions de votre équipe. Une fois modifiée, votre version personnalisée est conservée et ne sera pas écrasée lors des futures mises à niveau de Studio.

## Créer et importer des Skills

1. Ouvrez **Agent Management › Skills** et cliquez sur **New skill**.
2. Renseignez `name`, `description` ainsi que les instructions du corps, puis joignez les fichiers de référence ou scripts éventuels (organisés autour de `SKILL.md` et de ses fichiers annexes).
3. Vous pouvez aussi importer une archive ZIP au format Agent Skills.

Lorsqu'un agent consulte ou met à jour des Skills d'équipe au nom d'un membre, il respecte strictement les permissions Skills de ce membre. Les Skills en lecture seule ne peuvent être modifiés ni via l'interface ni par un agent.

## Publication de versions

Après avoir modifié un Skill d'équipe, cliquez sur **Save new version** pour le publier. Ouvrez l'historique des versions à tout moment pour consulter les révisions antérieures ou exporter une archive ZIP à des fins de sauvegarde ou de migration entre instances.

Pour rétablir les mises à jour système automatiques sur un Skill ordinaire intégré que vous aviez modifié :

1. Ouvrez la fiche du Skill et prévisualisez le diff entre la version de votre équipe et la dernière version intégrée.
2. Exportez d'abord une sauvegarde ZIP si vous souhaitez conserver vos ajustements.
3. Cliquez sur **Sync to latest built-in**. Dès que le contenu correspond à la version intégrée, les prochaines mises à niveau de Studio le mettront de nouveau à jour automatiquement.

## Associer des Skills

Associez les Skills au niveau où ils doivent s'appliquer :

- **Projets existants** : définissez le workflow par défaut et les Skills ordinaires résidents du projet dans [Workflows](workflows.md).
- **Tous les projets (portée globale)** : pour les règles que chaque projet doit respecter, activez l'association globale dans la fiche du Skill ordinaire.
- **Valeurs par défaut des nouveaux projets** : dans la fiche d'un workflow, cliquez sur **Set as default for new projects** (un seul workflow par défaut peut être actif à la fois). Dans la fiche d'un Skill ordinaire, activez **Auto-attach to new projects** pour chaque Skill souhaité.
- **Dimensions qualité** : en édition Enterprise, associez des Skills personnalisés à des dimensions qualité individuelles dans [Paramètres qualité](../quality/settings.md). Chaque exécution de test fige les versions de Skills actives à son lancement : les modifications ultérieures ne s'appliquent qu'aux exécutions suivantes.
