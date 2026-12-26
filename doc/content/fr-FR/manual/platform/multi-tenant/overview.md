---
title: Vue d'ensemble
metaDescription: "Vue d'ensemble de la Multi-tenant Platform NocoBase Enterprise : isolation un locataire, une application combinée aux licences multi-portails, rôles fournisseur vs locataire, trois modèles de livraison, tableau de bord d'exploitation et assistant IA intégré."
minimumEdition: enterprise
---

Lorsqu'un éditeur logiciel (ISV) ou une direction informatique doit livrer une même application métier à plusieurs clients ou filiales indépendants — avec données, fichiers et configuration isolés, licences modulaires souples avec contrôle d'expiration et fenêtres de mise à niveau propres à chaque client — utilisez la **Multi-tenant Platform** de NocoBase.

> [!NOTE] Une plateforme d'exploitation autonome et dédiée
> Contrairement à [Multi-portal](../multi-portal.md) et [Multi-app](../multi-app.md), qui s'activent à l'intérieur d'une application métier, la **Multi-tenant Platform** est un plan de contrôle Enterprise autonome (déployé via une image conteneur + une License Key) conçu pour les équipes d'exploitation, de release, SRE et de support du fournisseur — et non une page de paramètres dans une application métier. Pour comparer les trois architectures, consultez la [Vue d'ensemble de la plateforme](../overview.md).

![Tableau de bord de la Multi-tenant Platform affichant le nombre total de locataires, les instances actives, les anomalies de provisionnement, les expirations à 30 jours, les utilisateurs actifs, les tâches classées par catégorie, la courbe d'activité sur 12 semaines et les nœuds de déploiement](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-overview.webp)

## Un locataire, une application + licences multi-portails

NocoBase met en œuvre le multi-tenant selon une architecture **un locataire, une application** (*one-tenant-one-app*) : le fournisseur maintient un seul produit applicatif locataire tandis que la plateforme provisionne une instance d'exécution isolée pour chaque client.

- **Isolation des données et du runtime** : chaque client dispose de sa propre base de données (ou d'un schéma PostgreSQL / KingbaseES dédié), de sa configuration, de son stockage de fichiers et de son URL. Un pic de trafic ou un incident de mise à niveau chez un client n'affecte jamais les autres.
- **Commercialiser par pack de modules avec Multi-portal** : regroupez vos modules dans l'application locataire à l'aide de [Multi-portal](../multi-portal.md) (par exemple Equipment Ops, Spare Parts, Quality Inspection et Field Service). Cochez les portails souscrits par le client lors du provisionnement ; tout module ajouté par la suite prend effet **en moins de 30 secondes** sans redéployer de code.

| Client d'exemple | Pack de portails souscrit | Ce que le client voit après connexion |
| --- | --- | --- |
| East China Precision | Equipment Ops, Spare Parts, Field Service | Trois cartes de portails sous licence dans son espace de travail |
| Hengyuan Logistics | Equipment Ops, Spare Parts | Deux portails uniquement ; les modules additionnels apparaissent à chaud dès qu'ils sont ajoutés à la licence |

## Console fournisseur vs application locataire

| Dimension | Plateforme fournisseur (une console) | Application locataire (une par client) |
| --- | --- | --- |
| **Utilisateurs** | Administrateurs fournisseur, gestionnaires de releases, exploitation, SRE et support | Administrateurs locataires et collaborateurs de chaque client |
| **Responsabilités** | Publier les versions, structurer les packs de portails, provisionner et renouveler les locataires, exécuter les mises à niveau progressives, superviser les nœuds/sauvegardes et réaliser le dépannage audité en lecture seule | Exécuter les workflows métier quotidiens, accéder aux portails sous licence et gérer les utilisateurs et rôles propres au client |
| **Propriété des données** | Stocke l'inventaire des locataires, l'état des licences, les comptes et la télémétrie — **ne stocke jamais les données métier clients** | Stocke l'intégralité de la base métier et des fichiers téléversés du client |

::figure multi-tenant-roles | La plateforme administre tous les locataires de manière centralisée ; chaque locataire exécute sa propre instance applicative avec uniquement ses portails sous licence activés.

## Trois modèles de livraison

Combinez librement l'**hébergement sur la plateforme** et l'**auto-hébergement chez le client** au sein d'une même console :

::figure multi-tenant-deployment | Les locataires hébergés sur la plateforme s'exécutent sur des nœuds locaux ou distants derrière l'adresse de la plateforme ; les locataires auto-hébergés fonctionnent sur le serveur propre du client.

- **Hébergé sur la plateforme · Nœud local** : intégré au conteneur de la plateforme pour provisionner des locataires immédiatement, avec sauvegardes quotidiennes automatiques et restauration automatique en cas d'échec de mise à niveau.
- **Hébergé sur la plateforme · Nœuds distants** : rattachez des serveurs Linux supplémentaires à mesure que le nombre de locataires augmente ou lorsque certains clients exigent du matériel dédié — les clients continuent d'accéder au domaine unifié de la plateforme, avec les mêmes sauvegardes automatiques (synchronisées par défaut vers le stockage de la plateforme) et la migration entre nœuds.
- **Auto-hébergé chez le client (déploiement privé)** : pour les clients imposant un hébergement sur site, enregistrez le locataire dans la plateforme et exportez les fichiers signés de **licence hors ligne** et d'environnement ; les renouvellements et ajouts de portails nécessitent uniquement l'émission d'un fichier de licence mis à jour.

## Trois frontières de permissions

- **Administrateurs locataires** (définis sur la plateforme) : déterminent qui peut se connecter à ce locataire en tant qu'administrateur via le SSO plateforme (**laissez le rôle plateforme vide** — les rôles plateforme contrôlent uniquement l'accès à la console fournisseur).
- **Portails et quotas** (définis sur la plateforme) : précisent quels portails, plafonds d'utilisateurs internes/externes et date d'expiration le client a souscrits.
- **Permissions métier internes** (définies dans l'application locataire) : déterminent quel collaborateur peut ouvrir quel portail et accéder à quels enregistrements — entièrement sous le contrôle du client. Par exemple, activer Equipment Ops pour la société A lui attribue le module ; l'administrateur de la société A décide ensuite quels employés peuvent modifier les données ou simplement les consulter.

## Assistant IA intégré

Une fois un service de modèle configuré, le bouton **Assistant** de la barre supérieure et les outils IA intégrés aident à diagnostiquer les échecs de provisionnement ou de mise à niveau, rédiger les notes de version, évaluer l'impact d'une mise à niveau entre versions et préparer les rappels de renouvellement ou avis de mise à jour clients — en masquant automatiquement les données sensibles tout en exigeant une confirmation humaine pour toute action sensible.

## Feuille de route des guides

Multi-tenant est une solution Enterprise — [contactez l'équipe NocoBase](https://www.nocobase.com/contact/) pour obtenir l'image conteneur de la plateforme et votre License Key. Suivez les 7 guides dans l'ordre de déploiement :

1. **[Déploiement et configuration initiale](deploy.md)** : dimensionnement, installation, configuration initiale (Licence, marque blanche, fuseau horaire), sondes de santé et mises à niveau de la plateforme.
2. **[Développer des applications locataires](tenant-app.md)** : activation des capacités d'application locataire, découpage des modules commercialisables avec Multi-portal, règles de développement et de migration, et vérifications avant publication.
3. **[Releases et mises à niveau](releases.md)** : téléversement de versions, gestion du catalogue de portails et des packs types, passage de Testing à Released, mises à niveau par lots, restauration automatique et retour arrière sous 30 jours.
4. **[Gestion des locataires](tenants.md)** : provisionnement en quatre étapes (production, test avec isolation sortante et livraison privée hors ligne), mises à jour de licence à chaud en 30 secondes, protection en lecture seule à expiration, dépannage audité et récupération depuis la corbeille.
5. **[Nœuds de déploiement](nodes.md)** : gestion des nœuds locaux et distants, mode maintenance, exploitation des instances, et rattachement ou maintenance des nœuds distants.
6. **[Sauvegardes et alertes](backups-and-alerts.md)** : sauvegardes à deux niveaux et enregistrement des sauvegardes externes, ainsi qu'alertes regroupées par cause racine et mises en silence.
7. **[Sécurité et permissions](security-and-permissions.md)** : politiques de connexion et de sécurité, et les 5 rôles fournisseur prédéfinis avec cloisonnement par périmètre de locataires.
