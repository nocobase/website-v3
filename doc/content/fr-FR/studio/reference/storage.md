---
title: Configuration du stockage
metaDescription: Configurer le stockage sur disque local, sur stockage objet compatible S3 ou sur Alibaba Cloud OSS pour les pièces jointes de tâches, les Skills et les artefacts de version de Studio, avec leurs limites de taille.
---

Studio peut stocker les pièces jointes des tâches et conversations, les fichiers de la bibliothèque de Skills et les artefacts de build de version sur disque local, sur un stockage objet compatible S3 ou sur Alibaba Cloud OSS. Vous pouvez séparer les téléversements utilisateurs des artefacts de build selon votre architecture de déploiement et définir des limites de taille indépendantes par disque.

Pour les règles générales d'édition, de fusion et de recréation des conteneurs après modification de `config.yml`, consultez la [Référence de configuration](config.md). Voici les pilotes de stockage pris en charge et des configurations prêtes à être fusionnées :

| Pilote (`driver`) | Stockage cible | Pièces jointes téléversées | Artefacts de version |
| --- | --- | --- | --- |
| `fs` | Disque local persistant ou montage partagé | Pris en charge | Pris en charge |
| `s3` | Amazon S3 et services compatibles S3 (MinIO, R2, etc.) | Pris en charge | Pris en charge |
| `oss` | API native Alibaba Cloud OSS | Pris en charge | Non encore pris en charge par référence de nom de disque |

## Stockage sur disque local

Studio utilise par défaut le système de fichiers local (`driver: fs`). Dans les déploiements Docker, montez systématiquement `/app/storage` sur un répertoire persistant de l'hôte et assurez-vous que le processus Studio dispose des droits en lecture/écriture :

```yaml
drive:
  default: local
  disks:
    local:
      driver: fs
      location: /app/storage
      visibility: private
```

Pour un déploiement hors Docker, définissez `location` sur votre répertoire de stockage persistant.

## Stockage objet compatible S3

Pour Amazon S3, MinIO, Cloudflare R2 et les autres services compatibles S3, configurez `driver: s3` avec une visibilité privée :

```yaml
drive:
  default: s3
  disks:
    s3:
      driver: s3
      bucket: example-studio-files
      region: us-east-1
      supportsACL: false
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        secretAccessKey: replace-with-access-key-secret
```

| Champ | Description |
| --- | --- |
| `bucket` / `region` | Nom du bucket et région |
| `endpoint` | URL du point de terminaison pour MinIO, Cloudflare R2 ou d'autres services compatibles S3 ; à omettre pour Amazon S3 |
| `forcePathStyle` | Définissez `true` lorsque le service requiert des URL de bucket en mode chemin (*path-style*) |
| `supportsACL` | Définissez `false` pour les buckets dont les ACL d'objets sont désactivées |
| `credentials` | Paire de clés d'accès ; définissez `{}` pour utiliser la chaîne d'identifiants par défaut du SDK AWS (un rôle IAM, par exemple) |

Assurez-vous que le bucket lui-même est configuré comme privé dans la console de votre fournisseur cloud : `visibility: private` ne modifie pas la politique distante du bucket.

## Alibaba Cloud OSS

Alibaba Cloud OSS s'appuie sur le pilote natif `driver: oss`. Notez que le champ secret s'appelle `accessKeySecret` (contrairement à `secretAccessKey` pour S3) :

```yaml
drive:
  default: oss
  disks:
    oss:
      driver: oss
      bucket: example-studio-files
      region: oss-cn-hangzhou
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        accessKeySecret: replace-with-access-key-secret
```

| Champ | Description |
| --- | --- |
| `region` | Identifiant de région incluant le préfixe `oss-`, par exemple `oss-cn-hangzhou` |
| `internal` | Définissez `true` pour vous connecter via le point de terminaison interne d'Alibaba Cloud (nécessite une connectivité réseau adaptée) |
| `domain` | Domaine HTTPS personnalisé associé au bucket (sans chemin) |
| `timeout` | Délai d'expiration des requêtes en millisecondes (`600000` par défaut) |
| `supportsACL` | Indique si l'accès aux objets est contrôlé via des ACL |

Si Studio s'exécute sur une instance Alibaba Cloud ECS dotée d'un rôle RAM attaché, utilisez l'authentification par rôle d'instance plutôt que des clés statiques (ne mélangez pas de clés statiques avec `provider`) :

```yaml
credentials:
  provider: aliyun-ecs-ram-role
  # roleName: studio-storage # Facultatif ; détecté automatiquement depuis les métadonnées d'instance si omis
```

## Limites de taille

### Limite par pièce jointe

La limite de taille des pièces jointes pour les tâches, commentaires et conversations d'agents se règle par disque de destination via `maxFileSizeMb` (entier positif en Mio ; `20` par défaut) :

```yaml
drive:
  disks:
    local:
      maxFileSizeMb: 50
```

- Chaque disque peut définir sa propre limite ; renseigner un entier non positif sur un disque empêche Studio de démarrer.
- Lorsque vous augmentez cette limite, relevez également la taille maximale du corps de requête sur votre proxy inverse (par exemple `client_max_body_size` sous Nginx) ainsi que `api.bodyLimit` dans `config.yml` (s'il est activé), en prévoyant une marge pour l'encodage multipart. Redémarrez Studio puis actualisez votre navigateur après application des changements.

### Stockage et taille limite des artefacts de version

Les artefacts de build de version sont configurés indépendamment des téléversements utilisateurs : modifier `drive.default` ne déplace pas les artefacts (stockés par défaut dans `/app/storage/releases/artifacts`). Pour héberger les artefacts sur un stockage objet, référencez un disque privé `fs` ou `s3` existant sous `releases.artifact` :

```yaml
releases:
  maxArtifactSizeMB: 256 # Taille maximale d'un artefact de build en Mio (par défaut : 256)
  artifact:
    disk: s3
    prefix: releases/artifacts
```

- **Accessibilité depuis les deux niveaux** : le serveur Studio et le service d'aperçus hébergés doivent tous deux pouvoir lire le stockage des artefacts. Lorsqu'un disque émet des URL de téléchargement directes pour le navigateur, son domaine de stockage doit également être accessible depuis les navigateurs des utilisateurs.
- **Aucune migration automatique** : changer de disque ou modifier `prefix` ne copie pas les fichiers ni les artefacts existants. Copiez d'abord les objets existants en conservant leurs clés avant de mettre à jour `config.yml`. Même lorsque tout repose sur un stockage objet, maintenez le répertoire `storage` du conteneur Studio monté de manière persistante.

Après un changement de stockage, vérifiez l'accès de bout en bout en trois étapes :

1. Téléversez un fichier de test dans une tâche ou une entrée de base de connaissances, actualisez la page, puis téléchargez-le.
2. Lancez un build d'application et vérifiez que l'artefact se téléverse correctement.
3. Ouvrez l'aperçu de PR ou l'application de test correspondante et confirmez que le service d'aperçus hébergés télécharge l'artefact et démarre sans erreur.
