---
title: "Mise à niveau et fusion upstream"
description: "Après avoir personnalisé NocoCRM, comment fusionner une nouvelle version, gérer les conflits de migrations et quels fichiers et données conserver lors d'une mise à niveau."
---

Dès que vous personnalisez NocoCRM, votre code et le dépôt officiel NocoCRM (désigné ci-dessous par *upstream*) évoluent séparément. Cette page explique comment fusionner une nouvelle version upstream tout en préservant vos propres modifications.

## Versions et tags

Chaque version de NocoCRM est étiquetée dans le dépôt sous la forme `v1.0.0-beta.N` ; consultez la [page des tags sur GitHub](https://github.com/nocobase/NocoCRM/tags). Fusionnez toujours la version d'un tag plutôt qu'un commit arbitraire sur la branche `main`.

## Mettre à niveau une installation Docker

Si vous avez installé NocoCRM avec Docker sans modifier son code, consultez [Mettre à niveau](docker.md#upgrade) sur la page Déployer avec Docker.

## Mettre à niveau le socle NocoBase

Chaque version de NocoCRM repose sur une version du modèle d'application NocoBase, consignée dans `nocobase.defaultTemplateVersion` dans `package.json`. Ce numéro est distinct de la version propre à NocoCRM. La fusion d'une nouvelle version upstream met à niveau le socle en même temps : c'est la méthode recommandée.

Si vous avez un besoin urgent d'un correctif issu d'une version plus récente de NocoBase avant qu'upstream ne soit mis à jour, vous pouvez effectuer la mise à niveau vous-même ; consultez [Mettre à niveau NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). Si vous confiez l'opération à un agent de code, dites-lui simplement « upgrade NocoBase ». Lorsque vous fusionnerez ensuite upstream :

- `package.json`, `pnpm-lock.yaml` et le code du framework (`client/routing/`, `client/layouts/`, etc.) peuvent entrer en conflit. Conservez la version la plus élevée des deux côtés pour les dépendances et `defaultTemplateVersion`, puis régénérez le lockfile avec `pnpm install`.
- Après la mise à niveau, en plus des vérifications habituelles, assurez-vous que les Agents, la messagerie, les validations et les notifications fonctionnent correctement, et exécutez `pnpm exec vitest run tests/logic/authorization-assignment-safety.test.ts`.

## Fusionner une nouvelle version upstream

1. **Sauvegarder** : sauvegardez la base de données ainsi que le répertoire `storage/`.
2. **Ajouter le dépôt upstream** (une seule fois) :

   ```bash
   git remote add upstream https://github.com/nocobase/NocoCRM.git
   ```

3. **Fusionner sur une nouvelle branche** :

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nococrm
   git merge v1.0.0-beta.N
   ```

4. **Résoudre les conflits** : pour chaque fichier en conflit, identifiez ce qu'upstream a modifié et ce que vous avez modifié, et préservez l'intention des deux côtés au lieu d'écraser purement et simplement l'un par l'autre. Vous pouvez confier cette étape à un agent de code en lui précisant l'objet de vos personnalisations.
5. **Installer les dépendances et exécuter les migrations** :

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Vérifier** : lancez `pnpm typecheck` et `pnpm test`, puis démarrez l'application pour confirmer que la connexion, les pages et champs personnalisés ainsi que les nouveautés de la version fonctionnent correctement.
7. Une fois tout validé, fusionnez la branche dans votre branche principale et [déployez](../../core/deployment/choose-a-deployment-method.md) comme à votre habitude.

Pour faciliter les fusions ultérieures :

- Placez vos personnalisations dans de nouveaux fichiers autant que possible, et limitez au minimum les retouches dans les gros fichiers d'upstream.
- Documentez la raison de chaque modification afin de pouvoir arbitrer plus facilement en cas de conflit ultérieur.
- Ne modifiez pas le code pour ce qui peut être ajusté dans l'interface ; voir ci-dessous.

## Points de vigilance concernant les migrations

- **Ne modifiez pas les migrations d'upstream** : une migration fusionnée fait partie de l'historique, et la modifier provoque une erreur de somme de contrôle (checksum).
- **Donnez des noms distincts à vos migrations** : utilisez des horodatages différents de ceux d'upstream et des noms reflétant vos ajouts pour éviter tout conflit de nommage.
- **Avertissements de somme de contrôle** : upstream révise occasionnellement une migration déjà publiée, par exemple pour améliorer la compatibilité avec PostgreSQL ou MySQL. Si le démarrage signale une incompatibilité de checksum après une mise à niveau, exécutez `pnpm nocobase db repair` dans un terminal ; ajoutez d'abord `--dry-run` pour voir ce qui sera modifié.
- **Le flux de validation** : si vous avez modifié `approvals/deal/` et qu'upstream l'a également fait, comparez les deux flux manuellement lors de la fusion. Après la mise à niveau, un administrateur active la nouvelle version dans **System settings › Approvals**.

## Personnalisations stockées en base de données

Les réglages suivants sont enregistrés en base de données. Ils ne nécessitent aucune fusion lors d'une mise à niveau et sont conservés tels quels :

- les paramètres métier, champs personnalisés, rôles et jeux de permissions dans **System settings** ;
- les consignes métier, ainsi que les modèles, instructions et interrupteurs des Agents en arrière-plan ;
- les skills modifiés dans l'interface.

Un skill intégré que vous avez modifié n'est plus mis à jour par les mises à niveau. Pour reprendre le nouveau contenu d'upstream, comparez-le dans **System settings › AI › Skills** avec `ai/skills/<name>/SKILL.md` dans le dépôt et fusionnez manuellement.

## Fichiers à conserver lors d'une mise à niveau

Lorsque vous mettez à niveau le code, les éléments suivants ne figurent pas dans le dépôt et doivent être conservés intacts :

- **`config.yml`** : ses clés `secrets.keys` chiffrent les clés de modèles enregistrées, les clés API, les identifiants de boîtes mail et les jetons WhatsApp. Si vous modifiez ces clés, ces identifiants ne pourront plus être déchiffrés.
- **Variables d'environnement** : telles que `SECRETS_KEYS`, les paramètres de connexion à la base de données `DB_*`, ainsi que `APP_BASE_PATH` et `APP_PUBLIC_ORIGIN`.
- **Le répertoire `storage/`** : la base de données SQLite par défaut `storage/crm.sqlite` ainsi que les pièces jointes téléversées.

Le paquet de déploiement compilé ne contient ni configuration, ni base de données, ni fichiers téléversés : veillez également à les conserver lorsque vous déployez une nouvelle version.
