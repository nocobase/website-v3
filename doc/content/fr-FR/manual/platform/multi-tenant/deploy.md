---
title: Déploiement et configuration initiale
metaDescription: "Déployez la Multi-tenant Platform NocoBase : dimensionnez la capacité serveur et l'origine HTTPS, initialisez la configuration et lancez avec Docker Compose, complétez la licence, la marque blanche et le fuseau horaire, connectez les sondes de santé et mettez à niveau la plateforme."
minimumEdition: enterprise
---

Avant d'accueillir votre premier client, les administrateurs système réalisent trois étapes fondatrices : **dimensionner les ressources serveur derrière une origine HTTPS stable**, **déployer et démarrer la plateforme**, puis **initialiser la licence, la marque blanche et le fuseau horaire de la plateforme**. [Contactez l'équipe NocoBase](https://www.nocobase.com/contact/) pour obtenir l'image conteneur de la plateforme et votre License Key.

## Planification préalable et premier lancement

Préparez un serveur Linux doté de Docker et Docker Compose (pour une installation hors ligne, chargez l'image avec `docker load -i <image-archive>`), puis réglez deux prérequis :

- **Fixez une origine publique HTTPS stable** : les rappels SSO des locataires, le routage et la synchronisation des licences dépendent tous de l'adresse publique de la plateforme (par exemple `https://tenants.example.com`). Configurez votre [reverse proxy et HTTPS](../../operations/deployment/reverse-proxy.md) (en préservant les chemins complets, les cookies et les WebSockets) avant de créer votre premier locataire.
- **Dimensionnez la mémoire selon le nombre de locataires hébergés** : chaque locataire hébergé s'exécute comme une instance applicative isolée. La plateforme réserve environ **320 Mo par locataire** lors de l'admission de nouveaux démarrages (les locataires en veille se réveillent au trafic ; prévoyez donc le total des locataires hébergés plus une marge pour la plateforme, le système d'exploitation et les bases de données co-hébergées). Dimensionnez l'espace disque pour les paquets de versions, les fichiers des locataires et 30 jours de sauvegardes quotidiennes par défaut.

  | Locataires hébergés | Réserve mémoire estimée pour les locataires |
  | --- | --- |
  | 10 | ~3,2 Go |
  | 50 | ~16 Go |
  | 100 | ~32 Go |

En suivant [Déployer avec Docker](../../operations/deployment/docker.md) et les notes du paquet de livraison, initialisez la configuration avec Docker Compose (sauvegardez toujours les clés maîtresses de `config.yml` avec la base de données) puis démarrez la plateforme. Après connexion, ouvrez **Operations monitor › Deployment nodes** pour vérifier que le nœud intégré `Local Host` affiche l'état **Running** (les navigateurs accèdent aux locataires hébergés via le domaine de la plateforme sans exposer de ports supplémentaires).

## Configuration initiale

Ouvrez **System settings** pour configurer **Basic info, Login & security, Notifications, Backup, AI & models, API keys, License et More settings** :

![Page System settings › Basic info de la Multi-tenant Platform présentant la synchronisation d'URL de la plateforme, le nom, le logo et la couleur de marque blanche, le contact support et le fuseau horaire de la plateforme](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings.webp)

Effectuez ces quatre vérifications avant de mettre en service vos clients :

1. **Activez votre License Key** (onglet **License**) : saisissez la License Key fournie et vérifiez qu'elle apparaît comme active.
2. **Configurez la marque blanche et l'adresse e-mail du support** (onglet **Basic info**) : renseignez le nom complet, le nom court, le logo (image téléversée ou monogramme court) et la couleur d'accentuation de la plateforme — ces éléments sont repris dans la console, les titres de navigateur et l'écran « Sign in with platform account » de chaque locataire. Renseigner une **adresse e-mail de support** active les alertes automatiques d'expiration de licence.
3. **Définissez le fuseau horaire de la plateforme** (onglet **Basic info**) : les dates d'expiration de licence, les durées de vie des locataires de test, les rappels de renouvellement, les synthèses quotidiennes et toutes les sauvegardes planifiées suivent ce fuseau horaire. Réglez-le sur votre fuseau horaire métier (par exemple `Europe/Paris` ou `America/New_York`) afin que les sauvegardes nocturnes ne s'exécutent jamais aux heures de pointe.
4. **Synchronisation d'URL de la plateforme** : si l'adresse publique de la plateforme vient à changer, **Basic info** détecte automatiquement les locataires qui référencent encore l'ancienne adresse et propose **Update all** pour réparer les rappels SSO.

## Sondes de santé externes et mises à niveau de la plateforme

<span id="two-health-endpoints-do-not-mix-them"></span>

### Deux points de terminaison de santé (à ne pas confondre)

Les deux points de terminaison ne nécessitent aucune authentification et renvoient `200` lorsque tout est sain ou `503` en cas d'anomalie :

- **Sonde de vivacité (liveness)** (`/main/api/healthz`) : vérifie uniquement que le processus est en vie sans interroger les dépendances — branchez-la sur Docker ou votre superviseur de processus pour les redémarrages automatiques.
- **Vérification de santé de la plateforme** (`/main/api/platformHealth`) : contrôle la connectivité à la base de données, l'accès en écriture au stockage et le fait que l'inspection des alertes s'est exécutée au cours des 5 dernières minutes — branchez-la sur votre supervision cloud ou vos sondes de disponibilité pour **alerter les SRE** (ne l'utilisez jamais comme sonde de redémarrage de conteneur).

### Mettre à niveau la Multi-tenant Platform

1. Déclenchez une sauvegarde fraîche de la plateforme et sauvegardez `storage/` ainsi que `config.yml` depuis le répertoire de déploiement.
2. Mettez à jour l'étiquette d'image de la plateforme dans `docker-compose.yml` et exécutez `docker compose -p multi-tenant up -d --wait --wait-timeout 180` (les migrations de la base de données de la plateforme s'exécutent automatiquement au démarrage).
3. Pour les nœuds distants, passez-les un par un en maintenance, mettez à jour `nocobase-daemon`, puis sortez du mode maintenance (voir [Nœuds de déploiement](nodes.md#maintain-remote-nodes)).

> La mise à niveau de la plateforme ne met **jamais** automatiquement à niveau les applications locataires des clients ; planifiez les mises à niveau des locataires par lots depuis [Releases et mises à niveau](releases.md).

## Étapes suivantes

- Adapter votre application Enterprise pour le multi-tenant et préparer ses paquets : [Développer des applications locataires](tenant-app.md)
- Raccorder et gérer les nœuds locaux ou distants hébergeant les instances clients : [Nœuds de déploiement](nodes.md)
- Mettre en place les sauvegardes planifiées et les alertes regroupées par cause racine : [Sauvegardes et alertes](backups-and-alerts.md)
