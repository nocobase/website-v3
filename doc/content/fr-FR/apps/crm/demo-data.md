---
title: "Données de démonstration"
description: "Essayez NocoCRM avec les données d'une équipe commerciale fictive chargées dès le premier démarrage, et connectez-vous en tant que commercial de démonstration."
---

Les données de démonstration peuplent NocoCRM avec l'activité d'une équipe commerciale fictive, afin que vous puissiez tester chaque page avant de saisir vos propres données : leads, opportunités, entreprises, contacts, tâches, validations, conversations par e-mail et sur WhatsApp, ainsi que les suggestions des agents.

## Ajouter les données de démonstration

Les données de démonstration sont injectées via le mécanisme d'échantillons de NocoBase, une seule fois par système :

- **Au premier démarrage** : lancez l'application avec `APP_SAMPLE_DATA=true`, ou définissez `app.sampleData: true` dans `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Les démarrages suivants ne les réinjectent pas.
- **Plus tard, en développement** : sur un système déjà démarré, exécutez `pnpm nocobase db sample`.

La langue des données de démonstration suit la langue par défaut du système : un système dont la langue par défaut est le chinois (simplifié ou traditionnel) reçoit des données en chinois simplifié, et tout autre système reçoit des données en anglais. Par défaut, les systèmes utilisent l'anglais ; pour charger les données en chinois simplifié, définissez d'abord `i18n.defaultLocale: zh-CN` dans `config.yml`, ou placez `APP_DEFAULT_LOCALE=zh-CN` devant la commande de démarrage.

Le jeu de données comprend :

- une trentaine d'entreprises, plus de 60 opportunités et plus de 40 leads (dont quelques-uns dans le pool de leads), avec leurs contacts, tâches, validations, chronologies et commentaires ;
- une centaine de conversations par e-mail dans des boîtes de démonstration, qui n'envoient jamais d'e-mails hors de la démo ;
- deux numéros WhatsApp de démonstration et près de 60 conversations ;
- un mois d'exécutions d'agents et des suggestions en attente dans **To decide** ;
- un ensemble de champs personnalisés sur les entreprises et les contacts, renseignés mais désactivés, qui apparaissent dès que vous les activez ;
- quatre conversations terminées avec le **Sales Expert**.

L'ajout des données de démonstration renseigne également la devise, le fuseau horaire, la langue de travail de l'IA et les consignes métier, mais uniquement pour les paramètres encore à leur valeur par défaut. Il active aussi **Stalled leads return to the lead pool**.

## Comptes de démonstration

L'identifiant du compte administrateur est `nocobase` et son mot de passe est `admin123`. Lors d'une installation avec Docker, le compte administrateur est `admin`, avec le mot de passe affiché par l'installeur à la fin de l'opération. Dans les données de démonstration, ce compte dispose aussi du rôle de responsable commercial.

Les données de démonstration créent également quatre commerciaux. Le mot de passe de chaque compte correspond à son identifiant suivi de `123`.

| Langue | Responsables commerciaux | Commerciaux |
| --- | --- | --- |
| Anglais | `daniel`, `emily` | `sophie`, `oliver` |
| Chinois | `liming`, `zhaomin` | `wangxiaofang`, `chenxiaohao` |

Chaque compte dispose d'une boîte mail de démonstration (`<username>@demo.example`). Connectez-vous en tant que commercial pour voir ce que ce rôle permet de faire.

## Passer en utilisation réelle

Les données de démonstration ne peuvent pas être supprimées. Pour une utilisation réelle, démarrez NocoCRM sur une nouvelle base de données sans `APP_SAMPLE_DATA` ; consultez [Démarrage rapide](get-started.md#install).

La [démo en ligne](https://solutions.nocobase.com/crm/) utilise les mêmes données de démonstration, générées par le plugin Demo Mode de NocoBase et réinitialisées automatiquement chaque jour.
