---
title: Skills de plugin
metaDescription: "Rédigez et synchronisez les Skills d'intégration de plugin dans skills/ pour les agents des applications hôtes, tout en maintenant les conventions de développement et de vérification au niveau source dans le fichier AGENTS.md à la racine du plugin."
---

Un plugin NocoBase 3 peut inclure deux types de consignes destinées aux agents, visant des publics et des responsabilités différents :

| Fichier | Public | Contenu essentiel | Synchronisé par `skills sync` ? |
| --- | --- | --- | --- |
| `<plugin>/skills/<skill>/SKILL.md` | Agents de l'application hôte qui utilisent le plugin | Entrées publiques, prérequis, étapes d'intégration, permissions et méthodes de vérification | Oui (synchronisé dans `<app>/.agents/skills/<skill>/`) |
| `<plugin>/AGENTS.md` (et `CLAUDE.md`) | Développeurs et agents qui maintiennent le code source du plugin | Organisation interne des modules, modifications couplées, contrats de compatibilité et commandes de contrôle | Non (reste à la racine du plugin) |

Une Skill de plugin explique uniquement comment utiliser le contrat public du plugin. Elle **n'implémente aucune logique d'exécution** et **n'enregistre pas automatiquement** les points d'entrée client, serveur ou CLI. Séparer les instructions d'intégration consommateur dans `skills/` et les contraintes de maintenance du code source dans `AGENTS.md` garde les deux documents ciblés et concis.

## Rédiger des Skills de plugin (`skills/`)

### Quand en écrire une et règles de nommage liées au paquet propriétaire

Fournissez une Skill de plugin lorsque les agents applicatifs ont besoin d'appeler les API publiques du plugin, de composer des composants ou hooks exportés, de résoudre un `ServiceToken`, d'exécuter des commandes CLI ou de diagnostiquer sa configuration. Un plugin qui ne contient qu'une simple page autonome sans étape d'intégration supplémentaire n'en a pas besoin.

Lors de la création d'un nouveau plugin, passez `--with skills` pour générer un brouillon et remplacez-le par des capacités réelles et vérifiées avant d'enregistrer le plugin. Pour un plugin existant, créez directement un répertoire `skills/` :

```text
packages/app-plugin-notice-cli/
├── cli/
├── skills/
│   └── acme-app-plugin-notice-cli/
│       └── SKILL.md
└── package.json
```

Le nom du répertoire de la Skill doit correspondre au champ `name` du frontmatter et suivre strictement le préfixe du paquet propriétaire (en minuscules kebab-case) :

- `@nocobase/app-plugin-notice-cli` correspond au préfixe `nocobase-app-plugin-notice-cli`.
- Conservez les scopes personnalisés dans le préfixe : `@acme/app-plugin-notice-cli` correspond à `acme-app-plugin-notice-cli` et ne doit pas revendiquer le préfixe `nocobase-*`.
- En cas de découpage en plusieurs Skills, découpez par **tâches indépendantes de l'hôte** (et non selon les répertoires `client/` ou `server/`) et ajoutez un suffixe de tâche après le préfixe propriétaire (par exemple `acme-app-plugin-audit-diagnostics`).
- Ne revendiquez jamais le préfixe d'un autre paquet ni le nom réservé `nocobase-app-plugin-development`.

Vérifiez que le tableau `files` du `package.json` du plugin inclut à la fois `dist` et `skills` afin que les Skills soient livrées dans le paquet publié :

```json
{
  "files": ["dist", "skills"]
}
```

### Structurer `SKILL.md` autour des tâches de l'application hôte

Organisez le contenu autour des tâches concrètes que les agents applicatifs auront à accomplir :

- Indiquez des conditions de déclenchement précises et des exclusions explicites dans `description`.
- Gardez `SKILL.md` court et directement exploitable, en ne couvrant que les prérequis, les étapes d'intégration les plus courtes, les frontières de permissions et de propriété, ainsi que des critères d'acceptation observables. Déplacez les tableaux de paramètres volumineux ou les guides de dépannage dans des fichiers directement liés au sein d'un répertoire frère `references/`.
- Le tableau ci-dessous résume les limites à énoncer clairement lors de la rédaction d'une Skill :

| Ce qu'il faut indiquer clairement | Ce qu'il ne faut jamais demander aux agents applicatifs |
| --- | --- |
| Sous-chemins publics exportés, `ServiceToken` d'origine, chemins API, commandes CLI et ressources de l'UI Library | Importer des fichiers sources privés du plugin ou des chemins profonds non exportés |
| Identité d'authentification, permissions de ressources et d'actions, portées de données et frontières des endpoints publics | Considérer le masquage d'un bouton frontend comme un contrôle de permission côté serveur |
| Prérequis fournis par l'application (tables métier, sections de configuration, attributions de rôles, enregistrement explicite du plugin) | Supposer qu'un plugin est enregistré et actif simplement parce que la dépendance est installée |
| Codes d'erreur stables, champs de sortie, exigences d'idempotence et méthodes de vérification observables | Remplacer une véritable vérification comportementale par `plugin inspect` |
| Décrire uniquement les capacités actuellement implémentées et les objectifs explicitement exclus | Documenter dans la Skill des interfaces prévues ou non encore implémentées |

Signalez directement les frontières propices aux malentendus : par exemple, le simple fait d'importer un composant client public n'exige pas d'ajouter le plugin dans `client/plugins.ts` (enregistrez-le uniquement lorsque `./client` fournit une fabrique de plugin d'exécution), et les consommateurs serveur doivent importer le `ServiceToken` d'origine exporté par le fournisseur plutôt que d'en recréer un avec la même chaîne.

Exemple minimal de `SKILL.md` :

````markdown
---
name: acme-app-plugin-notice-cli
description: Preview notice text with the installed notice-cli plugin when checking whitespace or character counts. Does not save, publish, or send notices.
---

# Preview notice text

Work from the target App root using the plugin's public CLI; do not import private source files.

- **Prerequisites**: `@acme/app-plugin-notice-cli` is installed and its `./cli` entry is registered in `cli/plugins.ts`.
- **Command**: run `pnpm nocobase notice-cli preview --text "Hello" --json`.
- **Contract**: trims surrounding whitespace, accepts 1-200 UTF-16 code units, and returns `ok: true`, `result.text`, and `result.length` (Unicode code points). Blank or oversized text exits nonzero with `error.code: "INVALID_TEXT"`.
- **Scope**: read-only preview; does not persist, publish, or send notices.
````

### Synchroniser et vérifier les Skills de plugin

L'exécution de `pnpm nocobase plugin register` dans l'application cible synchronise automatiquement par défaut les Skills embarquées du plugin (sauf si `--no-skills` est passé). Vous pouvez également synchroniser manuellement à tout moment depuis la racine de l'application :

```bash
# Synchroniser les Skills de toutes les dépendances @nocobase/* déclarées directement et de tous les plugins enregistrés
pnpm nocobase skills sync

# Synchroniser uniquement un paquet installé spécifique
pnpm nocobase skills sync --package @acme/app-plugin-notice-cli
```

Gardez à l'esprit les frontières de propriété du répertoire `.agents/` côté application (conformes au `.gitignore` du modèle) :

- **`.agents/skills/`, `.claude/skills/` et `.agents/.skills-sync.json`** sont des sorties générées par la synchronisation et déjà listées dans `.gitignore`. Ne modifiez jamais directement les copies synchronisées. Une synchronisation complète nettoie automatiquement les Skills obsolètes des paquets désinstallés tout en préservant les Skills propres à l'application qui n'utilisent pas le préfixe `nocobase-`.
- **`.agents/rules/`** appartient à l'application, est suivi sous Git et n'est jamais écrasé par `skills sync`.

Après synchronisation, vérifiez trois points :

1. Confirmez que `<app>/.agents/skills/<skill>/SKILL.md` est synchronisé et que l'archive produite par `pnpm --filter <plugin> pack` inclut bien `skills/`.
2. Suivez la Skill de bout en bout dans l'application cible, tant sur le parcours nominal d'intégration que sur les parcours d'erreur, en vérifiant que les commandes, entrées, permissions et sorties correspondent exactement à l'implémentation.
3. Dès que des exports publics, commandes, entrées, permissions ou étapes de vérification évoluent, mettez à jour `skills/` dans la même modification.

## Maintenir les consignes de développement du plugin (`AGENTS.md`)

`@nocobase/create-plugin` génère `AGENTS.md` et `CLAUDE.md` à la racine du plugin (`CLAUDE.md` référence simplement `@AGENTS.md` afin de préserver une source unique de vérité). Concentrez `AGENTS.md` sur les conventions propres au plugin qu'un agent ne peut pas déduire directement des noms de répertoires, sans dupliquer le guide général de développement de plugins :

| Sujet | Détails clés à documenter |
| --- | --- |
| Responsabilités et propriété | Ce que possède ce plugin, et quelles tables, permissions ou workflows appartiennent à l'application hôte ou à d'autres plugins |
| Points d'entrée clés et modifications couplées | Chemins des modules principaux, ainsi que les exports, tests, README et Skills à mettre à jour conjointement lors d'un changement de comportement |
| Contrats de compatibilité | Chemins d'exports consommés en externe, chemins API, `operationId`, arguments CLI, codes d'erreur et `ServiceToken` |
| Commandes de vérification | Scripts de paquet effectivement exécutés depuis la racine de l'application (tels que `pnpm --filter <pkg> check`) et étapes de validation sur l'hôte |
| Contraintes particulières | Détails faciles à manquer (comme les règles de comptage de caractères, les contraintes de migration ou l'ordre de libération des ressources à l'arrêt) |

Dès qu'un contrat public change, mettez à jour ensemble `AGENTS.md`, `README.md`, les tests et `skills/`, et supprimez rapidement les notes de dépannage temporaires.

## Documentation associée

- Arborescence d'un plugin, manifeste de paquet et entrées publiques : [Structure d'un plugin](../start/plugin-structure.md)
- Tests de plugin et empaquetage pour la publication : [Tests](testing.md), [Build et publication](build-and-publish.md)
