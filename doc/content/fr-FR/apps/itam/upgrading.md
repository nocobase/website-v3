---
title: "Mise à niveau"
description: "Après avoir personnalisé NocoITAM, découvrez comment fusionner une nouvelle version, mettre à niveau le socle NocoBase et identifier les fichiers et données à conserver."
---

Une fois que vous avez personnalisé NocoITAM, votre code et le dépôt officiel NocoITAM (désigné ci-dessous par « upstream ») évoluent séparément. Cette page explique comment fusionner une nouvelle version upstream tout en conservant vos propres modifications. Pour déployer simplement un nouveau build, consultez [Déploiement](../../core/deployment/choose-a-deployment-method.md).

**Versions et tags**

Chaque version de NocoITAM est taguée dans le dépôt sous la forme `v1.0.0-beta.N` ; consultez la [page des tags sur GitHub](https://github.com/nocobase/NocoITAM/tags). Fusionnez la version correspondant à un tag plutôt qu’un commit arbitraire de la branche `main`.

**Mettre à niveau une installation Docker**

Si vous avez installé NocoITAM avec Docker et n’avez pas modifié son code, consultez [Mise à niveau](docker.md#upgrade) sur la page Déployer avec Docker.

**Mettre à niveau le socle NocoBase**

Chaque version de NocoITAM repose sur une version précise du modèle d’application NocoBase, consignée sous `nocobase.defaultTemplateVersion` dans `package.json`. Elle est distincte du numéro de version de NocoITAM. Fusionner une nouvelle version upstream met à niveau le socle applicatif en même temps : c’est la méthode recommandée.

Si vous avez besoin de toute urgence d’un correctif issu d’une version plus récente de NocoBase sans attendre la mise à niveau upstream, vous pouvez effectuer la mise à niveau vous-même au préalable ; consultez [Mettre à niveau NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). Si vous confiez l’opération à un agent de code, demandez-lui simplement « upgrade NocoBase ». Lorsque vous fusionnerez ensuite upstream :

- Des conflits peuvent survenir dans `package.json`, `pnpm-lock.yaml` et le code du framework (`client/routing/`, `client/layouts/`, etc.). Retenez la version la plus élevée des deux côtés pour les dépendances et `defaultTemplateVersion`, puis régénérez le lockfile avec `pnpm install`.
- Après la mise à niveau, outre les vérifications habituelles, assurez-vous qu’Asset Steward, la synchronisation MDM, les validations et les notifications fonctionnent, puis exécutez `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`.

**Fusionner une nouvelle version upstream**

1. **Sauvegarder** : sauvegardez la base de données ainsi que le dossier `storage/`.
2. **Ajouter le dépôt upstream** (une seule fois) :

   ```bash
   git remote add upstream https://github.com/nocobase/NocoITAM.git
   ```

3. **Fusionner dans une nouvelle branche** :

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoitam
   git merge v1.0.0-beta.N
   ```

4. **Résoudre les conflits** : pour chaque fichier en conflit, identifiez ce qu’upstream a modifié et ce que vous avez modifié, puis conservez l’intention des deux parties ; n’écrasez pas simplement un côté par l’autre. Vous pouvez confier cette étape à un agent de code en lui précisant où portent vos personnalisations.
5. **Installer les dépendances et exécuter les migrations** :

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Vérifier** : exécutez `pnpm typecheck` et `pnpm test`, puis démarrez l’application et vérifiez que la connexion, les pages et champs personnalisés ainsi que les nouveautés de la version fonctionnent correctement. Idéalement, démarrez-la une fois sur une copie de votre base de production, et pas uniquement sur une base vierge.
7. Une fois tout validé, fusionnez la branche dans votre branche principale et déployez comme d’habitude.

Pour faciliter les fusions ultérieures :

- Placez autant que possible vos personnalisations dans de nouveaux fichiers et modifiez le moins possible les fichiers volumineux d’upstream.
- Documentez la raison de chaque modification afin de savoir plus tard comment résoudre un conflit.
- Ne modifiez pas le code pour des réglages réalisables dans l’interface ; consultez [Personnalisation](customization.md).

**Points d’attention concernant les migrations**

- **Ne modifiez pas les migrations upstream** : une migration fusionnée fait partie de l’historique, et la modifier provoque une erreur de somme de contrôle (checksum).
- **Donnez à vos migrations des noms de fichiers distincts** : l’horodatage du nom de fichier doit différer de celui d’upstream, et le nom doit clairement indiquer qu’il s’agit d’un ajout de votre part pour éviter toute collision.
- **Avertissements de somme de contrôle** : il arrive occasionnellement qu’upstream révise une migration déjà publiée. Si une erreur de somme de contrôle apparaît au démarrage après une mise à niveau, exécutez `pnpm nocobase db repair` dans un terminal.
- **Les flux sont figés par version** : si vous avez ajouté une version de flux pour les équipements, bons de commande, réparations, audits ou mises au rebut et qu’upstream en a également ajouté une, comparez manuellement les deux définitions lors de la fusion.
- **Les nouvelles versions des flux de validation s’activent manuellement** : lorsqu’upstream met à jour un flux dans `approvals/`, un administrateur doit activer la nouvelle version dans **System settings › Approvals** après la mise à niveau.
- **Champs supprimés ou renommés** : l’application ne peut pas démarrer si une autorisation de rôle enregistrée fait référence à un champ inexistant ; ce type de changement doit donc s’accompagner d’une migration mettant à jour les autorisations.

**Personnalisations enregistrées en base de données**

Les réglages suivants sont stockés en base de données. Ils ne nécessitent aucune fusion lors d’une mise à niveau et sont conservés tels quels :

- Paramètres métier : paramètres généraux, périmètre des valideurs, seuils de rappel, règles de numérotation, ainsi que connexions MDM et règles de revue ;
- Paramètres de tableau propres à chaque utilisateur et paramètres de tableau par défaut pour tous ;
- Rôles, permissions et utilisateurs ;
- Consignes métier, interrupteurs des agents, modèles, skills et instructions configurés sur la page **Agents**, ainsi que les services de modèles ;
- Données de référence telles que les champs étendus des catégories et les dotations standard d’intégration ;
- Skills modifiés dans l’interface.

Un skill intégré que vous avez modifié n’est plus mis à jour lors des mises à niveau. Pour reprendre le nouveau contenu upstream, comparez-le dans **System settings › AI › Skills** avec `ai/skills/<name>/SKILL.md` dans le dépôt et fusionnez-le manuellement.

**Fichiers à conserver lors d’une mise à niveau**

Ces éléments ne figurent pas dans le dépôt ; conservez-les intacts lors d’une mise à niveau du code :

- **`config.yml`** : sa clé `secrets.keys` chiffre les clés de modèles enregistrées et les secrets client MDM. Si ces clés changent, les identifiants ne peuvent plus être déchiffrés et doivent être saisis à nouveau.
- **Variables d’environnement** : notamment `SECRETS_KEYS`, les variables de connexion à la base de données `DB_*`, ainsi que `APP_BASE_PATH` et `APP_PUBLIC_ORIGIN`.
- **Le dossier `storage/`** : la base de données SQLite par défaut `storage/itam.sqlite`, ainsi que les pièces jointes et photos de modèles téléversées.

Un paquet de déploiement compilé n’inclut ni la configuration, ni la base de données, ni les fichiers téléversés : conservez-les également lorsque vous déployez une nouvelle version.
