---
title: Mise à niveau de version
metaDescription: "Mettez NocoBase à niveau ou passez à l'édition Professional/Enterprise en sollicitant votre agent de code dans le dépôt applicatif, ainsi que les quatre contrôles humains à effectuer avant déploiement."
---

Pour mettre NocoBase à niveau ou passer de l'édition Community à Professional ou Enterprise, sollicitez l'agent de code directement dans le dépôt de votre application. Il compare les évolutions du modèle, préserve votre code métier, met à jour les dépendances et migrations, puis exécute les tests sur une branche Git dédiée. Votre rôle consiste à relire le plan, valider l'application en fonctionnement et déployer selon votre procédure habituelle.

## Mettre à niveau avec l'agent de code

Commitez d'abord toutes vos modifications locales afin de partir d'un répertoire Git propre, et assurez-vous de disposer d'une sauvegarde de production restaurable.

### Passer à une version plus récente de NocoBase

Exécutez ce prompt à la racine de votre application (remplacez « la dernière version » par un numéro de version précis si besoin) :

```prompt
Mets à niveau NocoBase dans cette application vers la dernière version.

Inspecte d'abord le projet et présente-moi un plan de mise à niveau sans modifier aucun fichier :
- Version actuelle et version cible
- Fichiers de modèle, dépendances, plugins et éventuelles pages éjectées impactés
- Migrations de base de données ou changements de configuration à passer en revue

Une fois que j'aurai approuvé le plan, applique la mise à niveau sur une nouvelle branche Git, conserve intactes toutes les fonctionnalités métier et les thèmes existants, exécute toute la suite de tests et rapporte les résultats. Ne déploie pas encore en production.
```

### Passer à Professional ou Enterprise

Vous pouvez faire évoluer une application Community existante vers Professional ou Enterprise (ou de Professional vers Enterprise) tout en conservant l'intégralité de votre code métier et de vos données. Connectez-vous d'abord au registre commercial dans votre terminal (ne collez jamais d'identifiants dans la conversation) :

```bash
npm login --registry=https://pkg-v3.nocobase.com/ --scope=@nocobase
```

Puis demandez à votre agent de code :

```prompt
Fais passer cette application à la dernière édition Enterprise. Vérifie l'accès au registre commercial, la compatibilité des versions et les changements requis, puis propose-moi d'abord un plan sans modifier de fichiers.
Une fois validé, applique la bascule sur une nouvelle branche Git, conserve les fonctionnalités métier et les données existantes intactes, et n'active pas automatiquement Multi-app ni Multi-portal.
```

## Quatre points à vérifier vous-même

Laissez l'agent de code réaliser la fusion et gardez un contrôle humain sur quatre points essentiels :

1. **Choisir le bon workflow** :
   - Livrer vos propres évolutions métier : compilez et déployez normalement — voir [Déploiement en production](deployment/overview.md).
   - Mettre à jour un plugin isolé : demandez à votre agent de code de mettre à jour ce plugin — voir [Plugins](../foundation/plugins.md).
   - Mettre à niveau NocoBase lui-même ou changer d'édition : suivez cette page.
2. **Relire le plan de mise à niveau** : vérifiez que les fonctionnalités métier, thèmes personnalisés, fichiers éjectés et migrations de base de données en attente sont cohérents avant d'approuver les modifications.
3. **Valider en environnement de test** : ne vous fiez pas uniquement aux tests automatisés. Connectez-vous avec un rôle administrateur et un rôle standard pour contrôler les données existantes, les écritures, le téléversement/téléchargement de fichiers et les permissions clés avant de fusionner et de déployer.
4. **Sauvegarder avant de déployer** : revenir à une ancienne version du code n'annule pas les migrations déjà exécutées en base. Sauvegardez systématiquement votre base de données, les fichiers téléversés et `config.yml` (y compris `secrets.keys`) avant toute mise à jour en production.

## Référence de mise à niveau manuelle

Si vous préférez effectuer la mise à niveau sans agent de code ou consulter les commandes sous-jacentes, dépliez le résumé ci-dessous ou lisez le guide complet dans [Développer › Mises à niveau de modèle et contrôles de compatibilité](../../develop/app/build.md#mises-à-niveau-de-modèle-et-contrôles-de-compatibilité).

<details>
<summary>Étapes de mise à niveau manuelle (cliquer pour déplier)</summary>

1. **Vérifier la version de référence et la version cible** : lisez `nocobase.templatePackage` et `nocobase.defaultTemplateVersion` dans `package.json`, puis consultez la dernière version avec `npm view <template-package>@latest version` (ajoutez `--@nocobase:registry=https://pkg-v3.nocobase.com/` pour les éditions commerciales).
2. **Fusion à trois voies sur une nouvelle branche** : créez une branche Git dédiée, comparez le modèle de référence et le modèle cible, puis fusionnez les évolutions amont tout en préservant votre code métier, vos routes, vos menus et votre `config.yml`. Évitez de monter aveuglément tous les paquets `@nocobase/*` d'un coup, et ne modifiez jamais des migrations déjà appliquées.
3. **Installer les dépendances, contrôler les unités éjectées et simuler les migrations** :
   ```bash
   pnpm install && pnpm dedupe
   pnpm nocobase skills sync
   pnpm nocobase plugin eject --status
   pnpm nocobase db apply --dry-run --json
   pnpm nocobase db repair --dry-run --json
   ```
4. **Valider et mettre à jour la référence** : appliquez les migrations en préproduction, exécutez `pnpm check` jusqu'à obtenir un résultat vert, mettez à jour `nocobase.defaultTemplateVersion` dans `package.json`, puis déployez selon votre procédure habituelle de production.

</details>

## Documentation associée

- Compiler et déployer de nouvelles releases : [Vue d'ensemble du déploiement en production](deployment/overview.md)
- Activer ou mettre à jour des plugins individuellement : [Plugins](../foundation/plugins.md)
- Contrôler `config.yml` et les réglages dynamiques : [Configuration de l'application](configuration.md)
- Guide complet de mise à niveau pour développeurs : [Développer › Mises à niveau de modèle et contrôles de compatibilité](../../develop/app/build.md#mises-à-niveau-de-modèle-et-contrôles-de-compatibilité)
