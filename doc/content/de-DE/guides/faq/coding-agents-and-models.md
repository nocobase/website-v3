---
title: "Kann ich meinen bevorzugten Coding-Agenten und mein bevorzugtes Modell weiterverwenden?"
deprecated: true
---

Ja. NocoBase schreibt keinen bestimmten Modellanbieter vor. Mit Core können Sie Coding-Tools wie Claude Code oder Codex direkt in Ihrem Anwendungsverzeichnis einsetzen, sodass der Agent den Entwicklungsrichtlinien und Skills des Projekts folgt. Siehe [Erste Anwendung entwickeln](../../getting-started/develop-your-first-app.md).

In Studio installieren Sie ein unterstütztes Coding-Tool in einer verbundenen Runtime und melden sich dort mit dem passenden Konto an. Studio stellt Agenten auf Basis der Kombinationen aus Tool und Modell bereit, die von dieser Runtime gemeldet werden. Die Verfügbarkeit hängt von der Tool-Unterstützung, dem Kontozugriff und dem Status der Runtime ab; die Eingabe eines beliebigen Modellnamens allein macht das Modell noch nicht verfügbar.

Informationen zur Ersteinrichtung finden Sie unter [Runtimes](../../studio/configure/runtimes.md) und [Agenten-Team konfigurieren](../../studio/configure/agents.md). Um weitere Modelle hinzuzufügen oder Zuständigkeiten in einem bestehenden Team anzupassen, siehe ebenfalls [Agenten-Team konfigurieren](../../studio/configure/agents.md).

## Kann die Codex CLI DeepSeek-Modelle verwenden?

Ja. Codex unterstützt benutzerdefinierte Modell-Provider. DeepSeek stellt einen offiziellen Codex-Integrationsleitfaden bereit und unterstützt nativ die dort genutzte Responses API. Konfigurieren Sie Provider, Modell und DeepSeek-API-Schlüssel wie dort beschrieben; das bloße Installieren von Codex oder Ändern eines Modellnamens reicht nicht aus. Konfigurationsdetails und Versionsanforderungen finden Sie im [DeepSeek-Integrationsleitfaden](https://api-docs.deepseek.com/quick_start/agent_integrations/codex/) und in der [Codex-Konfiguration für benutzerdefinierte Provider](https://developers.openai.com/codex/config-advanced/).

Die Kompatibilität hängt von den jeweiligen Tool- und Modellversionen ab; die Unterstützung dieser Kombination bedeutet nicht automatisch, dass jedes Modell unterstützt wird. Prüfen Sie zunächst im Projektverzeichnis, ob das Modell funktioniert, die Projektrichtlinien lesen und Entwicklungsaufgaben ausführen kann. Bestätigen Sie bei Studio zusätzlich, dass die verbundene Runtime die Kombination korrekt meldet und verwendet.
