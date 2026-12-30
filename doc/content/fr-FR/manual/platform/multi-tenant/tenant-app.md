---
title: Développer des applications locataires
metaDescription: "Développez et empaquetez une application locataire NocoBase Enterprise pour la Multi-tenant Platform : activez la capacité tenant, découpez les modules commercialisables avec Multi-portal, respectez les règles de chemins et de migrations, et exécutez les vérifications avant publication."
minimumEdition: enterprise
---

Une application locataire est une application NocoBase 3 Enterprise standard. Vous maintenez une seule base de code, compilez une archive de version immuable (`dist.tar.gz`) et la téléversez sur la Multi-tenant Platform pour provisionner des instances clients isolées.

## Activer la capacité d'application locataire

Dans un dossier vide ou dans l'espace de travail d'une application Enterprise existante, demandez à votre agent de code d'initialiser un projet à partir du modèle Enterprise `tenant` ou d'activer `tenant` sur place — cela câble en une étape le SSO plateforme, la synchronisation de licence locataire et la déclaration `NOCOBASE_TENANT_ID` (les commandes CLI manuelles sont repliées en bas de page).

> [!NOTE] Évitez les déclarations en double de NOCOBASE_TENANT_ID
> La capacité `tenant` déclare automatiquement `NOCOBASE_TENANT_ID` — supprimez toute déclaration manuelle antérieure sous peine d'échec au démarrage. La plateforme valide cette déclaration lors du téléversement et rejette les archives qui l'omettent.

Le modèle Enterprise standard `tenant` couvre les locataires **hébergés par la plateforme** : synchronisation de licence en ligne, SSO plateforme, attribution des portails à chaud et mises à niveau de version. Les fonctions suivantes exigent en plus que la version de l'application prenne en charge le protocole correspondant. Le modèle ne les inclut pas actuellement : implémentez-les et vérifiez-les avant de les proposer à vos clients :

- **Déploiement privé** : importer et valider les licences hors ligne
- **Réinitialisation du mot de passe administrateur initial** : appliquer la réinitialisation du mot de passe administrateur local demandée par la plateforme
- **Dépannage en lecture seule** : accepter l'accès audité en lecture seule du personnel de la plateforme
- **Utilisateurs actifs sur 7 jours** : transmettre leur nombre lors de la synchronisation de licence
- **Isolation sortante des locataires de test** : déclarer `NOCOBASE_TEST_COPY` et bloquer les messages sortants et les appels externes lorsque cette variable est définie

## Découper les modules commercialisables avec Multi-portal

Pour commercialiser vos modules métier selon le contrat et activer des modules complémentaires à chaud, demandez à votre agent de code d'activer [Multi-portal](../multi-portal.md) **après** avoir activé `tenant`, puis ajoutez chaque module en tant que portail (consultez [Multi-portal](../multi-portal.md) pour la création et le développement de portails). Respectez trois règles de publication pour la Multi-tenant Platform :

- **Non installé par défaut** : conservez `defaultInstalled: false` lors de l'enregistrement côté serveur afin que la plateforme installe automatiquement les portails sous licence ; les portails non installés renvoient `404` sur `/api/portals/<key>`.
- **Métadonnées de portail, dépendances d'exécution et clés stables** : déclarez `nocobase.portal` dans le `package.json` de chaque portail et listez le portail dans les `dependencies` d'exécution à la racine afin que les imports alimentent automatiquement le **Portal catalog** ; ne modifiez jamais `nocobase.portal.key` après publication.
- **Dépendances inter-portails explicites** : déclarez `dependencies` lorsqu'un portail s'appuie sur les tables ou services d'un autre portail.

## Quatre règles de développement et de migration

Parce qu'une même archive s'exécute sur de nombreuses instances clients et bases de données isolées :

- **Neutralité des chemins et des origines** : ne codez jamais `/main` ni un domaine client en dur dans les routes, liens, appels API ou rappels. Utilisez `useApiClient()` (`usePortalApi()` dans les portails) côté client et construisez les URL côté serveur à partir de `app.config.get('app.publicOrigin')` et `app.config.get('app.publicBasePath')`. N'incluez jamais `config.yml`, `.env` ni `storage/` dans l'archive.
- **Séparer identité et permissions, et préserver la récupération locale** : le SSO plateforme prouve uniquement l'identité — appliquez les contrôles d'authentification et d'autorisation sur chaque point de terminaison métier. Gardez `<base-path>/login?auth=local` opérationnel pour la récupération d'urgence et redirigez la déconnexion locale vers `/login?signedOut=1`.
- **Migrations publiées immuables** : ne modifiez et ne renommez jamais des fichiers de migration déjà livrés ; placez vos correctifs dans de nouvelles migrations et appliquez le schéma *expand-and-contract* pour les changements de colonnes cassants. Placez les pilotes de base de données pris en charge (PostgreSQL / MySQL) dans les `dependencies` racine et évitez les références inter-schémas sous isolation par schéma PostgreSQL.
- **Seeds idempotents et données de démonstration isolées** : les seeds standard n'insèrent que les enregistrements de référence indispensables sans écraser les modifications clients ; marquez les seeds de démonstration avec `sample: true` (les locataires hébergés/production laissent `APP_SAMPLE_DATA` désactivé).

<span id="build-and-pre-release-checks"></span>

## Compilation et vérifications avant publication

Incrémentez `version` dans `package.json` avant chaque build (les versions téléversées sont immuables), puis compilez `storage/exports/dist.tar.gz` en ciblant l'OS, l'architecture CPU et la version majeure de Node.js du nœud de destination. Confirmez localement trois vérifications avant le téléversement :

1. La vérification de types, le linter, les tests et la vérification de configuration réussissent tous ;
2. L'archive ne contient ni `.env`, ni `config.yml`, ni `storage/`, et `dist/variables.json` déclare bien `NOCOBASE_TENANT_ID` (exécutez la vérification d'archive de portails si elle est configurée ; pour les cibles PostgreSQL, confirmez que les capacités de sauvegarde et restauration de schéma renvoient `true`) ;
3. Démarrez le build sous un `APP_BASE_PATH` différent de `/main` pour valider routes et API, puis vérifiez que les migrations de base de données réussissent à la fois sur une base vide et sur une copie de la version précédente.

Téléversez manuellement ou poussez via CI dans [Releases et mises à niveau](releases.md), puis validez le SSO réel et l'attribution de licences de portails sur un locataire de test.

## Adapter et empaqueter avec un agent de code

Adressez-vous directement à votre agent de code dans l'espace de travail de l'application locataire :

```prompt
Adaptez cette application Enterprise pour la Multi-tenant Platform :
- Activez la capacité tenant et vérifiez qu'il n'existe aucune déclaration en double de NOCOBASE_TENANT_ID ;
- Activez Multi-portal et générez les portails Equipment Ops et Spare Parts avec defaultInstalled: false ;
- Vérifiez qu'aucune route ni aucun callback ne contient /main en dur et marquez les seeds de démonstration avec sample: true ;
- Incrémentez la version, compilez dist.tar.gz pour linux-x64 et Node.js 24, puis exécutez les vérifications avant publication.
```

<details>
<summary>Référence CLI manuelle (cliquer pour développer)</summary>

Lorsque vous travaillez sans agent de code ou que vous configurez vos pipelines CI :

1. **Créer ou activer la capacité `tenant`** :
   ```bash
   # Nouveau projet
   pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
   cd my-tenant-app && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check

   # Application Enterprise existante
   pnpm app:enable tenant && pnpm app:enable tenant --apply
   pnpm install && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check
   ```

   `--dialect` sélectionne la base de données cible et déplace son pilote dans les `dependencies` racine, afin qu'il soit inclus dans l'archive. L'exemple utilise `sqlite` ; remplacez-le au besoin par `postgres`, `mysql` ou une autre base. Sans cette option, les scripts et la CI s'arrêtent avec `DIALECT_REQUIRED`. Pour une base autre que SQLite, renseignez `database.connections.main` dans `config.yml` avant d'exécuter `config check`. Si une application existante possède déjà un `config.yml`, indiquez la base qu'elle utilise actuellement.

2. **Activer Multi-portal et générer un portail** :
   ```bash
   pnpm app:enable multi-portal && pnpm app:enable multi-portal --apply
   pnpm install
   pnpm create @nocobase/portal@beta inventory \
     --title 'en-US=Spare Parts' --title 'zh-CN=备件库存' --icon Warehouse
   ```
3. **Compiler l'archive et exécuter les vérifications avant publication** :
   ```bash
   pnpm typecheck && pnpm lint && pnpm test && pnpm nocobase config check --no-connect
   pnpm build --target linux-x64 --node-version 24 --tar
   pnpm check:portal-archive storage/exports/dist.tar.gz   # si configuré dans votre dépôt
   node dist/cli/index.js backup capabilities --json      # vérifier schemaBackup/schemaRestore pour PostgreSQL
   ```

</details>
