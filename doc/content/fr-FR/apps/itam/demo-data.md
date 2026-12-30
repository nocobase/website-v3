---
title: "Données de démonstration"
description: "Essayez NocoITAM avec les données d’une entreprise fictive chargées au premier démarrage, et connectez-vous avec les comptes de démonstration pour découvrir chaque rôle."
---

Les données de démonstration remplissent NocoITAM avec le parc informatique d’une entreprise fictive, afin que vous puissiez explorer chaque page avant de saisir vos propres données.

## Charger les données de démonstration

Les données de démonstration sont ajoutées via le mécanisme de données d’exemple de NocoBase, une seule fois par instance :

- **Au premier démarrage** : démarrez avec `APP_SAMPLE_DATA=true`, ou définissez `app.sampleData: true` dans `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Les démarrages suivants ne les chargent pas de nouveau.
- **Plus tard, en développement** : sur une instance déjà démarrée, exécutez `pnpm nocobase db sample`.

La langue des données de démonstration suit la langue par défaut du système : une instance dont la langue par défaut est le chinois (simplifié ou traditionnel) reçoit des données en chinois simplifié, et toute autre instance reçoit des données en anglais. Par défaut, le système est en anglais ; pour charger les données en chinois simplifié, définissez d’abord `i18n.defaultLocale: zh-CN` dans `config.yml`, ou ajoutez `APP_DEFAULT_LOCALE=zh-CN` devant la commande de démarrage.

Le jeu de données comprend :

- une entreprise d’environ quarante personnes, avec des bureaux à Shanghai et Tokyo ;
- des équipements, accessoires, consommables, composants et licences (licences perpétuelles et abonnements), avec plusieurs années d’historique d’utilisation, de réparations et d’audits ;
- des bons de commande dans chaque statut, des réparations clôturées selon différents scénarios (certaines accompagnées d’un devis fournisseur et de l’avis d’Asset Steward sur le choix entre réparer ou remplacer), des tâches d’audit et des mises au rebut mises à la ferraille, données, vendues ou refusées ;
- un collaborateur sortant et deux nouveaux collaborateurs pas encore arrivés ;
- des plateformes Intune et Jamf de démonstration, afin de tester la revue MDM sans connecter de plateforme réelle ;
- des suggestions de l’**Approval assistant** et de **MDM difference follow-up**, des équipements sélectionnés par Asset Steward pour les nouveaux collaborateurs, ainsi que quelques exemples de conversations avec Asset Steward.

Le jeu de données contient volontairement plusieurs anomalies, telles que des prêts en retard, une licence surattribuée, des écarts d’audit et un ordinateur toujours détenu après le départ de son utilisateur. Toutes les dates sont calculées par rapport au jour du chargement des données. Les suggestions IA des données de démonstration sont préparées à l’avance, et aucun modèle n’est appelé lors de leur chargement. Les prix sont convertis dans la devise définie dans **Currency** ; les exemples de conversations ne sont ajoutés que lorsque cette devise correspond à la langue des données de démonstration (yuan pour le chinois, dollar américain pour l’anglais).

Lors du chargement des données de démonstration, si le fuseau horaire métier est toujours à sa valeur initiale, il est réglé sur celui des données de démonstration : heure de Shanghai pour le chinois, heure de l’Est des États-Unis pour l’anglais.

## Comptes de démonstration

L’identifiant du compte administrateur est `nocobase` et son mot de passe est `admin123`. Lors d’une installation avec Docker, l’administrateur est `admin`, avec le mot de passe affiché par l’installeur à la fin du processus. Dans les données de démonstration, ce compte dispose également du rôle **IT Asset Manager** et est responsable de certains achats, réparations, mises au rebut et audits, afin que son **Workbench** contienne lui aussi des tâches à traiter.

Les données de démonstration créent également les comptes IT suivants. Le mot de passe de chaque compte correspond à son identifiant suivi de `123`.

| Langue | IT Asset Managers | IT Support | Collaborateur sortant (connexion désactivée) |
| --- | --- | --- | --- |
| Chinois | `sunqiang` (孙强), `wujing` (吴静) | `zhouyu` (周宇) | `chenjie` (陈杰) |
| Anglais | `daniel` (Daniel Brooks), `emily` (Emily Carter) | `ryanm` (Ryan Mitchell) | `markt` (Mark Taylor) |

Connectez-vous avec le compte **IT Support** pour constater ce que ce rôle permet ou non de faire. Les autres employés figurent uniquement comme personnes dans le registre des actifs, sans compte utilisateur.

## Passer en production

Les données de démonstration ne peuvent pas être supprimées. Pour une utilisation réelle, démarrez NocoITAM sur une nouvelle base de données sans `APP_SAMPLE_DATA` ; consultez [Démarrer](get-started.md#install).

La [démo en ligne](https://solutions.nocobase.com/itam/) utilise les mêmes données de démonstration, générées par le plugin Demo Mode de NocoBase. Elle vous connecte automatiquement à un compte de démonstration, et les données sont réinitialisées chaque jour. Dans la démo en ligne, vous ne pouvez pas lancer de nouvelle conversation avec Asset Steward, mais vous pouvez consulter les conversations d’exemple.
