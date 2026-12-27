---
title: Base de connaissances
metaDescription: "Centralisez les politiques, manuels et fichiers de votre équipe dans la base de connaissances de NocoBase 3 : espaces multiples et héritage, Markdown versionné, extraction automatique du texte des fichiers, propositions de modification avec revue, recherche plein texte et sémantique optionnelle, et permissions à trois niveaux."
---

NocoBase 3 intègre un module autonome **Base de connaissances** (**Knowledge base**) afin que vos équipes et vos agents métier s'appuient sur les mêmes politiques, procédures opérationnelles (SOP) et manuels produit toujours à jour. Ce module **ne nécessite aucun module d'IA ou d'agent** : vous pouvez l'utiliser purement comme portail de documentation interne. Lorsqu'il est associé aux [Agents métier](business-agents.md), ces derniers recherchent et citent automatiquement les documents dans les limites des permissions de l'utilisateur actif, et soumettent des propositions de modification soumises à validation humaine au lieu de modifier les pages directement.

- **Disponibilité** : préinstallé dans les modèles par défaut et Enterprise (désactivé par défaut) ; activez-le via [Plugins](plugins.md) ou demandez à votre agent de code.
- **Accès par défaut** : **Knowledge** dans le menu principal (`/main/knowledge`), ou intégré directement dans des pages projet et métier.

## Organisation de l'espace de travail et des espaces

![Espace de travail de la base de connaissances avec repères pour la recherche et la file de revue en attente, l'arborescence multi-espaces avec cadenas d'accès restreint, et un document Markdown versionné avec statut vérifié](https://static-docs.nocobase.com/v3/manual/foundation/knowledge-workspace-annotated.webp)

1. **Recherche et file de revue en attente** : appuyez sur `⌘K` / `Ctrl+K` pour lancer une recherche instantanée multi-espaces ; les éditeurs traitent les propositions entrantes des membres et des agents depuis **Pending review**.
2. **Arborescence multi-espaces et héritage** : structurez vos contenus en espaces d'entreprise, de département, de projet ou de client avec des dossiers, articles Markdown et fichiers téléversés (jusqu'à 4 niveaux de profondeur). Un espace métier peut **hériter** d'un espace d'entreprise partagé : les politiques apparaissent en lecture seule dans son arborescence et ses résultats de recherche sans aucune duplication ; les nœuds restreints affichent une icône de cadenas.
3. **Markdown versionné et vérification** : chaque enregistrement crée une version immuable avec protection contre les conflits et comparaisons (diffs) en ligne ou côte à côte. Les éditeurs peuvent marquer un document comme **Verified** (en consignant le relecteur et la date sans incrémenter la version) afin de repérer les documents obsolètes, ou archiver et restaurer les anciens contenus à tout moment.

## Téléversement de fichiers et revue des propositions

- **Fichiers gérés avec extraction automatique du texte** : glissez-déposez vos fichiers (stockés via [Stockage de fichiers](file-storage.md), limite par défaut de `100 MiB`) et des workers en arrière-plan extraient automatiquement le texte indexable des formats **PDF, DOCX/DOC, XLSX/XLS/XLSM, CSV, PPTX, TXT, MD et JSON**. Les images et PDF numérisés sont stockés tels quels sans OCR pour un aperçu et un téléchargement autorisés.
- **Proposer d'abord, publier après revue** : les lecteurs disposant du droit de proposition — ou les agents agissant en leur nom — peuvent soumettre des propositions de type **nouveau document**, **modifier/remplacer** ou **toujours valide** avec une justification. Les éditeurs examinent les différences en ligne ou côte à côte et cliquent sur **Accept** (création d'une nouvelle version) ou **Reject** ; si le document a évolué entre-temps, un avertissement de dérive empêche d'écraser des modifications plus récentes.

![Écran de revue d'une proposition dans la base de connaissances affichant les différences ligne par ligne surlignées, le basculement en ligne/côte à côte et les contrôles de rejet ou d'acceptation](https://static-docs.nocobase.com/v3/manual/foundation/knowledge-proposal.webp)

## Recherche plein texte et indexation sémantique optionnelle

- **Recherche plein texte prête à l'emploi** : aucune base vectorielle ni aucun LLM n'est requis pour démarrer. Les articles et le texte extrait des fichiers sont découpés automatiquement selon la hiérarchie des titres (sans couper les blocs de code ni les tableaux) ; les administrateurs d'espace peuvent ajuster le découpage et inspecter la pertinence du rappel via **Search test**.
- **Index sémantique global optionnel** : lorsque votre bibliothèque s'étoffe, configurez `knowledge.indexing` dans `config.yml` et choisissez un modèle d'embedding dans [Services de modèles](models.md) :
  - **`sqlite-vec`** : stocke les vecteurs dans un fichier SQLite local sans aucun service externe — idéal pour les déploiements mono-instance.
  - **`pgvector`** : partage les vecteurs via l'extension PostgreSQL `vector` — idéal pour les clusters multi-instances.
- **Reconstruction sans interruption de service** : l'activation de l'indexation ou le changement de modèle lance une reconstruction en arrière-plan (avec réessai par élément) pendant que l'ancien index continue de répondre ; si l'indexation sémantique est désactivée ou indisponible, la recherche plein texte prend le relais de manière transparente.

## Intégration avec les agents et permissions à trois niveaux

Lorsque les [Agents métier](business-agents.md) sont activés, ils consultent automatiquement les passages pertinents dès qu'une question porte sur des politiques ou des procédures (et peuvent être configurés pour rechercher à chaque tour pour les rôles de support dédiés). Les règles d'accès s'appliquent de manière uniforme à la navigation, à la recherche, aux téléchargements et aux appels d'agents :

| Niveau | Configuré dans | Contrôles |
| --- | --- | --- |
| **Permissions de rôle** | [System settings › Roles and permissions](roles-and-permissions.md) | Accès au menu et actions **Read, Propose, Edit, Manage** limitées aux espaces associés ou à tous les espaces |
| **Permissions de nœud** | Fenêtre **Permissions** sur tout dossier, article ou fichier | Hérite du parent par défaut ; basculez sur **Only people in this list** pour restreindre l'accès (icône de cadenas affichée ; les administrateurs d'espace conservent la gestion) |
| **Permissions de l'index global** | [Rôles et permissions](roles-and-permissions.md) (onglet System settings) | Contrôles distincts **View, Configure et Rebuild** pour l'index sémantique global de l'application |

**Garde-fous des agents** : les agents héritent exactement des droits d'espace et de nœud de l'utilisateur appelant, ne voient jamais les documents restreints ou archivés, ne peuvent pas télécharger les binaires bruts et sont limités à la lecture et à la soumission de propositions de modification (3 maximum par exécution par défaut) — ils ne peuvent jamais modifier, archiver, changer les permissions ni approuver une proposition directement.

## Demander à votre agent de code de configurer des espaces de connaissances

```prompt
Active la base de connaissances et ajoute-la à la navigation principale.
Crée un espace « Politiques d'entreprise » lisible par tous et modifiable uniquement par les administrateurs, ainsi qu'un espace de connaissances automatique pour chaque projet, modifiable par les membres du projet et héritant de « Politiques d'entreprise ».
```

```prompt
Fais en sorte que notre assistant de support en ligne recherche dans l'espace de connaissances « Documentation produit » avant de répondre aux questions clients et cite les passages correspondants. S'il repère une procédure obsolète, autorise-le uniquement à soumettre une proposition de modification argumentée pour validation par le responsable produit.
```

## Documentation associée

- Permettre aux agents de rechercher et citer des documents selon les permissions utilisateur : [Agents métier](business-agents.md)
- Connecter des modèles d'embedding et de rerank : [Services de modèles](models.md)
- Configurer les actions par espace et les permissions de l'index global : [Rôles et permissions](roles-and-permissions.md)
- Configurer les disques de stockage et les limites de téléversement : [Stockage de fichiers](file-storage.md)
- Vérifier l'état des plugins préinstallés : [Plugins](plugins.md)
- Guide développeur pour les espaces personnalisés et l'embedding : [Développer › Plugin Knowledge](../../core/using-plugins/agents-and-knowledge/knowledge.md)
