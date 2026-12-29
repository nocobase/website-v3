---
title: Mise à niveau et fusion upstream
description: Après avoir personnalisé NocoReach, fusionnez ses nouvelles versions, résolvez les conflits et sachez quels fichiers et données conserver lors d’une mise à niveau.
---

Une fois NocoReach personnalisé, votre code et le dépôt officiel de NocoReach (« upstream » ci-dessous) évoluent séparément. Suivez ces étapes pour fusionner une nouvelle version upstream en gardant vos propres modifications.

Pour un système installé avec Docker dont vous n’avez pas modifié le code, consultez [Mettre à niveau](docker.md#upgrade) dans Déployer avec Docker.

## Versions et tags

Chaque version de NocoReach porte dans le dépôt un tag `v1.0.0-beta.N` ; consultez la [page des tags sur GitHub](https://github.com/nocobase/NocoReach/tags). `CHANGELOG.md` répertorie les changements de chacune. Fusionnez la version d’un tag plutôt qu’un commit quelconque de la branche `main`.

Chaque version repose sur une version du modèle d’application NocoBase, indiquée par `nocobase.defaultTemplateVersion` dans `package.json`. Fusionner une nouvelle version upstream met donc aussi NocoBase à niveau. Pour mettre à niveau NocoBase seul, consultez [Mise à niveau des versions](../../manual/operations/upgrade.md).

## Fusionner une nouvelle version

1. **Sauvegardez** la base de données, `config.yml` et le répertoire `storage/`.
2. **Ajoutez le dépôt upstream** (une seule fois) :

   ```bash
   git remote add upstream https://github.com/nocobase/NocoReach.git
   ```

3. **Fusionnez sur une nouvelle branche** :

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoreach
   git merge v1.0.0-beta.N
   ```

4. **Résolvez les conflits** ; voir ci-dessous.
5. **Installez les dépendances et exécutez les migrations** :

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Vérifiez** : exécutez `pnpm typecheck` et `pnpm test`, puis démarrez l’application et assurez-vous que la connexion, la synchronisation des données, l’analyse quotidienne, l’exécution des tâches et vos personnalisations fonctionnent.
7. Lorsque tout est correct, fusionnez dans votre branche principale et [déployez](../../manual/operations/deployment/overview.md) comme d’habitude.

Conservez ces éléments lors d’une mise à niveau, car ils ne sont pas dans le dépôt :

- **`config.yml`** et les variables d’environnement : `secrets.keys` chiffre les clés de modèles, l’autorisation Google et les identifiants des sources de données ; s’il change, ils deviennent illisibles ;
- **Le répertoire `storage/`** : la base SQLite par défaut et les fichiers importés.

Les règles, procédures, compétences, rôles et connaissances du projet modifiés dans l’interface sont stockés dans la base de données et conservés lors des mises à niveau.

## Résoudre les conflits

Pour chaque fichier en conflit, déterminez d’abord ce qu’upstream a changé et ce que vous avez changé, puis gardez l’intention des deux côtés ; ne remplacez pas simplement l’un par l’autre. Vous pouvez confier cette étape à un agent de code en lui indiquant ce que vous avez personnalisé.

- **Dépendances** : prenez la plus récente des deux versions dans `package.json`, et régénérez le fichier de verrouillage avec `pnpm install`.
- **Migrations** : ne modifiez pas celles d’upstream. Donnez aux vôtres des horodatages différents et des noms qui permettent de les reconnaître. Si une différence de somme de contrôle est signalée après une mise à niveau, exécutez d’abord `pnpm nocobase db repair --dry-run` pour voir ce qui serait changé.
- **Traductions** : lorsque les deux côtés ont ajouté des textes, gardez les entrées des deux.

Écrivez autant que possible vos personnalisations dans de nouveaux fichiers, modifiez le moins possible les gros fichiers d’upstream et notez la raison là où vous intervenez. Les fusions suivantes en seront facilitées.
