---
title: "Quels front-end, back-end et bases de données NocoBase 3 utilise-t-il ?"
deprecated: true
---

Les applications Core utilisent React côté front-end et Node.js côté serveur, avec Hono pour gérer les routes HTTP. L'interface par défaut suit les conventions de composants shadcn/ui. Réutilisez les composants applicatifs et la NocoBase UI Library, et personnalisez l'apparence via les thèmes. Voir [Runtime client](../../core/framework/runtime/client.md), [Runtime serveur](../../core/framework/runtime/server.md) et [Thèmes et styles](../../core/developing-apps/themes-and-styles.md).

Choisissez parmi les pilotes de base de données pris en charge : SQLite, PostgreSQL, MySQL/MariaDB, SQL Server et Oracle. Les pilotes Dameng, KingbaseES et OceanBase nécessitent la licence commerciale correspondante et comportent des restrictions liées au mode de compatibilité ou au statut expérimental. Voir [Prise en charge et compatibilité des bases de données](../../core/developing-apps/compatibility.md) pour les versions, les pilotes et les conditions.

Le modèle par défaut utilise SQLite, mais cela n'est pas obligatoire pour toutes les applications. Vous pouvez installer un autre pilote et configurer sa connexion lors de la création d'une application ; voir [Créer une application avec une autre base de données](../../core/developing-apps/database-configuration.md). Modifier une connexion ou un dialecte ne transfère pas les données existantes. Planifiez la [migration des données](backup-and-migration.md) séparément.
