---
title: Utiliser Studio depuis un agent de code local
metaDescription: Connectez Claude Code, Codex, OpenCode ou un autre agent de code local à NocoBase Studio via nb-studio pour consulter les tâches, soumettre des demandes et suivre la livraison en langage naturel.
---

Si vous préférez travailler dans un **agent de code installé sur votre propre poste** (comme Claude Code, Codex, OpenCode ou Pi en local), vous pouvez le connecter au NocoBase Studio de votre équipe grâce à la CLI `nb-studio`. Une fois connecté, vous restez dans votre conversation locale pour consulter les tâches en attente, transformer des documents locaux en demandes Studio, diagnostiquer des blocages ou publier des réponses en langage naturel — tandis que le développement, les contrôles automatisés et les revues inter-modèles continuent de s'exécuter sur les runtimes partagés de votre équipe.

Si vous êtes administrateur et souhaitez déployer des runners, inspecter des clusters, analyser des journaux et administrer Studio depuis votre agent de code local, consultez [Exploiter Studio avec un agent local](../admin/local-agent-ops.md).

## Prérequis

- **Node.js 24+** et **npm** installés localement.
- Au moins un agent de code local installé et connecté.
- Un accès réseau à l'URL Studio de votre équipe et un compte Studio actif.

## Se connecter en une étape

1. Connectez-vous à Studio, ouvrez le menu de votre avatar en haut à droite et sélectionnez **Use Studio in your agent**.
2. Copiez le prompt de configuration généré et collez-le directement dans votre agent de code local.
3. L'agent télécharge la version correspondante de la CLI `nb-studio` depuis votre instance Studio et affiche une URL d'autorisation. Ouvrez ce lien dans votre navigateur pour confirmer la connexion (laissez la commande tourner dans le terminal jusqu'à la fin de l'autorisation).
4. Une fois l'autorisation confirmée, l'agent vérifie votre identité et installe automatiquement le Skill officiel `nb-studio-cli`.

![Copiez les instructions de configuration Studio dans votre agent de code local](https://static-docs.nocobase.com/v3/studio/local-agent-connect-en-20261225.webp)

> [!NOTE] Expiration du lien et permissions
> Le lien de téléchargement figurant dans le prompt de configuration expire au bout de 30 minutes ; générez-en un nouveau depuis le menu avatar s'il a expiré. Les identifiants de connexion sont stockés dans le trousseau de votre système d'exploitation et jamais en clair dans un fichier. `nb-studio` applique strictement les permissions de votre compte personnel et ne peut pas accéder aux projets non autorisés.

## Usages quotidiens en langage naturel

Une fois la connexion établie, inutile de mémoriser les options de la CLI — adressez-vous simplement à votre agent de code local en français courant :

```prompt
Vérifie quelles tâches Studio m'attendent et classe-les par ordre d'urgence.
```

```prompt
Lis docs/supplier-rating.md et crée les tâches correspondant aux besoins décrits dans le projet Gestion des fournisseurs. Laisse-les dans le Backlog sans les démarrer pour l'instant.
```

```prompt
Regarde ce qui bloque PUR-23 et dis-moi quelles règles métier doivent être clarifiées. Ne publie pas encore de commentaire.
```

Vous pouvez aussi coller directement l'URL d'une tâche Studio depuis votre navigateur afin que votre agent local lise le contexte, analyse la situation ou prépare une réponse.

## Vérifier le statut et changer d'environnement

Pour vérifier manuellement votre connexion, afficher les commandes prises en charge par le serveur ou basculer entre plusieurs instances Studio depuis le terminal, exécutez :

```bash
nb-studio whoami
nb-studio docs
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio update
```

Consultez la [référence de la CLI nb-studio](../reference/cli.md) pour la liste complète des sous-commandes et options. Si vous préférez échanger directement dans le navigateur avec un agent hébergé sur le runtime de votre équipe, utilisez [Mes sessions](runner-agent.md).
