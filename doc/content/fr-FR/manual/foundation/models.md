---
title: Services de modèles
metaDescription: "Connectez 9 fournisseurs LLM cloud et locaux intégrés ainsi que des passerelles compatibles OpenAI dans NocoBase 3, gérez vos modèles de chat, d'embedding et de rerank, créez automatiquement des Chat Agents à l'enregistrement et chiffrez vos clés API avec la clé maître de l'application."
---

**Services de modèles** (**Model services**) constitue le **socle de modèles** au sein de NocoBase 3 qui alimente les [Chat Agents](business-agents.md), la recherche sémantique de la [Base de connaissances](knowledge.md) et l'inférence métier en arrière-plan — en complément de [Runtimes](runtimes.md), qui alimente les agents de code. Gérez vos LLM cloud et vos modèles locaux auto-hébergés (comme Ollama ou vLLM) depuis une console unique afin que vos modules métier n'aient jamais à jongler entre plusieurs clés ou SDK.

- **Administration** : **System settings › AI › Model services** (`/main/settings/models`)

![Liste System settings › AI › Model services affichant OpenAI, Anthropic, Google Gemini, DeepSeek, Ollama sur site et vLLM compatible OpenAI avec le nombre de modèles actifs et leur statut](https://static-docs.nocobase.com/v3/manual/foundation/ai-models.webp)

## Fournisseurs pris en charge et types de modèles

Neuf types de fournisseurs sont intégrés nativement, et vous pouvez ajouter plusieurs entrées par fournisseur (pour séparer vos environnements ou comptes de facturation). Les **agents de code** utilisent quant à eux les identifiants connectés aux outils de développement sur leurs [runtimes](runtimes.md) et ne consomment pas les services de modèles configurés ici.

| Type de fournisseur | Point de terminaison par défaut | Clé API | Types de modèles pris en charge |
| --- | --- | --- | --- |
| **OpenAI** | `https://api.openai.com/v1` | Requise | Chat, Embedding |
| **Anthropic** | `https://api.anthropic.com/v1` | Requise | Chat |
| **Google Gemini** | `https://generativelanguage.googleapis.com/v1beta` | Requise | Chat, Embedding |
| **DeepSeek** | `https://api.deepseek.com` | Requise | Chat |
| **Alibaba Qwen** | `https://dashscope.aliyuncs.com/compatible-mode/v1` | Requise | Chat, Embedding |
| **Moonshot Kimi** | `https://api.moonshot.ai/v1` | Requise | Chat |
| **Ollama** | `http://127.0.0.1:11434/api` | Optionnelle (cloud) | Chat, Embedding |
| **Cohere** | `https://api.cohere.com/v2` | Requise | Chat, Embedding, Rerank |
| **OpenAI-compatible** | URL `http(s)://` manuelle | Optionnelle | Chat, Embedding, Rerank |

Chaque type de modèle remplit un rôle précis :

- **Chat** : alimente les [Chat Agents](business-agents.md), la rédaction assistée par IA dans les formulaires ainsi que le raisonnement planifié ou événementiel en arrière-plan.
- **Embedding** : génère les vecteurs sémantiques pour l'indexation et la recherche par similarité de la [Base de connaissances](knowledge.md).
- **Rerank** : réordonne les passages candidats initiaux de la base de connaissances afin d'affiner la pertinence des résultats.

<span id="setup-and-operational-essentials"></span>

## Configuration et points essentiels d'exploitation

Cliquez sur **Add service**, choisissez un fournisseur et renseignez les identifiants. Cinq détails facilitent la mise en place et l'exploitation :

- **Récupérer la liste ou ajouter par Model ID** : chargez automatiquement les modèles disponibles dès la saisie de votre clé API, ou ajoutez manuellement un **Model ID** personnalisé pour des modèles en préversion ou exposés sur une passerelle privée. Laissez **Base URL** vide pour les points de terminaison officiels, ou renseignez l'adresse de votre proxy.
- **Création automatique de Chat Agents à l'enregistrement** : lorsqu'un service activé comporte de nouveaux modèles de chat cochés, l'option **Add Chat Agents** reste cochée par défaut à l'enregistrement et crée automatiquement les [Chat Agents](business-agents.md) correspondants — inutile de dupliquer la configuration sur la page Agents.
- **Tests au niveau du service et par modèle** : exécutez un test de connexion sur votre brouillon avant même d'enregistrer, ou testez individuellement chaque ligne de modèle pour détecter immédiatement un type de modèle mal classé.
- **Conserver des dimensions d'embedding stables** : les modèles d'embedding acceptent une dimension optionnelle (`1–8192`). Une fois qu'un index sémantique est construit dans la base de connaissances, évitez de modifier la dimension de ce modèle sans planifier une reconstruction.
- **Clés chiffrées et désactivation sécurisée** : les clés API sont chiffrées avec la clé maître de l'application (`secrets.keys`, voir [Configuration applicative](../operations/configuration.md)) et ne sont jamais renvoyées au navigateur. Désactiver un service ou décocher un modèle met en pause les Chat Agents dépendants jusqu'à réactivation ; supprimer un service conserve l'historique des conversations, les journaux de consommation et les règles tarifaires pour le rapprochement comptable.

> [!NOTE] Séparation des rôles et modifications exclusivement humaines (`humanOnly`)
> **Services de modèles** et [Consommation et tarification](usage.md) disposent de permissions distinctes de consultation et de gestion : les équipes finance peuvent suivre la consommation sans accéder aux clés des fournisseurs. L'ajout, la modification et la suppression de services ou de clés API sont marqués `humanOnly` et exigent une session navigateur interactive (impossibles via clé API).

## Router les modèles selon la sensibilité avec votre agent de code

```prompt
Ajoute une analyse automatisée des risques dans notre module de revue de contrats : dès qu'un nouveau contrat est téléversé, exécute en arrière-plan notre modèle configuré « On-prem Ollama » pour extraire les clauses clés, le montant total et les risques de défaut dans le champ de synthèse des risques du contrat. Ne transmets jamais le contenu des contrats à des modèles cloud externes.
```

## Documentation associée

- Configurer les Chat Agents alimentés par ces modèles : [Agents métier](business-agents.md)
- Connecter les hôtes et outils de développement pour les agents de code : [Runtimes](runtimes.md)
- Maintenir les tarifs des modèles et suivre la consommation d'équipe : [Consommation et tarification](usage.md)
- Activer la recherche sémantique avec des modèles d'embedding et de rerank : [Base de connaissances](knowledge.md)
- Gérer le chiffrement et la rotation de `secrets.keys` : [Configuration applicative](../operations/configuration.md)
- Référence développeur sur la passerelle de modèles unifiée : [Développer › Plugin Agents](../../core/using-plugins/agents-and-knowledge/agents.md)
