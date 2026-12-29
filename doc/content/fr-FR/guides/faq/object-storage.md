---
title: "Les fichiers peuvent-ils être stockés sur Alibaba Cloud OSS ou un autre stockage objet ?"
deprecated: true
---

Oui. La bibliothèque de stockage de Core fournit un pilote natif `oss` ainsi qu'un pilote `s3` pour les services compatibles S3. Le plugin de fichiers ajoute la gestion des enregistrements de fichiers, les téléversements, les téléchargements et le contrôle d'accès par-dessus les pilotes de stockage. Voir [Stockage de fichiers et pilotes](../../core/framework/file-storage.md) et [Gestion des fichiers](../../core/using-plugins/data-and-files/file-management.md).

Pour Alibaba Cloud OSS, ajoutez un disque avec `driver: oss` sous `drive.disks`, configurez son bucket, sa région et ses identifiants côté serveur, puis sélectionnez-le via `drive.default` ou la configuration de fichiers de la fonctionnalité métier. Utilisez des identifiants AccessKey ou un rôle RAM ECS lorsque le runtime satisfait ses prérequis. Consultez la [configuration du pilote OSS](https://github.com/nocobase/nocobase/blob/2d79f24347b38e9286ffc5eac0ba451d7dae2841/packages/libs/drive/skills/nocobase-drive/references/oss.md) pour connaître les champs et exigences réseau.

Conservez les clés dans la configuration côté serveur. Configurez séparément les politiques d'accès du bucket et les permissions de fichiers de l'application, puis vérifiez les téléversements, les téléchargements et le refus d'accès pour les utilisateurs non autorisés. Modifier le disque par défaut n'affecte que les nouvelles opérations de fichiers qui utilisent ce disque par défaut ; cela ne déplace pas les objets existants et ne met pas à jour les enregistrements de fichiers. Une migration exige également la copie des objets et la mise à jour des enregistrements.
