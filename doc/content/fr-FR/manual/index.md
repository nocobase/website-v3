---
title: Qu'est-ce que NocoBase
metaDescription: "NocoBase est le socle applicatif open source pour développer des logiciels métier avec l'IA : plus de 30 capacités d'entreprise intégrées — authentification, permissions, gestion d'organisation et validations — pour permettre aux agents de code de livrer plus vite et de façon plus fiable."
---

NocoBase est le socle applicatif open source pour développer des logiciels métier avec l'IA. Grâce à plus de 30 capacités d'entreprise intégrées — dont l'authentification, les permissions, la gestion d'organisation et les validations — les agents de code se concentrent directement sur votre logique métier, pour livrer plus vite et avec davantage de fiabilité.

![Un agent de code crée des tables et des pages dans le projet à gauche ; le tableau de bord commercial généré s'exécute dans NocoBase à droite](https://static-docs.nocobase.com/v3/manual/start/agent-builds-app.webp)

## Pourquoi démarrer sur NocoBase

L'IA écrit du code rapidement, mais un logiciel métier fiable ne devrait pas être reconstruit de zéro à chaque projet.

- **Des capacités éprouvées prêtes à l'emploi** : les modules critiques tels que l'authentification, les permissions fines, la structure organisationnelle, les validations, les fichiers, les notifications et les journaux d'audit sont fournis prêts à l'usage avec leurs interfaces d'administration. L'IA n'a plus à les réinventer d'un projet à l'autre, et les administrateurs peuvent ajuster les règles sans toucher au code.
- **Des standards cohérents qui évitent la dérive** : chaque projet s'appuie sur une architecture standardisée, des contrats d'API clairs et des Skills, garantissant l'alignement technique quel que soit le développeur, l'outil de code ou le modèle utilisé.
- **Maîtrise totale et capacité d'évolution** : votre code métier reste dans votre dépôt, sans enfermement propriétaire vis-à-vis des outils de code, des modèles ou des bases de données. Les fonctionnalités standard peuvent être personnalisées localement page par page ou API par API (`eject`), les applications s'exécutent de manière autonome une fois déployées, et le même socle passe à l'échelle pour le multi-portail, le multi-application, le multi-tenant et la haute disponibilité.

## Capacités principales

Chaque application NocoBase embarque ces modules d'entreprise, prêts à être réutilisés ou activés à la demande :

| Domaine | Capacités |
| --- | --- |
| **Identité et accès** | [Utilisateurs](foundation/users.md), [structure organisationnelle](foundation/organization.md), [rôles et permissions](foundation/roles-and-permissions.md) (accès par page, action, ligne et champ), [authentification](foundation/authentication.md) (SSO, LDAP, 2FA, passkeys), [clés API](foundation/api-keys.md), [journaux d'audit](foundation/audit-logs.md) |
| **Flux et collaboration** | [Validations](foundation/approvals/overview.md), [cycles de vie des enregistrements](foundation/lifecycles.md), [notifications](foundation/notifications.md), [messagerie](foundation/mail.md), [tâches planifiées](foundation/schedules.md) |
| **Données et fichiers** | [Base de données](foundation/database.md) (8 moteurs pris en charge, connexions externes, migrations versionnées, explorateur en lecture seule), [stockage de fichiers](foundation/file-storage.md) (local et S3/OSS, aperçu dans le navigateur), [impression de modèles](foundation/template-print.md) |
| **IA** | [Agents métier](foundation/business-agents.md) (héritage des permissions utilisateur et validation humaine), [modèles](foundation/models.md), [environnements d'exécution](foundation/runtimes.md), [Skills](foundation/skills.md), [base de connaissances](foundation/knowledge.md), [consommation](foundation/usage.md), [CLI applicative et MCP](foundation/cli-and-mcp.md) |
| **Interface et extensions** | [Composants UI](foundation/ui-components.md), [pages et menus](foundation/pages-and-menus.md), [apparence](foundation/appearance.md), [plugins](foundation/plugins.md) et éjection granulaire du code source |
| **Exploitation et plateforme** | [Configuration](operations/configuration.md), [déploiement en production](operations/deployment/overview.md), [mises à niveau](operations/upgrade.md), [clustering](operations/cluster/overview.md), [multi-portail / multi-application / multi-tenant](platform/overview.md) |

## Étapes suivantes

- [Créer et démarrer une application](start/create-and-start.md)
- [Interface de l'application](start/app-interface.md)
- [Développer](../core/index.md) (API du framework, structure du projet et création de plugins)
- [FAQ](../guides/faq/index.md)
