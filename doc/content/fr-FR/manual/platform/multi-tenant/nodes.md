---
title: Nœuds de déploiement
metaDescription: "Exploitez les nœuds de déploiement locaux et distants sur la Multi-tenant Platform NocoBase : supervisez l'état des nœuds et le mode maintenance, gérez les instances, migrez les locataires entre nœuds, et rattachez, maintenez et dépannez les nœuds distants."
minimumEdition: enterprise
---

Chaque locataire hébergé sur la plateforme s'exécute sur un **nœud de déploiement**. La plateforme intègre un nœud local `Local Host` ; lorsque la mémoire ou le disque se remplissent, ou lorsque certains clients ont besoin de serveurs dédiés, rattachez des nœuds Linux distants tout en conservant l'accès navigateur via le domaine unifié de la plateforme.

Ouvrez **Operations monitor › Deployment nodes** pour consulter l'état de chaque nœud local et distant, le nombre d'instances hébergées, l'utilisation en direct du CPU/mémoire/disque et la disponibilité des outils de sauvegarde de base de données :

![Page Operations monitor › Deployment nodes affichant les statuts des nœuds locaux, en maintenance et distants, le nombre d'instances hébergées, les métriques de ressources en direct et le contrôle des outils de sauvegarde](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-nodes.webp)

## État des nœuds et mode maintenance

- **Quatre états de nœud** : **Running** (accepte de nouveaux locataires), **Maintenance** (bloque l'ajout de nouveaux locataires sans interrompre ceux en cours d'exécution), **Disconnected** (liaison de contrôle distante rompue — les applications actives restent accessibles, mais le déploiement, la mise à niveau et le redémarrage sont bloqués) et **Unavailable** (point d'entrée injoignable, hôte hors ligne ou identifiants révoqués — les locataires sont impactés).
- **Mode maintenance et paramètres du nœud** : cliquez sur un nœud pour consulter les courbes de ressources, la capacité restante et les 5 plus gros consommateurs d'espace disque local, exécuter **Set as default node**, configurer **Node variables** (injecter des variables d'environnement partagées comme `SMTP_HOST` sur les instances de ce nœud ; redémarrez les instances pour les appliquer) ou cliquer sur **Enter maintenance** avant une opération de correctif ou une mise à jour du démon (met les alertes en silence par défaut sans interrompre les locataires actifs).

## Gérer les instances d'un nœud

Sous **Operations monitor › Instances**, filtrez toutes les instances hébergées (y compris les instances autonomes hors locataires) par nœud ou par état, triez-les par taille de base de données ou de fichiers, et lancez **Logs** (expurgés, réservé aux super-administrateurs), **Trends**, **Start / Stop / Restart** ou **Resume / Cancel**. Arrêter une instance libère la mémoire du nœud tout en préservant l'ensemble des données.

| État de l'instance | Signification et action recommandée |
| --- | --- |
| **Running** | Active ou en veille à la demande (se réveille automatiquement au trafic) |
| **Stopped** | Arrêtée manuellement ou locataire désactivé ; cliquez sur **Start** si nécessaire |
| **Unknown** | Liaison de contrôle du nœud distant interrompue alors que le point d'entrée applicatif reste joignable ; vérifiez `nocobase-daemon` et le réseau |
| **Offline** | Panne inattendue, signaux de vie manqués ou nœud indisponible ; inspectez **Logs** ou la fiche du nœud |

> **Libérer de la place lorsque la mémoire est faible** : les contrôles de capacité réservent aussi de la mémoire pour les instances en veille et refusent de nouveaux démarrages plutôt que d'évincer des clients actifs. Démarrer ou redémarrer une instance depuis **Instances** lorsque la mémoire est insuffisante ouvre une boîte de dialogue guidée permettant d'arrêter des instances inactives et de réessayer immédiatement.

<span id="migrating-tenants-across-nodes"></span>

## Migrer des locataires entre nœuds

Lors d'une montée en charge, du retrait d'un serveur ou d'une reprise après perte d'un nœud distant injoignable, ouvrez la fiche détaillée d'un locataire hébergé et cliquez sur **Migrate to another node** :

- **Migration en ligne** : choisissez un nœud cible disposant d'une architecture compatible, d'assez de mémoire libre et d'un accès à la base de données externe du locataire. Le locataire passe brièvement en maintenance pendant le déplacement ; les données SQLite se déplacent avec l'application et les fichiers tandis que les bases externes restent en place, et l'ancienne copie est nettoyée automatiquement après bascule (si des sauvegardes locales non copiées subsistent sur le nœud source, téléchargez-les au préalable).
- **Migration de reprise hors ligne** : si un nœud distant est injoignable, sélectionnez une sauvegarde complète synchronisée sur le stockage de la plateforme afin de restaurer et déplacer un locataire actif vers un autre nœud sain (assurez-vous que l'ancienne copie est arrêtée et ne redémarrera pas d'elle-même ; les migrations hors ligne ne proposent pas de retour en arrière en un clic).

## Rattacher un nœud distant

Lorsque la mémoire ou le disque d'un serveur unique devient juste, ou que certains clients nécessitent des serveurs dédiés, ajoutez des nœuds Linux distants à tout moment (préparez un serveur équipé de Node.js 24+, `curl` et joignable en réseau par la plateforme) :

1. **Connectez-vous via le domaine public de la plateforme** et cliquez sur **Connect remote node**.
2. Saisissez le nom du nœud, le port applicatif ainsi que l'**adresse privée / publique** (lorsque les deux sont renseignées, la plateforme privilégie l'adresse privée et bascule sur l'adresse publique en secours) pour générer une **commande d'installation à usage unique valable 10 minutes**.
3. Exécutez la commande d'installation avec un utilisateur Linux standard sur le serveur cible pour installer et démarrer le démon du nœud. Une fois que l'assistant confirme la réussite des sondes, choisissez **Take new tenants now** ou **Stay in maintenance** (pratique le temps de configurer le démarrage automatique).

> [!NOTE] Points d'attention pour les nœuds distants
> - Les paquets de versions locataires doivent correspondre à l'OS, à l'architecture CPU et à la version de Node.js du nœud distant pour y provisionner des locataires.
> - En production, supervisez le démon du nœud via un service système (tel que `systemd`) pour le démarrage automatique au redémarrage du serveur, et ne supprimez jamais le répertoire de configuration ni le répertoire de données locataires du nœud.
> - Les locataires sur nœuds distants utilisant SQLite, PostgreSQL, KingbaseES ou MySQL bénéficient aussi par défaut des sauvegardes automatiques de la plateforme synchronisées vers le stockage de la plateforme (téléchargeables ou utilisables pour une reprise hors ligne si le nœud tombe) ; pour les autres bases externes, assurez vos sauvegardes en externe et veillez à [enregistrer des sauvegardes externes](backups-and-alerts.md#record-external-backups) avant les mises à niveau.

<span id="maintain-remote-nodes"></span>

## Maintenir les nœuds distants

Arrêter ou mettre à niveau le démon du nœud redémarre les locataires hébergés sur ce nœud — cliquez d'abord sur **Enter maintenance**, puis quittez le mode maintenance une fois terminé. Depuis le menu **⋯** de la fiche du nœud, vous pouvez également lancer **Reconnect** (conserve l'identifiant du nœud et ses instances après un changement d'IP/port ou une reconstruction) ou **Revoke credential** (coupe immédiatement la gestion sans arrêter les locataires actifs).

| Symptôme | Solution |
| --- | --- |
| `This Daemon home belongs to a different Main` | Le répertoire est lié à une autre plateforme ; définissez un nouveau `NOCOBASE_DAEMON_HOME` |
| Hôte applicatif défaillant ou bloqué au démarrage | Inspectez l'état et les journaux du démon sur le serveur du nœud ; il s'agit généralement d'un conflit de port |
| Le nœud affiche **Disconnected** après un redémarrage | Le démarrage automatique n'est pas configuré ; supervisez le démon du nœud avec `systemd` ou un autre service d'initialisation |
| Le nœud affiche **Unavailable** ou le point d'entrée est injoignable | Exécutez `curl <node-address>/__live` depuis l'hôte de la plateforme (attend `{"status":"ok"}`), vérifiez le pare-feu/proxy, puis cliquez sur **Re-check** |

## Documentation associée

- Surveiller la disponibilité des nœuds, les seuils de ressources et les silences de maintenance : [Sauvegardes et alertes](backups-and-alerts.md)
- Provisionner, migrer et administrer les instances clients sur ces nœuds : [Gestion des locataires](tenants.md)
- Procédure de mise à niveau de la plateforme et sondes de santé externes : [Déploiement et configuration initiale](deploy.md)
