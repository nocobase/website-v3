---
title: Intégrations de plateformes Git
metaDescription: Connectez GitHub, GitLab, Gitee et Gitea à Studio, et configurez l'accès aux dépôts, les webhooks, les clés SSH, l'ordre des identifiants Git et l'autorisation des comptes personnels.
---

La connexion d'une plateforme Git permet à Studio de créer et cloner automatiquement des dépôts, de pousser des branches de développement, d'ouvrir des pull requests ou merge requests et de synchroniser les résultats des vérifications CI. Les connexions d'équipe sont gérées dans **Settings › Integrations › Git**, qui comporte deux onglets : **Connections** et **SSH keys**.

![Gérer les connexions aux plateformes Git de l'équipe](https://static-docs.nocobase.com/studio-en-git-20261111-normal-2x.webp)

## Plateformes prises en charge

Studio s'intègre avec quatre plateformes Git. La méthode d'authentification, le protocole de transport et la CLI requise sur les runners pour chacune d'elles sont récapitulés ci-dessous :

| Plateforme | Instances prises en charge | Méthode de connexion d'équipe | Transport | CLI Runner |
| --- | --- | --- | --- | --- |
| GitHub | github.com, GitHub Enterprise Server | GitHub App | HTTPS | `gh` |
| GitLab | gitlab.com, GitLab auto-hébergé 14.1+ | Jeton d'accès de groupe ou jeton d'accès personnel | HTTPS / SSH | `glab` |
| Gitee | gitee.com | Jeton d'accès personnel | HTTPS / SSH | `gitee` |
| Gitea | Gitea auto-hébergé | Jeton d'accès personnel (OAuth2 en option) | HTTPS / SSH | `gt` |

Si votre instance auto-hébergée GitHub Enterprise Server ou GitLab utilise un chemin d'API REST non standard, surchargez-le par nom d'hôte sous `studio.git.apiBaseUrls` dans `config.yml`. Voir la [référence de configuration](../reference/config.md). Pour installer et vérifier les outils de code et les CLI de plateformes sur les runners, consultez [Runtimes](runtimes.md).

Une fois une connexion enregistrée, ouvrez **Settings › Repository** dans votre projet et sélectionnez un dépôt pour l'associer. Pour rattacher une base de code existante, voir [Paramètres du projet](../project/settings.md). Lorsque plusieurs groupes partagent un même serveur Git, dépliez la liste des dépôts sur chaque carte de connexion afin de vérifier quelle connexion un projet utilise.

## Connecter GitHub

GitHub et GitHub Enterprise Server se connectent via une GitHub App. Vous pouvez la créer en un seul parcours ou saisir manuellement les identifiants d'une App existante.

1. Ouvrez **Settings › Integrations › Git**, cliquez sur **Add connection** et sélectionnez **GitHub**.
2. Choisissez le propriétaire de l'App : **My account** ou **Organization** (pour une organisation, saisissez son identifiant issu de `github.com/<login>`).
3. Choisissez d'activer ou non les webhooks selon l'accessibilité réseau : activez-les si GitHub peut joindre Studio directement en HTTPS ; désactivez-les pour des essais locaux ou sur réseau privé afin que Studio interroge l'API toutes les minutes à la place.
4. Cliquez sur **Create on GitHub**, nommez l'App sur GitHub et confirmez la création.
5. Installez l'App sur le compte ou l'organisation cible, définissez la portée d'accès aux dépôts, puis revenez dans Studio.

![Connecter une organisation GitHub et activer ou non les webhooks selon les besoins](https://static-docs.nocobase.com/studio-en-github-connection-20261111-normal-2x.webp)

| Accès aux dépôts | Quand l'utiliser |
| --- | --- |
| All repositories | Lorsque vous souhaitez que Studio crée automatiquement de nouveaux dépôts et couvre les futurs dépôts |
| Only select repositories | Lorsque vous souhaitez connecter uniquement certains dépôts existants |

Si vous disposez déjà d'une GitHub App, cliquez sur **Already have a GitHub App? Enter manually** pour renseigner ses identifiants. Pour relier d'autres comptes ou organisations qui installent la même App, utilisez **Add installation**. Si un dépôt nouvellement créé n'apparaît pas dans Studio, vérifiez la cible d'installation de l'App ainsi que son périmètre d'accès aux dépôts.

## Connecter GitLab, Gitee et Gitea

### GitLab

L'utilisation d'un jeton d'accès de groupe est recommandée (nécessite le rôle **Owner** dans le groupe ; sur GitLab.com, les jetons de groupe requièrent une formule Premium ou Ultimate). Sur GitLab 14.1 et ultérieur, vous pouvez également utiliser le jeton d'accès personnel d'un membre du groupe ayant accès aux dépôts cibles.

1. Dans le groupe GitLab cible, ouvrez **Settings › Access tokens**, créez un nouveau jeton et cochez la portée `api`.
2. Choisissez le rôle adapté : **Developer** permet de pousser des branches, d'ouvrir des merge requests et de lire les pipelines ; **Maintainer** est requis si Studio doit créer automatiquement les webhooks des dépôts.
3. Ajoutez une connexion GitLab dans Studio en renseignant l'URL de l'hôte, le chemin du groupe et le jeton.

En prenant `https://git.example.com/gitlab/inventory-team/warehouse.git` comme exemple :

| Champ Studio | Exemple de valeur |
| --- | --- |
| Host | `https://git.example.com/gitlab` (conservez le sous-chemin GitLab si l'instance est déployée sous un préfixe) |
| Group | `inventory-team`, le chemin URL du groupe ; pour les sous-groupes, saisissez le chemin complet tel que `inventory-team/apps` |
| Connection name | Un libellé clair pour votre équipe, par exemple `Inventory team` |

![Saisir l'URL de l'hôte GitLab et le chemin complet du groupe](https://static-docs.nocobase.com/studio-en-gitlab-20261119-49dfcbb2d9.webp)

Après l'enregistrement, vérifiez le nom du groupe et la date d'expiration du jeton sur la carte de connexion, puis liez le dépôt depuis les paramètres de votre projet.

### Gitee

Sur `gitee.com`, créez un jeton d'accès personnel depuis un compte ayant accès aux dépôts cibles, avec les portées `user_info`, `projects`, `pull_requests` et `hook`, puis ajoutez une connexion Gitee dans Studio. Seul `gitee.com` est pris en charge actuellement, et les pull requests utilisent la fusion par squash.

### Gitea

Lors de l'ajout d'une connexion Gitea dans Studio, saisissez l'URL de l'instance (y compris un éventuel sous-chemin de déploiement, sans `/api/v1`) et le jeton d'accès personnel d'un compte dédié.

- Le jeton doit inclure les portées `write:user`, `write:organization`, `write:repository` et `write:issue`.
- Le compte doit avoir accès aux dépôts cibles ; la création automatique de webhooks requiert en outre les droits d'administrateur sur le dépôt.
- La fusion par squash doit être activée sur les dépôts cibles.

Si vous souhaitez que les membres autorisent leur compte Gitea par OAuth2 dans le navigateur, créez une application OAuth2 dans Gitea et renseignez l'URL de rappel affichée dans Studio ainsi que le Client ID et le Client secret.

## Configuration des webhooks

Lorsque votre plateforme Git peut joindre Studio en HTTPS, activez les webhooks afin de recevoir en temps réel les mises à jour des pull/merge requests, des pushs de tags et des résultats CI. Si Studio fonctionne sur un réseau privé ou une machine locale injoignable depuis la plateforme Git, désactivez les webhooks sur cette connexion pour que Studio interroge l'API toutes les minutes.

Chaque carte de connexion affiche l'état de connectivité, le nombre de dépôts accessibles et l'état des webhooks. Renouvelez vos jetons d'accès avant leur expiration pour éviter toute interruption de synchronisation des pipelines, de détection de versions ou d'extraction des tâches.

## Gestion des clés SSH

Les connexions GitLab, Gitee et Gitea permettent de basculer la méthode de clonage sur **SSH** afin que les runners récupèrent et poussent le code en SSH. Les pull/merge requests et le statut des vérifications CI continuent de transiter par les identifiants API de la plateforme.

1. Dans **Settings › Integrations › Git**, créez ou modifiez une connexion et définissez la méthode de clonage sur **SSH**.
2. Sélectionnez une clé existante, ou ouvrez l'onglet **SSH keys**, cliquez sur **New key** et saisissez un nom.
3. Copiez la clé publique générée et ajoutez-la à un compte bot sur la plateforme Git disposant d'un accès en lecture/écriture sur les dépôts cibles.
4. L'enregistrement d'une nouvelle connexion lance automatiquement un test SSH. Lors de la modification d'une connexion existante, cliquez sur **Test SSH connection**, attendez que le test réussisse, puis enregistrez. Les projets déjà liés conservent leurs associations de dépôts.

![Créer une clé partagée dans l'onglet SSH keys des paramètres Git](https://static-docs.nocobase.com/studio-en-ssh-20261126-1bb7b5be4e.webp)

Si une carte de connexion affiche **SSH test pending**, vérifiez les autorisations de dépôt du compte détenant la clé publique ainsi que l'URL SSH du dépôt, puis relancez **Test SSH connection**.

<span id="git-credential-order"></span>

## Ordre des identifiants Git

Lorsqu'un agent exécute des opérations Git (ou appelle des CLI de plateforme telles que `gh`, `glab`, `gt` ou `gitee`) dans une tâche ou dans **Mes sessions**, Studio sélectionne les identifiants dans cet ordre :

| Scénario | Ordre des identifiants | Détails |
| --- | --- | --- |
| Dépôts connectés dans Studio (tâches, ou sessions avec un projet sélectionné) | **1. Autorisation Git personnelle → 2. Connexion Git d'équipe / d'organisation** | Utilise en priorité l'autorisation personnelle du responsable de la tâche ou de l'initiateur de la session dans **Account settings › Git** ; bascule sur la connexion d'équipe dans **Settings › Integrations › Git** en l'absence de compte lié. N'utilise jamais la connexion Git locale du runner. |
| Dépôts non connectés dans Studio (sessions sans projet, ou dépôts externes sans connexion) | **Identifiants Git existants sur le runner** | Studio n'injecte pas d'identifiants pour ces dépôts ; Git et les CLI de plateforme utilisent directement les identifiants déjà configurés sur la machine du runner. |

Pour les dépôts connectés dans Studio, si une autorisation Git personnelle liée est expirée, révoquée ou ne dispose pas des droits d'écriture lors d'une opération d'écriture, l'exécution échoue directement avec une erreur au lieu de basculer silencieusement sur la connexion d'équipe ou sur les identifiants locaux du runner.

## Autorisation des comptes personnels

Par défaut, lorsqu'un membre n'a pas associé de compte Git personnel dans ses paramètres de compte, les tâches d'agents qu'il démarre poussent le code et ouvrent les PR ou MR sous l'identité de la connexion d'équipe.

Pour permettre aux membres de commiter et d'ouvrir des PR ou MR sous leur propre compte Git, activez l'autorisation personnelle sur la connexion d'équipe correspondante :

- **Allow personal tokens** : lorsque cette option est activée, les membres peuvent coller un jeton d'accès personnel dans **Account settings › Git** afin que Studio intervienne sur les dépôts en leur nom. Lorsqu'elle est désactivée, l'autorisation par jeton personnel est bloquée.
- **Autorisation OAuth / code d'appareil** : dès qu'une GitHub App dispose d'un Client ID et d'un Client secret (ou que le Device Flow est activé sur l'App), ou qu'une connexion Gitea dispose d'une application OAuth2 configurée, les membres peuvent autoriser leur compte personnel via une connexion navigateur ou un code de vérification d'appareil.

Les comptes personnels associés doivent disposer de droits d'écriture sur le dépôt cible. Un compte en lecture seule ne peut ni pousser de branches ni créer de PR ou MR.
