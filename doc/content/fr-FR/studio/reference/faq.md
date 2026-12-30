---
title: FAQ et dépannage
metaDescription: Commencez par solliciter votre agent de code local pour un diagnostic rapide, puis résolvez les problèmes courants de Studio liés à l'installation, la connexion, les runtimes, la concurrence, les plateformes Git et les aperçus.
---

Face à une erreur, une tâche bloquée ou un aperçu défaillant, commencez par demander à un agent de code local connecté à Studio d'inspecter l'état en direct et les journaux, puis appuyez-vous sur les listes de contrôle ci-dessous pour identifier la cause racine.

## Interrogez d'abord votre agent de code local

Si vous avez mis en place l'exploitation locale décrite dans [Exploiter Studio avec un agent local](../admin/local-agent-ops.md) (ou connecté `nb-studio` selon [Utiliser dans un agent de code local](../join/local-agent.md)), inutile de parcourir manuellement plusieurs pages et terminaux. Transmettez directement les symptômes, la clé de la tâche et le **Request ID** copié à votre agent de code local afin qu'il interroge l'état de la tâche, les exécutions récentes, la santé des runtimes et les journaux de diagnostic anonymisés via `nb-studio` (ne collez jamais de mots de passe, jetons ou secrets dans un prompt) :

```prompt
La tâche PM-12 reste bloquée en file d'attente sur un runner et la notification d'erreur a affiché le request ID req_xxx. Utilise nb-studio (voir https://docs.nocobase.com/fr-FR/studio/reference/cli) pour inspecter cette tâche, les runtimes concernés et les exécutions récentes, puis explique-moi pourquoi elle est bloquée et la marche à suivre.
```

Pour les incidents complexes impliquant à la fois le serveur Studio et les runners, combinez le diagnostic en trois étapes :

1. Cliquez sur **Copy request ID** dans les détails de l'erreur et notez la clé de tâche, le nom du runtime et l'horodatage.
2. Exportez une archive de journaux serveur et runtime automatiquement anonymisée depuis **Settings › Diagnostics › Logs** ou via `nb-studio logs export` (voir [Journaux de diagnostic](../admin/logs.md)).
3. Fusionnez les journaux dans l'ordre chronologique par identifiant de requête avec `nb-studio logs timeline`, puis confiez le fichier `timeline.jsonl` obtenu à votre agent de code local pour analyse.

## Installation et connexion

| Symptôme | Points à vérifier et solutions |
| --- | --- |
| Le domaine se charge sans afficher la page de connexion | Vérifiez que l'URL inclut `/main/` (par exemple `https://studio.example.com/main/`), puis contrôlez l'état de santé du conteneur et les règles de transfert du proxy inverse. Voir [Déploiement en production](../setup/install.md) |
| Le compte administrateur initial ne parvient pas à se connecter | Vérifiez la valeur de `INITIAL_ADMIN_USERNAME` et le mot de passe définis lors de la première initialisation ; modifier ces variables d'environnement ultérieurement ne réinitialise pas un compte existant |
| Le conteneur redémarre en boucle | Exécutez `docker compose logs --tail=100 studio` et vérifiez la syntaxe de `config.yml`, la connectivité à la base de données et les droits d'écriture sur le répertoire `storage` |
| La CLI reste déconnectée après validation dans le navigateur | Laissez `nb-studio login` ouvert dans votre terminal jusqu'à la fin de la validation dans le navigateur ; si le code a expiré, relancez la commande pour en obtenir un nouveau |
| L'invitation indique **Email not sent** | Copiez le lien d'invitation depuis la fenêtre pour intégrer immédiatement le membre, puis vérifiez `app.publicOrigin`, `mailers` et `users.invitations.mailer` dans `config.yml`. Voir [Notifications](../admin/notifications.md#invitation-email) |
| Certains menus avancés n'apparaissent pas | Vérifiez que votre compte dispose du rôle et des autorisations de page requis dans le projet cible (voir [Membres et rôles](../admin/members-and-roles.md)). L'accès à l'espace Qualité dépend également de la configuration de votre instance Studio et de vos droits sur le projet — voir [Gestion de la qualité](../quality/overview.md) |

## Runtimes et concurrence

| Symptôme | Points à vérifier et solutions |
| --- | --- |
| Le runtime apparaît **Offline** | Exécutez `nocobase-runner status` sur la machine runner avec l'utilisateur système du service pour vérifier le démon en arrière-plan, la connectivité réseau et l'URL Studio |
| L'outil de code est absent ou déconnecté | Basculez sur l'utilisateur système du service, installez et connectez l'outil de code, puis relancez la détection des outils depuis la page **Runtimes** de Studio |
| L'outil fonctionne dans le terminal mais pas dans le service en arrière-plan | Depuis un terminal où l'outil fonctionne, relancez `nocobase-runner service install` afin de recapturer `PATH` et les variables de proxy |
| La tâche reste en **Backlog** sans avancer | Cliquez sur **Start** pour la confier à l'Agent coordinateur, puis vérifiez les tâches prérequises, l'état d'initialisation du projet et les motifs de mise en attente |
| La tâche reste en file d'attente alors que d'autres runners sont disponibles | Ouvrez la vue **Agent queue** dans [Mes tâches](../use/my-tasks.md#agent-queue) pour consulter le motif d'attente : vérifiez si le runner d'origine est saturé, si une autre étape de la même tâche est encore en cours ou si un runner en ligne dispose bien de l'outil et du modèle requis connectés. Voir [Optimisation des runtimes](../configure/runtime-tuning.md) |
| Le runner est en ligne mais affiche **Paused** | Repérez les badges **Low disk**, **Low memory** ou **High CPU** à côté du statut et appliquez la procédure de reprise indiquée dans [Optimisation des runtimes](../configure/runtime-tuning.md). En cas d'espace disque faible, nettoyez les anciens espaces de travail avec `nocobase-runner gc`. Un runner d'équipe dédié doit disposer d'au moins **16 vCPU / 32 Go RAM / 200 Go+ disque** ; pour un essai local, commencez à **concurrence 2 / 8 Go RAM** (voir [Dimensionnement matériel et capacité](../setup/hardware.md)) |
| Quota de l'outil de code épuisé ou limitation de débit | Lorsqu'une heure de réinitialisation est signalée, la tâche attend automatiquement. Après trois échecs consécutifs de limitation de débit, le responsable de la tâche peut poursuivre, changer d'agent ou changer de runtime ; le code non poussé reste intact dans l'espace de travail du runner d'origine. Voir [Suivre l'avancement](../use/follow-progress.md) |

## Plateformes Git et aperçus

### GitHub, GitLab et autorisations des dépôts

- **Erreurs de webhook sur réseau privé** : si votre plateforme Git ne peut pas joindre une adresse Studio privée, désactivez les webhooks pour cette connexion dans **Settings › Integrations › Git** afin que Studio bascule sur une interrogation toutes les minutes.
- **Un nouveau dépôt n'apparaît pas dans la liste** : vérifiez si votre GitHub App dispose de l'accès **All repositories** ou si le nouveau dépôt a bien été sélectionné explicitement, puis associez-le dans [Paramètres du projet](../project/settings.md).
- **Un compte Git personnel ne peut pas pousser de PR** : si un compte personnel lié dispose uniquement d'un accès en lecture seule ou si son autorisation a expiré, les opérations d'écriture échouent directement au lieu de basculer silencieusement sur la connexion d'équipe. Accordez les droits d'écriture, réautorisez le compte ou dissociez-le pour utiliser la connexion d'équipe.
- **La connexion Git ou CLI sur le runner est ignorée** : pour les dépôts connectés dans Studio, les agents utilisent uniquement **autorisation Git personnelle → connexion d'équipe / d'organisation** et jamais la connexion locale du runner. Les identifiants locaux du runner ne s'appliquent qu'aux dépôts non connectés ou aux sessions sans projet ; voir [Ordre des identifiants Git](../configure/git.md#git-credential-order).

| Symptôme GitLab | Points à vérifier |
| --- | --- |
| L'enregistrement de la connexion indique que le jeton ne voit pas le groupe | Comparez le sous-chemin de déploiement GitLab et l'orthographe complète du chemin de groupe avec l'URL du dépôt ; vérifiez le groupe propriétaire du jeton, sa date d'expiration et la portée `api` |
| La connexion semble saine, mais le clonage échoue avec `HTTP Basic: Access denied` | Dépliez la liste des dépôts sur la carte de connexion pour vérifier quelle connexion et quelle méthode de clonage le projet utilise ; si l'autorisation Git personnelle est activée, vérifiez également l'accès de ce compte personnel au dépôt privé |
| La tâche signale une CLI de plateforme introuvable (par ex. `glab: command not found`) | Sur le runner ayant exécuté la tâche, vérifiez la CLI avec l'utilisateur système du service puis relancez `nocobase-runner service install` pour actualiser le `PATH` du service |
| Une vérification échoue, mais les journaux du job sont illisibles | Confirmez que l'échec provient de GitLab CI et que le chemin du projet, le numéro de MR et le compte disposent des droits de lecture sur les pipelines. Vous pouvez le vérifier directement sur le runner via `glab ci get --merge-request <mr-number> -R <repo-path>` et `glab ci trace <job-id> -R <repo-path>` |
| L'association manuelle d'une MR ne parvient pas à la lire ou n'affiche aucune vérification | Vérifiez le chemin du dépôt et le numéro de MR, et assurez-vous que la connexion GitLab de Studio est autorisée à lire à la fois la MR et ses pipelines |

Pour les portées de jetons des autres plateformes, les tests de clés SSH, l'ordre des identifiants et les options d'autorisation personnelle, consultez [Intégrations de plateformes Git](../configure/git.md).

### Vérifications, aperçus de PR et livraison

- **Aucun résultat de vérification n'apparaît** : vérifiez la source de vérification configurée pour le dépôt — la CI de l'hébergeur Git, la CI externe et l'auto-vérification de l'agent fonctionnent indépendamment et ne mélangent pas leurs résultats. Voir [Vérifications de dépôt](../configure/checks.md).
- **Aucun aperçu de PR n'est créé** : assurez-vous que **No preview environment** n'est pas coché sur la tâche et que la PR ne porte pas l'étiquette `no-preview`, puis contrôlez le mode de build du dépôt, les enregistrements de build du dernier commit et la connectivité entre la CI et Studio. Voir [Aperçus de PR](../configure/pr-previews.md).
- **Le déploiement échoue avec `BUILD_TARGET_MISMATCH`** : l'artefact de build téléversé ne correspond pas au système d'exploitation, à l'architecture ou à la version de Node.js de l'environnement hébergé cible. Recompilez pour la plateforme et la version de Node.js indiquées dans l'erreur, puis téléversez de nouveau l'artefact.
- **La PR est fusionnée, mais la tâche n'est pas terminée** : attendez le prochain webhook ou cycle d'interrogation et vérifiez que toutes les PR liées à la tâche sont bien fusionnées. Résolvez au préalable tout conflit de fusion, état brouillon ou vérification obligatoire en échec.
- **Le déploiement reste en attente de validation ou la version de production est obsolète** : les environnements protégés nécessitent l'approbation d'un valideur d'environnement. Après un déploiement en production, enregistrez la version en production sur la page Releases du projet pour mettre à jour le statut de livraison — voir [Gestion des versions](../release/overview.md).
