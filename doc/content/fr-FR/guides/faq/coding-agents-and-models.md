---
title: "Puis-je continuer à utiliser mon agent de code et mon modèle préférés ?"
deprecated: true
---

Oui. NocoBase n'impose aucun fournisseur de modèles unique. Avec Core, vous pouvez utiliser des outils de code tels que Claude Code ou Codex dans le répertoire de votre application et demander à l'agent de suivre les consignes de développement et les Skills du projet. Voir [Développer votre première application](../../getting-started/develop-your-first-app.md).

Avec Studio, installez un outil de code pris en charge dans un runtime connecté et authentifiez-vous avec le compte approprié. Studio propose des agents selon les combinaisons d'outils et de modèles remontées par ce runtime. La disponibilité dépend de la prise en charge par l'outil, des droits du compte et de l'état du runtime ; saisir un nom de modèle arbitraire ne suffit pas à le rendre disponible.

Pour la mise en place initiale, consultez [Connecter un runtime](../../studio/configure/runtimes.md) et [Configurer les agents](../../studio/configure/agents.md). Pour ajouter des modèles ou ajuster les responsabilités au sein d'une équipe existante, consultez [Configuration des agents](../../studio/configure/agents.md).

## Codex CLI peut-il utiliser les modèles DeepSeek ?

Oui. Codex prend en charge les fournisseurs de modèles personnalisés. DeepSeek publie un guide officiel d'intégration pour Codex et prend nativement en charge l'API Responses qu'il utilise. Configurez le fournisseur, le modèle et la clé API DeepSeek comme indiqué dans ce guide ; installer Codex ou modifier uniquement le nom du modèle ne suffit pas. Consultez le [guide d'intégration DeepSeek](https://api-docs.deepseek.com/quick_start/agent_integrations/codex/) et la [configuration des fournisseurs personnalisés pour Codex](https://developers.openai.com/codex/config-advanced/) pour connaître les paramètres et versions requis.

La compatibilité dépend des versions de l'outil et du modèle ; la prise en charge de cette combinaison ne garantit pas celle de tous les modèles. Vérifiez d'abord dans le répertoire du projet que le modèle fonctionne, qu'il lit correctement les consignes du projet et qu'il parvient à exécuter des tâches de développement. Avec Studio, confirmez également que le runtime connecté remonte et utilise correctement cette combinaison.
