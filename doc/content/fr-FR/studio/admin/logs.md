---
title: Journaux de diagnostic
metaDescription: Exportez des journaux serveur et runtime Studio automatiquement anonymisés depuis l'interface web ou la CLI nb-studio par date et niveau, puis fusionnez les chronologies en local pour le dépannage.
---

Lors de l'analyse d'erreurs API, d'exécutions de tâches en échec ou de runtimes déconnectés, les administrateurs n'ont pas besoin de se connecter en SSH à chaque serveur et machine Runner pour rassembler les fichiers de journaux. Depuis **Settings › Diagnostics › Logs** — ou via `nb-studio logs export` — vous pouvez empaqueter et télécharger en une seule opération les journaux serveur et runtime automatiquement anonymisés.

![Exporter des archives de diagnostic anonymisées par date, module serveur, runtime et niveau de journalisation sous Settings › Diagnostics › Logs](https://static-docs.nocobase.com/v3/studio/logs-en-20261225.webp)

## Exporter les journaux serveur

Les membres autorisés à exporter les journaux de diagnostic (**Admin**, **Owner**, **System Admin**, ou tout rôle personnalisé doté du droit d'export) peuvent télécharger une archive `.tar.gz` directement depuis **Settings › Diagnostics › Logs** :

1. **Sélectionner une plage de dates** : choisissez les dates de début et de fin selon votre calendrier local (dernier jour par défaut ; l'amplitude maximale est plafonnée par `logging.file.retentionDays`, fixé à 7 jours par défaut).
2. **Sélectionner les sources de journaux serveur** :
   - **Application logs** : démarrage du serveur, répartition, orchestration des tâches, traitements en arrière-plan et piles d'erreurs.
   - **Request logs** : codes de statut HTTP de l'API, latences et identifiants de requête (`request ID`).
3. **Choisir un niveau de journalisation minimal** : **All** par défaut, ou filtrez à partir de `warn`, `error` ou supérieur pour réduire le volume. Les requêtes en échec portant un identifiant de requête sont conservées même en cas de filtrage.
4. Cliquez sur **Export** pour télécharger l'archive `.tar.gz` en flux continu directement dans votre navigateur. La boîte de dialogue affiche en direct l'état de collecte par source (collecte en cours, terminé, tronqué, etc.). La fermeture de la fenêtre n'interrompt pas le téléchargement.

Chaque instance Studio autorise jusqu'à 2 exports de journaux simultanés ; toute demande supplémentaire vous invite à réessayer peu après. L'export de journaux exige une session utilisateur interactive : les clés API et identifiants de Runner ne sont pas autorisés à exporter les journaux de diagnostic.

## Exporter les journaux des runtimes

Depuis la même page, vous pouvez sélectionner un ou plusieurs **Runtimes** afin d'inclure le journal principal de chaque Runner ainsi que les journaux d'exécution des tâches sur la plage de dates sélectionnée :

- **Périmètre de visibilité** : la liste présente les **runtimes partagés** de l'espace de travail ainsi que les **runtimes personnels de l'utilisateur qui lance l'export** (y compris ceux actuellement hors ligne, bien que leurs journaux ne puissent pas être collectés à chaud tant qu'ils sont déconnectés).
- **Statut par runtime** : pendant l'export, Studio indique l'état de collecte de chaque Runner : en file d'attente, en attente de réponse, en cours d'envoi, terminé, tronqué, hors ligne, délai dépassé, version non prise en charge ou limite de taille atteinte.
- **Aucun filtrage par tâche** : les journaux des runtimes sont collectés sur l'ensemble de la plage de dates sélectionnée plutôt que filtrés sur une tâche isolée, et n'incluent pas les flux bruts d'événements de conversation stockés en base de données.

Vous pouvez également exporter les journaux serveur et runtime depuis votre terminal à l'aide d'une session CLI `nb-studio` authentifiée par connexion navigateur :

```bash
# Exporter les journaux serveur et tous les journaux de runtimes accessibles sur les 3 derniers jours
nb-studio logs export --days 3 --out studio-logs.tar.gz

# Filtrer par dates exactes, niveau minimal et runtime spécifique
nb-studio logs export --since 2026-11-14 --until 2026-11-16 --app-log --runner shared --level warn --out studio-logs.tar.gz
```

## Fusionner les chronologies pour l'analyse de cause racine

Une fois l'archive de diagnostic récupérée, exécutez `nb-studio logs timeline` en local pour fusionner et trier chronologiquement les journaux serveur et ceux de plusieurs Runners dans un unique fichier JSONL, filtrable par identifiant de requête ou niveau de journalisation :

```bash
nb-studio logs timeline studio-logs.tar.gz --out timeline.jsonl --level warn --request-id <request-id>
```

`nb-studio logs timeline` fonctionne entièrement hors ligne : la commande ne se connecte pas à Studio et ne lit pas vos identifiants de session. Pour un diagnostic multi-couches, appliquez la démarche suivante :

1. **Capturer l'identifiant de requête** : lorsqu'une notification ou fenêtre d'erreur apparaît dans Studio, cliquez sur **Copy request ID** et relevez la clé de la tâche, le runtime impliqué et l'horodatage.
2. **Exporter et fusionner la chronologie** : exportez une archive de diagnostic couvrant cette date, puis lancez `nb-studio logs timeline ... --request-id <request-id>` pour mettre en regard la requête HTTP Studio, les événements de répartition et l'exécution côté Runner.
3. **Confier l'analyse à quatre couches à un agent de code local** : placez l'archive anonymisée ou `timeline.jsonl` dans un répertoire local et laissez votre agent de code local (connecté à la fois à Studio et en SSH aux Runners) corréler les quatre couches de journaux afin d'identifier la cause racine. Consultez [Exploiter Studio avec un agent local](local-agent-ops.md).

## Anonymisation et rétention

Studio anonymise automatiquement les journaux serveur et runtime avant de transmettre l'archive. L'ensemble des données exportées est téléchargé exclusivement sur le poste local de l'opérateur et n'est jamais envoyé vers l'extérieur.

### Structure de l'archive et limites d'anonymisation

- **Arborescence** : l'extraction de l'archive produit `server/` (journaux applicatifs et de requêtes du serveur), `runners/<runtime-name>/` (journaux par Runner et synthèses d'environnement), `environment.json` et `manifest.json` (consignant le statut par source, les dates, les volumes en octets, les dates manquantes et d'éventuelles mentions de troncature).
- **Périmètre d'anonymisation** : les secrets, jetons, mots de passe et fichiers d'identifiants ne sont jamais exportés. Le fichier `environment.json` ne contient que les numéros de version, le dialecte de base de données, les versions de l'OS et de Node.js, la liste des plugins et des indicateurs booléens de fonctionnalités — jamais de valeurs de configuration concrètes.
- **Limites de taille à l'export** : chaque export est plafonné à 300 Mio au total (jusqu'à 100 Mio par source serveur et 20 Mio par runtime). Tout dépassement est tronqué automatiquement et consigné dans `manifest.json`.

### Politique de rétention

La rétention et les quotas disque des journaux serveur sont pilotés sous `logging.file` dans `config.yml` (par défaut : rétention de `7` jours, `10` Mio par fichier, `500` Mio au total) et peuvent être surchargés via `LOG_RETENTION_DAYS` et `LOG_MAX_TOTAL_MB`. Consultez la [référence de configuration](../reference/config.md). Pour suivre les journaux d'un Runner en temps réel directement sur la machine, consultez la [référence CLI nocobase-runner](../reference/runner.md).
