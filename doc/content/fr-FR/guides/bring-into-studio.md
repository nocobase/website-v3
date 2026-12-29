---
title: Intégrer le projet dans Studio
metaDescription: "Intégrez itam-lite dans NocoBase Studio afin que l'équipe d'agents puisse poursuivre son développement."
deprecated: true
---

Une fois qu'un système dispose d'une première version, il entre dans une phase d'itération continue :

1. Les fonctionnalités déjà construites doivent être améliorées et leurs anomalies corrigées.
2. De nouveaux modules fonctionnels doivent être ajoutés au système.

Lorsqu'une seule personne mène plusieurs tâches en parallèle, elle doit jongler entre plusieurs sessions d'agents, et plus les agents produisent vite, plus la charge de suivi augmente. Lorsque plusieurs personnes développent ensemble, le contexte des exigences, les documents métier et l'expérience accumulée sur le projet risquent vite de s'éparpiller : dès qu'une autre personne ou un autre agent reprend le travail, une grande partie de ce contexte est perdue. Pour répondre à ce besoin, NocoBase a conçu NocoBase Studio, dédié à la gouvernance du développement collaboratif entre humains et agents.

![My issues dans Studio : ce qui attend votre intervention apparaît en premier](https://static-docs.nocobase.com/20261028173135810.png)

> [!NOTE] Vous pouvez réaliser cette partie avec l'édition gratuite Studio Community Edition
> Pour essayer Studio localement sur votre poste, consultez [Installer et utiliser Studio](../getting-started/collaborate-with-studio.md). Pour le déployer pour une équipe, consultez [Présentation de l'installation](../studio/setup/install.md), et pour savoir à quel moment passer de Core à Studio, consultez [La meilleure façon de démarrer](../getting-started/from-core-to-studio.md). Les capacités avancées telles que les workflows multi-rôles, les approbations de déploiement et la gestion de la qualité sont disponibles dans les éditions Professional et Enterprise ; consultez [Choisir une édition](../studio/setup/install.md).

## 1. Demander à un agent de configurer Studio

Suivez la [Présentation de l'installation](../studio/setup/install.md) pour laisser votre agent de code local déployer et configurer Studio. Vous disposez déjà du dépôt `itam-lite` ; vous le connecterez à l'étape suivante. Suivez les indications de l'agent lorsqu'une connexion ou une autorisation requiert votre intervention.

**Terminé lorsque** : vous pouvez vous connecter à Studio, le runtime est en ligne et un agent est disponible.

## 2. Créer un projet lié à itam-lite

Dans le répertoire `itam-lite`, demandez à votre agent de code :

```prompt
Utilise nb-studio pour créer un projet nommé itam-lite dans Studio, lié au dépôt courant, sans initialisation. Communique-moi l'adresse du projet une fois terminé.
```

Pour les autres options, consultez [Créer un projet](../studio/setup/new-project.md).

**Terminé lorsque** : la page du projet s'ouvre et **Project settings › Code repositories** affiche `itam-lite`.

## 3. Connecter la CI pour les aperçus de PR (optionnel)

Une fois la CI connectée, chaque PR est déployée en tant qu'aperçu, que vous pouvez ouvrir directement depuis la page de la tâche pour la tester lors de la réception.

Ouvrez **Settings › Code repositories** dans le projet, puis sur la ligne **Checks** d'itam-lite, cliquez sur **Edit** :

![Code repositories dans les paramètres du projet, où la ligne Checks peut être modifiée](https://static-docs.nocobase.com/20261030-studio-code-repositories.webp)

Cliquez sur **Show prompt** et copiez le prompt dans votre agent de code. Celui-ci committe le fichier CI, enregistre le secret et ouvre une PR. Pour plus de détails, consultez [Connecter la CI](../studio/configure/checks.md).

![Configuration des contrôles : choisissez le déclencheur et l'application, puis transmettez le prompt à votre agent](https://static-docs.nocobase.com/20261030-studio-checks-dialog.webp)

**Terminé lorsque** : une fois cette PR fusionnée, la ligne **Checks** apparaît comme connectée et, pour toute nouvelle PR ouverte par la suite, vous pouvez ouvrir son aperçu depuis la page de la tâche.
