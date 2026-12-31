---
title: Stockage de fichiers
metaDescription: Découvrez le rôle du stockage de fichiers NocoBase, les moteurs pris en charge (disque local, compatible S3, Alibaba Cloud OSS), l'isolation des pièces jointes, l'aperçu navigateur ainsi que la gestion et la vérification des disques dans System settings.
---

Le **Stockage de fichiers** gère le stockage sous-jacent, le contrôle d'accès au téléchargement et l'aperçu dans le navigateur pour toutes les pièces jointes métier, ressources de marque et exports de votre application. Le code métier s'appuie sur une interface de fichiers unique et indépendante du fournisseur : développez localement sur disque et basculez vers S3 ou Alibaba Cloud OSS en production par simple configuration.

## Moteurs de stockage pris en charge

Les administrateurs ajoutent et modifient les disques dans **System settings › File storage**, et les changements s'appliquent dès l'enregistrement sans redémarrage. Vous pouvez également déclarer des disques sous `drive` dans `config.yml` ; ces modifications nécessitent un redémarrage :

| Moteur | Usage recommandé | Paramètres clés |
| --- | --- | --- |
| **Système de fichiers local (`fs`)** | Développement local, serveurs mono-nœud ou volumes partagés (disque intégré `local` par défaut) | `visibility` (private / public). Un disque local ajouté depuis la page est toujours stocké dans `storage/uploads/<name>` ; pour utiliser un autre répertoire ou un volume monté, définissez `location` dans `config.yml` |
| **Compatible S3 (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS et autres stockages compatibles S3 | `bucket`, `region`, `endpoint` / `forcePathStyle` facultatifs, identifiants (ou rôle IAM) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud OSS | `bucket`, `region` (`oss-<region>`), `domain` HTTPS facultatif, AccessKey ou rôle RAM ECS (pas les deux) |

> [!TIP] Déploiements multi-instances
> Les nœuds conteneurisés et en cluster disposent de disques locaux isolés. Utilisez `s3`, `oss` ou un volume partagé pour les clusters de production multi-instances ; voir [Déploiement en cluster](../operations/cluster/overview.md).

## Isolation par permissions, aperçu navigateur et extraction de texte

- **Isolation des permissions par enregistrement** : NocoBase évite volontairement tout explorateur global regroupant les pièces jointes de tous les modules dans un seul dossier. N'importe quelle table métier peut recevoir des pièces jointes (avec progression de téléversement, reprise et annulation intégrées), et chaque téléchargement vérifie les droits sur l'enregistrement via des URL signées à courte durée de vie. En cas d'échec d'une écriture métier, les fichiers téléversés sont nettoyés automatiquement afin d'éviter les fichiers orphelins, et les fichiers gérés sont inclus dans les archives de sauvegarde unifiées.
- **Aperçu navigateur intégré et extraction de texte locale** : les images courantes, PDF, texte brut / Markdown, fichiers audio/vidéo ainsi que les documents **DOCX, XLSX et PPTX** s'affichent directement dans le navigateur, y compris lorsqu'il s'agit de fichiers privés authentifiés (les anciens formats `.doc/.xls/.ppt` basculent vers un aperçu externe uniquement pour les liens publics ; HTML, SVG et XML ne s'affichent jamais en ligne par sécurité). Le texte des PDF et des documents Office peut également être extrait localement dans un processus serveur isolé (sans jamais quitter votre infrastructure) pour alimenter la [base de connaissances](knowledge.md) et la recherche métier.

## Gérer les disques de stockage

Ouvrez **System settings › File storage** (`/main/settings/file-storage`) pour gérer les disques de stockage et voir quelles fonctionnalités stockent des fichiers. La page n'affiche jamais les secrets enregistrés.

- **Ajouter un stockage** : choisissez un disque local, un stockage compatible S3, Alibaba Cloud OSS ou un type fourni par un plugin, puis renseignez ses paramètres. Avant d'enregistrer, le serveur écrit, relit, crée un lien et supprime un fichier temporaire avec ces paramètres. Si une étape échoue, rien n'est enregistré.
- **Modifier** : le type, le répertoire d'un disque local ainsi que le bucket et la région S3 ou OSS ne peuvent plus être modifiés après l'ajout du disque ; ajoutez plutôt un autre disque. Si le disque contient déjà des fichiers, le serveur en lit également un avant d'enregistrer afin qu'une modification ne rende pas les anciens fichiers illisibles.
- **Définir par défaut** : le disque est vérifié au préalable et le disque par défaut ne change pas si la vérification échoue. Après bascule, les nouveaux téléversements qui suivent le disque par défaut vont vers le nouveau disque, tandis que les fichiers existants restent en place et demeurent téléchargeables. Seul un disque privé peut être défini par défaut.
- **Changer la visibilité** : tout disque autre que le disque par défaut et le disque intégré `local` peut basculer entre privé et public. Ce changement ne met pas à jour en masse les permissions des fichiers existants, mais il peut influencer qui peut les ouvrir : une fois le disque public, d'anciens fichiers privés risquent d'être exposés et les nouveaux téléversements seront aussi publics ; une fois privé, d'anciens liens publics peuvent cesser de fonctionner et l'adresse publique d'un disque local n'est plus servie. Avant de rendre un disque public, assurez-vous qu'il ne contient rien devant rester privé.
- **Disque intégré `local`** : qu'il soit ou non le disque par défaut, seule sa taille maximale par fichier peut être modifiée, et il ne peut pas être supprimé.
- **Restaurer les paramètres du déploiement** : rétablit les paramètres déployés d'un disque issu du déploiement qui a été modifié depuis cette page. Là aussi, le disque est vérifié avant restauration.

![System settings › File storage : 1 boutons pour vérifier tous les disques et ajouter un stockage, 2 résultat de la vérification de chaque disque, 3 menu de ligne avec les actions d'un disque](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v3.webp)

### Vérifier qu'un disque fonctionne

Lorsqu'une personne disposant de la permission **Check storage** ouvre la page, chaque disque entièrement configuré n'ayant pas encore de résultat est vérifié une fois automatiquement. Vous pouvez aussi cliquer à tout moment sur **Check storage** dans le menu de la ligne d'un disque, ou sur **Check all disks**. Une vérification se limite à écrire, lire et supprimer un fichier temporaire dans le répertoire `nocobase-check/` du disque, sans jamais toucher aux fichiers métier, et est consignée dans les [journaux d'audit](audit-logs.md). Dans un déploiement multi-instances, seule l'instance qui répond est vérifiée.

### Disques ne pouvant pas être supprimés

Les disques intégrés ainsi que les disques définis dans le code de l'application ou dans `config.yml` n'ont pas d'action **Delete**.

Pour un disque ajouté sur la page, **Delete** est indisponible (la page en indique la raison) lorsque :

- c'est le disque par défaut ;
- un paramètre le référence, par exemple le disque des artefacts de build ou des sauvegardes dans l'hébergement d'applications ;
- une fonctionnalité y stocke de nouveaux fichiers ou des fichiers y sont encore présents ;
- les fichiers d'une fonctionnalité n'ont pas pu être comptabilisés.

Supprimer un disque ne retire que sa configuration ; aucun fichier n'est déplacé.

### Voir quelles fonctionnalités stockent des fichiers

L'onglet **Features** liste chaque fonctionnalité qui stocke des fichiers, le disque utilisé, si les téléchargements requièrent connexion et permission, ainsi que le nombre et la taille totale des fichiers. Lorsque les plugins correspondants sont activés, les exports d'audit et les artefacts de build de l'hébergement d'applications y figurent également.

![System settings › File storage › Features : 1 onglet Features, 2 disque utilisé par chaque fonctionnalité, 3 méthode de téléchargement, 4 nombre et taille totale des fichiers](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-features-v3.webp)

## Limites opérationnelles

- **Changer le disque par défaut laisse les fichiers existants intacts** : seuls les nouveaux téléversements vont vers le nouveau disque. Les fichiers existants continuent d'être lus depuis leur disque d'origine, ce qui explique pourquoi la page empêche de supprimer un disque contenant encore des fichiers. Les disques déclarés dans `config.yml` ne bénéficient pas de cette protection : ne supprimez pas manuellement un disque tant qu'il est encore utilisé.
- **Aligner les limites de taille du proxy** : chaque disque applique `maxFileSizeMb` (`20 Mo` par défaut). Augmentez en conséquence les limites Nginx / Ingress (telles que `client_max_body_size`) lorsque vous relevez ce plafond.
- **La suppression d'enregistrements conserve les fichiers physiques par défaut** : supprimer un enregistrement de pièce jointe n'efface que les métadonnées pour éviter toute perte accidentelle de données ; le nettoyage explicite des objets est géré fonctionnalité par fonctionnalité lorsque cela est souhaité.
- **Permissions d'administration** : dans [Rôles et permissions](roles-and-permissions.md), ouvrir cette page requiert l'accès à la page **File storage** et **View**. Vérifier un disque requiert **Check storage**. Ajouter, modifier ou supprimer des disques et choisir le disque par défaut requiert **Configure storage**, une permission sensible à réserver aux administrateurs chargés de l'exploitation.

## Demander à votre agent de code de configurer le stockage ou d'ajouter des pièces jointes

Vous pouvez effectuer cette configuration directement depuis la page. Si vous préférez conserver les paramètres de stockage dans votre déploiement, demandez à votre agent de code de modifier `config.yml` :

```prompt
Ajoute un disque Alibaba Cloud OSS comme stockage par défaut dans config.yml (avec des identifiants fictifs et oss-cn-hangzhou), porte la limite par fichier à 50 Mo et conserve le disque local existant afin que les anciens fichiers restent accessibles.
```

```prompt
Ajoute le téléversement, la liste et l'aperçu navigateur de pièces jointes privées sur la page de détail Contrat en utilisant le disque par défaut sous contracts/, en autorisant le téléchargement uniquement aux membres habilités à consulter ce contrat.
```

## Documentation associée

- Permissions et piste d'audit : [Rôles et permissions](roles-and-permissions.md) · [Journaux d'audit](audit-logs.md)
- Cluster et configuration : [Déploiement en cluster](../operations/cluster/overview.md) · [Configuration](../operations/configuration.md)
- Référence développeur : [Développer › Stockage de fichiers](../../develop/app/server/file-storage.md)
