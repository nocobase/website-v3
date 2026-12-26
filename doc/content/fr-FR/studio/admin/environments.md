---
title: Environnements
metaDescription: Configurez des environnements hébergés Shared App Host et Docker, gérez la capacité hôte, les variables d'application de test, les validations protégées, les retours arrière et le cycle de vie des prévisualisations de PR.
---

La section **Environments** héberge les applications de prévisualisation de PR ainsi que les applications de test partagées de l'équipe, afin que développeurs, ingénieurs QA et parties prenantes puissent tester les modifications de code et les artefacts de version sur des URL dédiées, sans configurer d'environnement local.

![Modes d'exécution et politiques de cycle de vie des environnements de prévisualisation et de test](https://static-docs.nocobase.com/studio-en-environments-20261111-normal-2x.webp)

## Modes d'exécution

Les administrateurs créent et maintiennent les environnements de prévisualisation et de test dans **Environments**. Chaque environnement définit son propre modèle d'URL, ses variables d'environnement, son mode d'exécution et sa politique de capacité :

- **Shared App Host (In process)** : mode par défaut, conçu pour déployer des archives d'application. Studio héberge plusieurs applications au sein d'un sous-processus App Host mutualisé — léger, rapide à démarrer et parfaitement adapté aux prévisualisations de PR comme aux environnements de test standards.
- **Docker** : conçu pour déployer des artefacts d'image de conteneur, en exécutant chaque application de test dans son propre conteneur isolé.

Le mode d'exécution d'un environnement ne peut pas être modifié après sa création. Pour migrer d'archives applicatives vers des images de conteneur, créez un nouvel environnement de test Docker. Les applications de production tournent sur votre propre infrastructure plutôt que dans les environnements hébergés par Studio — consultez [Versions et déploiements](../release/overview.md).

### Ajouter un environnement Shared App Host

1. Dans **Environments**, cliquez sur **Add environment**, puis renseignez un nom et un identifiant (par exemple **Staging** et `staging`).
2. Choisissez l'usage (**Previews** ou **Testing**) et sélectionnez **In process** comme mode d'exécution.
3. Configurez le modèle d'URL publique — par exemple `https://apps.example.com/{appId}/` ou un modèle avec préfixe de chemin tel que `https://apps.example.com/test/{appId}/` (si vous utilisez des sous-domaines, préparez le DNS et les certificats TLS en amont et configurez votre proxy inverse pour transmettre les chemins correspondants).
4. Définissez la limite d'applications ainsi que les délais d'arrêt sur inactivité et de mise en veille prolongée selon vos besoins, puis enregistrez.

### Ajouter un environnement de test Docker

1. Vérifiez que l'hôte Studio peut communiquer avec le moteur Docker local. Activez Docker sous `releases` dans `config.yml`, précisez un port d'écoute (l'exemple ci-dessous suppose que le proxy inverse et Studio tournent sur le même hôte), puis redémarrez Studio :

   ```yaml
   releases:
     docker:
       enabled: true
       host: 127.0.0.1
       port: 13200
   ```

2. Dans **Environments**, ajoutez un environnement avec **Testing** comme usage et **Docker** comme mode d'exécution. Saisissez un modèle d'URL publique (par exemple `https://apps.example.com/{appId}/`) et configurez votre proxy inverse pour acheminer ce domaine directement vers le port d'écoute Docker (`127.0.0.1:13200` dans cet exemple — le port principal de Studio ne relaie pas ces requêtes).

   ![Sélectionner l'usage Testing, le mode d'exécution Docker et saisir le modèle d'URL publique](https://static-docs.nocobase.com/studio-en-test-host-20261218-c660b10226.webp)

3. Sélectionnez ou ajoutez un registre de conteneurs avec son URL, son espace de noms et ses identifiants de téléchargement (les images publiques acceptent le téléchargement anonyme), cliquez sur **Test connection**, puis enregistrez.
4. Déployez une version contenant un artefact d'image de conteneur. Studio effectue un contrôle d'état sur le nouveau conteneur pendant le déploiement ; en cas d'échec, le conteneur existant continue de servir le trafic sans interruption.

## Capacité Shared App Host

La carte **Shared App Host capacity** de la page **Environments** surveille la mémoire disponible et la charge de concurrence sur l'hôte. Les applications de prévisualisation et de test exécutées en mode *in process* partagent la mémoire de l'hôte Studio :

- Avant de démarrer toute application, Studio vérifie la capacité disponible.
- Lorsque la capacité devient insuffisante, Studio arrête automatiquement les applications inactives éligibles afin de libérer de la mémoire.
- Si aucune application inactive ne peut être récupérée, l'interface indique que la capacité est saturée. Réessayez plus tard, abaissez le plafond d'applications ou raccourcissez le délai d'arrêt sur inactivité, ou augmentez la mémoire de l'hôte en suivant [Matériel et planification de capacité](../setup/hardware.md).

## Gérer les applications de test

### Créer et déployer en continu

Créez des applications de test depuis **Environments** ou depuis la page **Releases** d'un projet, ou laissez votre pipeline CI en créer une automatiquement lors du premier téléversement d'artefact. La boîte de dialogue de déploiement propose trois approches : un prompt de configuration pour agent, la génération d'un workflow CI et des commandes CLI manuelles.

Pour des déploiements de test continus, choisissez des déclencheurs sur push de branche ou tag Git dans le panneau de déploiement, indiquez l'environnement de test cible et le répertoire applicatif, puis générez un workflow pour chaque déclencheur. Une fois déployée, ouvrez la fiche détaillée de l'application pour consulter l'historique des déploiements et les journaux de démarrage, ou pour l'arrêter, la réveiller ou la supprimer.

### Variables d'environnement et données d'exemple

Les variables définies au niveau de l'environnement s'appliquent à toutes les applications de cet environnement ; les variables applicatives portant le même nom remplacent les valeurs de l'environnement. Si des variables obligatoires manquent lors d'un déploiement, la page de déploiement les signale directement.

Lorsque **Load sample data on deploy** est activé sur un environnement, les déploiements initiaux comme les redéploiements chargent toutes les données d'exemple non encore insérées. Pour désactiver les données d'exemple sur une seule application, définissez `APP_SAMPLE_DATA=false` dans ses variables et cliquez sur **Apply & restart**.

Par exemple, pour connecter une application de test d'inventaire à une base PostgreSQL dédiée :

1. Provisionnez la base de test et un utilisateur disposant des droits de lecture/écriture.
2. Ouvrez l'application de test sous **Releases**, passez à l'onglet **Variables**, et vérifiez les variables déclarées par l'artefact ainsi que les pilotes de base de données embarqués dans l'application.
3. Renseignez les paramètres de connexion à la base et ajoutez `DB_PASSWORD` marqué comme secret :

   ```dotenv
   DB_DIALECT=postgres
   DB_HOST=db.example.com
   DB_PORT=5432
   DB_DATABASE=inventory_test
   DB_USERNAME=inventory_app
   ```

4. Cliquez sur **Apply & restart**, vérifiez dans les journaux de démarrage que la connexion à la base s'établit proprement, puis créez un enregistrement dans l'application et actualisez la page pour confirmer la persistance.

![Vérifier les variables de l'application et cliquer sur Apply & restart](https://static-docs.nocobase.com/studio-en-app-vars-20261119-6810922c1e.webp)

Les variables applicatives ne s'appliquent qu'à cette application de test précise. Si vous devez conserver des données SQLite existantes avant de changer de base de données, migrez-les manuellement au préalable.

## Validations de déploiement et retour arrière

### Environnements protégés et validations

Pour les environnements de test partagés critiques, activez **Protected** dans les paramètres de l'environnement et désignez des approbateurs :

- Lorsqu'un membre disposant du droit de déploiement soumet une demande, un autre approbateur examine l'application cible et l'artefact dans sa [boîte de réception](../use/my-tasks.md#inbox) et valide le déploiement. Les approbateurs désignés peuvent déployer directement.
- Les déploiements initiés par un agent héritent des autorisations du membre déclencheur, mais toute validation doit obligatoirement être effectuée par un humain.
- Dans les environnements non protégés, Studio conserve les identifiants administrateur initiaux générés automatiquement jusqu'à la suppression de l'application. Dans les environnements protégés, copiez ces identifiants dans le gestionnaire de mots de passe de votre équipe, cliquez sur **I've saved it**, puis confirmez une seconde fois — Studio purge alors immédiatement les identifiants stockés.

### Revenir à une version antérieure

Sélectionnez n'importe quelle version précédente dans l'onglet **Deployment history** d'une application de test pour effectuer un retour arrière, ou exécutez `nb-studio app rollback` en CLI. Les retours arrière obéissent aux mêmes règles de validation que les déploiements sur cet environnement.

> [!NOTE]
> Un retour arrière restaure uniquement la version de l'application et n'annule pas les modifications de base de données. Sauvegardez vos données de test avant de déployer des changements de schéma. Une fois le retour arrière terminé, les badges de déploiement de test sur les tâches sont recalculés automatiquement, tandis que le statut d'achèvement des tâches reste inchangé.

<span id="preview-lifecycle"></span>

## Cycle de vie des applications de prévisualisation

Consultez toutes les URL de prévisualisation de PR et leurs statuts de build dans un environnement hébergé configuré avec l'usage **Previews**, ou pour un projet donné sous **Releases › Previews** (voir [Prévisualisations de PR](../configure/pr-previews.md) pour configurer les builds de prévisualisation).

![Consulter les prévisualisations de PR et leurs statuts de build](https://static-docs.nocobase.com/studio-en-previews-20261111-normal-2x.webp)

L'environnement de prévisualisation intégré de Studio applique par défaut les règles de cycle de vie suivantes (ajustables dans les paramètres de capacité et d'inactivité de l'environnement) :

| Déclencheur | Comportement du système |
| --- | --- |
| 10 minutes d'inactivité | Arrête le processus de l'application pour libérer la mémoire ; la réveille automatiquement à la visite suivante |
| 24 heures d'inactivité | Passe en veille prolongée et supprime les fichiers extraits tout en conservant la configuration et les données (la visite suivante est légèrement plus longue le temps de préparer de nouveau les fichiers) |
| PR fusionnée, fermée ou détruite manuellement | Supprime définitivement l'application de prévisualisation et ses données |

Par défaut, jusqu'à 20 applications de prévisualisation sont conservées simultanément. Pour un usage à l'échelle de l'équipe, configurez un domaine de prévisualisation dédié et un utilisateur système restreint — consultez la [référence de configuration](../reference/config.md#previews-and-release-artifacts).
