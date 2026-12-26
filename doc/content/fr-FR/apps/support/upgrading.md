---
title: "Mise à niveau"
description: "Après avoir personnalisé NocoSupport, comment fusionner ses nouvelles versions, mettre à niveau la plateforme NocoBase, et quels fichiers et données conserver lors de la mise à niveau."
---

Une fois NocoSupport personnalisé, votre code et le dépôt officiel NocoSupport (appelé ci-dessous « upstream ») évoluent séparément. Cette page explique comment fusionner les nouvelles versions upstream tout en conservant vos propres modifications. Pour déployer uniquement un nouveau build, consultez [Déploiement](../../core/deployment/choose-a-deployment-method.md).

**Mettre à niveau une installation Docker**

Si vous avez installé NocoSupport avec Docker sans modifier son code, consultez [Mise à niveau](docker.md#upgrade) sur la page Déployer avec Docker.

**Versions et tags**

Chaque version de NocoSupport est étiquetée dans le dépôt sous la forme `v1.0.0-beta.N` ; vous pouvez les consulter sur la [page des tags GitHub](https://github.com/nocobase/NocoSupport/tags). Nous recommandons de fusionner la version correspondant à un tag plutôt qu'un commit arbitraire sur la branche `main`.

**Mettre à niveau la plateforme NocoBase**

Chaque version de NocoSupport repose sur une version du modèle d'application NocoBase, consignée dans `nocobase.defaultTemplateVersion` dans `package.json`, indépendamment du numéro de version propre à NocoSupport. Lorsque vous fusionnez une nouvelle version upstream, la plateforme est mise à niveau en même temps ; c'est la méthode recommandée.

Si vous avez besoin en urgence d'un correctif présent dans une version plus récente de NocoBase avant qu'upstream ne soit mis à niveau, vous pouvez effectuer la mise à niveau vous-même au préalable ; consultez [Mettre à niveau NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). Si vous confiez l'opération à un agent de code, dites-lui simplement « upgrade NocoBase ». Lorsque vous fusionnerez upstream par la suite :

- `package.json`, `pnpm-lock.yaml` et le code du framework (`client/routing/`, `client/layouts/`, etc.) peuvent présenter des conflits. Pour les versions de dépendances et `defaultTemplateVersion`, conservez la version la plus élevée des deux côtés, puis régénérez le fichier lock avec `pnpm install`.
- Après la mise à niveau, en plus des vérifications habituelles, assurez-vous que l'envoi et la réception d'e-mails, les canaux de messagerie, l'Agent, le calcul des SLA et les notifications fonctionnent correctement, puis exécutez `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`.

**Fusionner une nouvelle version upstream**

1. **Sauvegarder** : sauvegardez la base de données et le dossier `storage/`.
2. **Ajouter le dépôt upstream** (une seule fois) :

   ```bash
   git remote add upstream https://github.com/nocobase/NocoSupport.git
   ```

3. **Fusionner sur une nouvelle branche** :

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocosupport
   git merge v1.0.0-beta.N
   ```

4. **Résoudre les conflits** : pour chaque fichier en conflit, identifiez ce qu'upstream a modifié et ce que vous avez modifié, puis préservez l'intention des deux côtés ; n'écrasez pas simplement un côté par l'autre. Vous pouvez confier cette étape à un agent de code en lui indiquant où portent vos personnalisations.
5. **Installer les dépendances et appliquer les migrations** :

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Vérifier** : exécutez `pnpm typecheck` et `pnpm test`, puis démarrez l'application et vérifiez que la connexion, les pages et champs que vous avez personnalisés ainsi que les nouveautés de la version fonctionnent. Idéalement, démarrez-la une fois sur une copie de votre base de production, et pas uniquement sur une base vierge.
7. Une fois tout validé, fusionnez la branche dans votre branche principale et déployez comme d'habitude.

Pour faciliter les fusions ultérieures :

- Placez vos personnalisations dans de nouveaux fichiers autant que possible, et modifiez le moins possible les gros fichiers upstream.
- Expliquez la raison de chaque modification afin de savoir plus tard comment résoudre les conflits.
- Ne modifiez pas le code pour des ajustements réalisables dans l'interface ; consultez [Personnalisation](customization.md).

**Points de vigilance concernant les migrations**

- **Ne modifiez pas les migrations upstream** : les migrations déjà fusionnées font partie de l'historique, et les modifier provoque des erreurs de somme de contrôle.
- **Donnez un nom distinct à vos migrations** : l'horodatage dans le nom de fichier doit différer de ceux d'upstream, et le nom doit indiquer qu'il s'agit d'un ajout de votre part, afin d'éviter toute collision.
- **Avertissements de somme de contrôle** : upstream révise occasionnellement une migration déjà publiée. Si, après une mise à niveau, le démarrage signale une incohérence de somme de contrôle, exécutez `pnpm nocobase db repair` dans un terminal.
- **Champs supprimés ou renommés** : lorsque des autorisations de rôle enregistrées font référence à un champ qui n'existe plus, l'application ne peut pas démarrer ; toute modification de ce type doit donc s'accompagner d'une migration mettant à jour les autorisations.

- **Validations issues de la v1.0.0-beta.96 ou antérieure** : les validations reposent désormais sur le plugin approvals de NocoBase. La mise à niveau supprime les anciens enregistrements de validation sans les convertir : sauvegardez donc la base de données et exportez d'abord tout ce que vous devez conserver.

**Personnalisations enregistrées en base de données**

Les ajustements suivants sont enregistrés en base de données. Ils ne nécessitent aucune fusion lors d'une mise à niveau et sont conservés tels quels :

- Le catalogue de services, les tags, les règles d'attribution et les règles **Ticket push** ;
- Les règles de tickets, comme le délai de réouverture ;
- Le nom, le logo et les autres paramètres d'**Appearance** ;
- La connexion et les paramètres de chaque canal, y compris les accusés de réception que vous avez modifiés ;
- Les rôles, les permissions et les utilisateurs ;
- Les paramètres de la page Agent : interrupteurs, modèle, langue de travail, contexte et niveau de chaque capacité, ainsi que les services de modèles ;
- Les skills modifiés dans l'interface.

Un skill intégré que vous avez modifié n'est plus mis à jour automatiquement lors des mises à niveau. Pour profiter du nouveau contenu upstream, comparez-le dans **System settings › AI › Skills** avec `ai/skills/<name>/SKILL.md` dans le dépôt et fusionnez manuellement. Les textes d'accusé de réception que vous n'avez pas modifiés sont mis à jour avec le texte de la nouvelle version.

**Fichiers à conserver lors de la mise à niveau**

Lorsque vous mettez le code à niveau, les éléments suivants ne figurent pas dans le dépôt et doivent être conservés tels quels :

- **`config.yml`** : son champ `secrets.keys` chiffre les clés de modèles, mots de passe de boîtes mail et identifiants de plateformes enregistrés. Si ces clés changent, les identifiants ne peuvent plus être déchiffrés et doivent être saisis à nouveau.
- **Variables d'environnement** : telles que `SECRETS_KEYS`, les paramètres de connexion à la base `DB_*`, ainsi que `APP_BASE_PATH` et `APP_PUBLIC_ORIGIN`.
- **Le dossier `storage/`** : la base SQLite par défaut `storage/database.sqlite` ainsi que les pièces jointes téléversées.

Un paquet de déploiement compilé n'inclut ni la configuration, ni la base de données, ni les fichiers téléversés : conservez-les également lorsque vous déployez une nouvelle version.
