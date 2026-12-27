---
title: Stockage de fichiers
metaDescription: Découvrez le rôle du stockage de fichiers NocoBase, les moteurs pris en charge (disque local, compatible S3, Alibaba Cloud OSS), l'isolation des pièces jointes, l'aperçu navigateur et le contrôle des disques dans System settings.
---

Le **Stockage de fichiers** gère le stockage sous-jacent, le contrôle d'accès au téléchargement et l'aperçu dans le navigateur pour toutes les pièces jointes métier, ressources de marque et exports de votre application. Le code métier s'appuie sur une interface de fichiers unique et indépendante du fournisseur : développez localement sur disque et basculez vers S3 ou Alibaba Cloud OSS en production par simple configuration.

## Moteurs de stockage pris en charge

Déclarez vos disques sous `drive` dans `config.yml` (ou par variables d'environnement), puis redémarrez ou redéployez pour appliquer la configuration :

| Moteur | Usage recommandé | Paramètres clés |
| --- | --- | --- |
| **Système de fichiers local (`fs`)** | Développement local, serveurs mono-nœud ou volumes partagés (disque intégré `local` par défaut) | `location` (`storage/` par défaut), `visibility` (private / public) |
| **Compatible S3 (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS et autres stockages compatibles S3 | `bucket`, `region`, `endpoint` / `forcePathStyle` facultatifs, identifiants (ou rôle IAM) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud OSS | `bucket`, `region` (`oss-<region>`), `domain` HTTPS facultatif, AccessKey ou rôle RAM ECS (pas les deux) |

> [!TIP] Déploiements multi-instances
> Les nœuds conteneurisés et en cluster disposent de disques locaux isolés. Utilisez `s3`, `oss` ou un volume partagé pour les clusters de production multi-instances ; voir [Déploiement en cluster](../operations/cluster/overview.md).

## Isolation par permissions, aperçu navigateur et extraction de texte

- **Isolation des permissions par enregistrement** : NocoBase évite volontairement tout explorateur global regroupant les pièces jointes de tous les modules dans un seul dossier. N'importe quelle table métier peut recevoir des pièces jointes (avec progression de téléversement, reprise et annulation intégrées), et chaque téléchargement vérifie les droits sur l'enregistrement via des URL signées à courte durée de vie. En cas d'échec d'une écriture métier, les fichiers téléversés sont nettoyés automatiquement afin d'éviter les fichiers orphelins, et les fichiers gérés sont inclus dans les archives de sauvegarde unifiées.
- **Aperçu navigateur intégré et extraction de texte locale** : les images courantes, PDF, texte brut / Markdown, fichiers audio/vidéo ainsi que les documents **DOCX, XLSX et PPTX** s'affichent directement dans le navigateur, y compris lorsqu'il s'agit de fichiers privés authentifiés (les anciens formats `.doc/.xls/.ppt` basculent vers un aperçu externe uniquement pour les liens publics ; HTML, SVG et XML ne s'affichent jamais en ligne par sécurité). Le texte des PDF et des documents Office peut également être extrait localement dans un processus serveur isolé (sans jamais quitter votre infrastructure) pour alimenter la [base de connaissances](knowledge.md) et la recherche métier.

## Inspection et vérification des disques

Ouvrez **System settings › File storage** (`/main/settings/file-storage`) pour consulter en lecture seule les disques configurés et les fonctionnalités enregistrées (seuls des résumés d'emplacement masqués sont affichés, jamais les secrets bruts) :

![System settings › File storage affichant les disques configurés, leur visibilité, la taille maximale, le nombre de fonctionnalités et l'action Check](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v2.webp)

- **Vérification du stockage et de la connectivité** : contrôlez la visibilité de chaque disque, la taille maximale par fichier, le nombre d'utilisations et la source de configuration. Cliquez sur **Check** ou **Check all disks** pour lancer un test en quatre étapes dans `nocobase-check/` (écriture d'un fichier temporaire → relecture et vérification → génération d'URL de téléchargement → suppression du fichier temporaire) sans toucher aux fichiers métier ; chaque vérification est consignée dans les [journaux d'audit](audit-logs.md).
- **Fonctionnalités enregistrées** : basculez sur l'onglet **Features** pour auditer quels plugins et modules possèdent des tables de fichiers, sur quel disque ils écrivent, si les téléchargements requièrent une authentification ou utilisent des liens publics, ainsi que le nombre total et le volume des fichiers.

![System settings › File storage › Features listant les tables de pièces jointes enregistrées, leurs disques cibles et leurs politiques d'accès](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

## Limites opérationnelles

- **Changer le disque par défaut préserve l'historique** : modifier `drive.default` n'affecte que les nouveaux téléversements ; conservez les anciens disques dans `drive.disks` afin que les fichiers existants restent lisibles.
- **Aligner les limites de taille du proxy** : chaque disque applique `maxFileSizeMb` (`20 Mo` par défaut). Augmentez en conséquence les limites Nginx / Ingress (telles que `client_max_body_size`) lorsque vous relevez ce plafond.
- **La suppression d'enregistrements conserve les fichiers physiques par défaut** : supprimer un enregistrement de pièce jointe n'efface que les métadonnées pour éviter toute perte accidentelle de données ; le nettoyage explicite des objets est géré fonctionnalité par fonctionnalité lorsque cela est souhaité.
- **Permissions d'administration** : dans [Rôles et permissions](roles-and-permissions.md), la consultation de cet écran exige l'accès à la page **File storage** et la permission **View** ; exécuter des vérifications requiert en plus **Check storage**.

## Demander à votre agent de code de configurer le stockage ou d'ajouter des pièces jointes

```prompt
Ajoute un disque Alibaba Cloud OSS comme stockage par défaut dans config.yml (avec des identifiants fictifs et oss-cn-hangzhou), porte la limite par fichier à 50 Mo et conserve le disque local existant afin que les anciens fichiers restent accessibles.
```

```prompt
Ajoute le téléversement, la liste et l'aperçu navigateur de pièces jointes privées sur la page de détail Contrat en utilisant le disque par défaut sous contracts/, en autorisant le téléchargement uniquement aux membres habilités à consulter ce contrat.
```

## Documentation associée

- FAQ stockage objet : [Peut-on stocker les fichiers dans Alibaba Cloud OSS ou S3 ?](../../guides/faq/object-storage.md)
- Permissions et piste d'audit : [Rôles et permissions](roles-and-permissions.md) · [Journaux d'audit](audit-logs.md)
- Cluster et configuration : [Déploiement en cluster](../operations/cluster/overview.md) · [Configuration](../operations/configuration.md)
- Références développeur : [Développer › Stockage de fichiers](../../core/framework/file-storage.md) · [Gestion des fichiers](../../core/using-plugins/data-and-files/file-management.md)
