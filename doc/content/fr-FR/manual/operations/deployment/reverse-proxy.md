---
title: Configurer le reverse proxy et HTTPS
metaDescription: "Configurez l'origine publique, la terminaison HTTPS Nginx et le relais WebSocket pour vos déploiements NocoBase 3 en production, gérez les proxys à plusieurs sauts et dépannez les erreurs 403/426/404."
---

Pour un accès en production ouvert au public ou à toute une équipe, placez Nginx, Caddy ou un répartiteur de charge cloud devant NocoBase 3 afin de gérer le routage par domaine et HTTPS. Cette configuration s'applique aussi bien aux déploiements [Docker](docker.md) que [PM2](pm2.md).

## URL d'accès et trois paramètres alignés

Supposons que les utilisateurs accèdent à `https://apps.example.com/main/` (incluez de manière cohérente tout port non standard tel que `:8443` le cas échéant) et qu'un Nginx local relaie les requêtes vers le port `13000`. Trois paramètres doivent correspondre exactement :

| Paramètre | Exemple | Rôle |
| --- | --- | --- |
| `app.publicOrigin` (`config.yml`) ou `APP_PUBLIC_ORIGIN` | `https://apps.example.com` | Schéma, hôte et port non standard visibles du navigateur (omettez `:443` en HTTPS standard) ; utilisé pour les callbacks, redirections et contrôles d'origine |
| `APP_BASE_PATH` | `/main` | Chemin de montage de l'application (`/main` par défaut) ; pages, API et WebSockets sont servis sous `/main/`, `/main/api/…` et `/main/ws` |
| Upstream du proxy | `http://127.0.0.1:13000` | Adresse upstream joignable depuis le proxy (utilisez le nom de service, ex. `http://app:13000`, sur un réseau Docker partagé) |

- **Docker** : définissez `APP_PUBLIC_ORIGIN` et `APP_BASE_PATH` sous `environment` dans `docker-compose.yml`, restreignez `ports` à `127.0.0.1:13000:13000` lorsque Nginx tourne sur le même hôte, puis recréez le conteneur.
- **PM2** : passez `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` lors de l'installation, ou modifiez `app.env` dans le répertoire d'installation et redémarrez PM2.

## Modèle Nginx HTTPS et WebSocket

Faites pointer votre domaine vers le serveur, préparez votre certificat TLS et ajoutez cette configuration dans le fichier de site Nginx (déclarez le bloc `map` une seule fois par contexte `http` s'il est partagé entre plusieurs sites) :

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 443 ssl;
    server_name apps.example.com;

    ssl_certificate     /etc/nginx/tls/apps.example.com.fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/apps.example.com.key;

    # Égalez ou dépassez la limite maxFileSizeMb du disque (20 Mo par défaut) pour les téléversements
    client_max_body_size 50m;

    location /main/ {
        proxy_pass http://127.0.0.1:13000;
        proxy_http_version 1.1;

        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_read_timeout 300s;
    }
}
```

Points clés qui évitent les erreurs les plus fréquentes :

- **N'ajoutez pas de `/` final à `proxy_pass`** (`http://127.0.0.1:13000`), afin que le backend reçoive bien `/main/api/…` et `/main/ws`. Si vous changez le chemin de montage en `/crm`, mettez à jour à la fois `APP_BASE_PATH` et `location /crm/`.
- **Préservez l'hôte, le port et le schéma** : `$http_host` conserve les ports non standard et `$scheme` transmet HTTPS, garantissant la correspondance des callbacks de connexion et des vérifications d'origine WebSocket avec le navigateur.
- **Alignez les limites de taille de téléversement** : maintenez `client_max_body_size` supérieur ou égal au paramètre `maxFileSizeMb` dans [Stockage de fichiers](../../foundation/file-storage.md) afin que Nginx ne bloque pas les fichiers volumineux.

Testez et rechargez Nginx :

```bash
nginx -t && nginx -s reload
```

## Proxys à plusieurs sauts et répartiteurs de charge

Lorsqu'un répartiteur de charge cloud (ALB / SLB) ou un Ingress Kubernetes termine HTTPS avant de relayer en HTTP vers un Nginx interne :

- **Couche externe** : terminez HTTPS, relayez les pages, API et WebSockets par préfixe de chemin, écrasez tout en-tête `X-Forwarded-Proto` envoyé par le client avec le véritable schéma, et fixez les délais d'inactivité au-dessus de l'intervalle de battement de cœur (heartbeat).
- **Nginx interne** : comme `$scheme` vaut `http` en interne, transmettez plutôt l'en-tête positionné par le proxy externe de confiance (et restreignez l'accès au port interne à ce proxy) :

```nginx
proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
```

Dans les architectures multi-applications, relayez également le chemin de montage de chaque application enfant ; voir [Multi-app](../../platform/multi-app.md).

## Vérification et dépannage

1. **Sonde de santé** : interrogez à la fois `http://127.0.0.1:13000/main/api/healthz` en local et `https://apps.example.com/main/api/healthz` depuis l'extérieur ; les deux doivent renvoyer un JSON contenant `"ok": true`.
2. **Connexion et rafraîchissement** : connectez-vous via le domaine public, actualisez la page et vérifiez dans l'onglet **Network** des DevTools que les requêtes API restent sur la même origine et le même chemin de montage et que la session persiste.
3. **Mise à niveau WebSocket** : dans **Network → WS**, vérifiez que `wss://apps.example.com/main/ws` aboutit en `101 Switching Protocols` (testez la synchronisation temps réel sur deux onglets, par exemple en marquant une notification de la boîte de réception comme lue).

| Symptôme | Solution |
| --- | --- |
| WebSocket renvoie `403` (`WebSocket origin is not allowed`) | Vérifiez `X-Forwarded-Proto` et `Host` par rapport à l'`Origin` du navigateur ; utilisez `$http_host` pour les ports autres que 443 et `$http_x_forwarded_proto` sur les proxys internes |
| WebSocket renvoie `426` | Confirmez `proxy_http_version 1.1` ainsi que les en-têtes `Upgrade` et `Connection` sur le bloc `location` correspondant (un simple GET HTTP vers `/main/ws` renvoie normalement 426 ; inspectez les requêtes WS du navigateur) |
| Redirection vers un hôte interne ou perte de session au rafraîchissement | Alignez `app.publicOrigin` / `APP_PUBLIC_ORIGIN` et `APP_BASE_PATH` sur l'URL du navigateur et vérifiez que HTTPS correspond aux attributs de cookie |
| La page se charge, mais l'API ou les ressources statiques renvoient `404` | Vérifiez si le proxy supprime ou duplique `/main` — en particulier un `/` final en trop sur `proxy_pass` |
| Les téléversements renvoient `413` | Augmentez `client_max_body_size` sur chaque saut proxy ainsi que `maxFileSizeMb` du disque |
| La connexion WebSocket se coupe périodiquement | Augmentez les délais de lecture/d'inactivité (`proxy_read_timeout`) sur tous les sauts |

## Documentation associée

- Vue d'ensemble du déploiement : [Vue d'ensemble du déploiement en production](overview.md)
- Guides de déploiement : [Déployer avec Docker](docker.md) et [Déployer avec PM2 (app-installer)](pm2.md)
- Ajuster `app.publicOrigin` et contrôler la configuration : [Configuration de l'application](../configuration.md)
- Ajuster la taille maximale de téléversement : [Stockage de fichiers](../../foundation/file-storage.md)
