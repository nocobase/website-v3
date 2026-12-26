---
title: Modelldienste
metaDescription: "Verbinden Sie 9 integrierte Cloud- und lokale LLM-Anbieter sowie OpenAI-kompatible Gateways in NocoBase 3, verwalten Sie Chat-, Embedding- und Rerank-Modelle, legen Sie beim Speichern automatisch Chat-Agenten an und verschlüsseln Sie API-Schlüssel mit dem App-Master-Key."
---

**Modelldienste (Model services)** bilden das **Modell-Fundament** in NocoBase 3 für [Chat-Agenten](business-agents.md), semantische Suche in der [Wissensdatenbank](knowledge.md) und geschäftliche Hintergrund-Inferenz – Seite an Seite mit [Runtimes](runtimes.md), die Coding-Agenten betreiben. Sie verwalten Cloud-LLMs und selbst gehostete lokale Modelle (wie Ollama oder vLLM) in einer zentralen Konsole, sodass Geschäftsmodule keine eigenen Schlüssel oder SDKs pflegen müssen.

- **Administration**: **System settings › AI › Model services** (`/main/settings/models`)

![Liste unter System settings › AI › Model services mit Einträgen für OpenAI, Anthropic, Google Gemini, DeepSeek, lokales Ollama und OpenAI-kompatibles vLLM samt Anzahl aktiver Modelle und Status](https://static-docs.nocobase.com/v3/manual/foundation/ai-models.webp)

## Unterstützte Anbieter und Modelltypen

Neun Anbietertypen sind direkt integriert; pro Anbieter lassen sich mehrere Einträge anlegen (etwa für getrennte Umgebungen oder Abrechnungskonten). **Coding-Agenten** nutzen die angemeldeten Zugangsdaten der Coding-Tools auf ihren [Runtimes](runtimes.md) und verbrauchen keine hier konfigurierten Modelldienste.

| Anbietertyp | Standard-Endpunkt | API-Schlüssel | Unterstützte Modelltypen |
| --- | --- | --- | --- |
| **OpenAI** | `https://api.openai.com/v1` | Erforderlich | Chat, Embedding |
| **Anthropic** | `https://api.anthropic.com/v1` | Erforderlich | Chat |
| **Google Gemini** | `https://generativelanguage.googleapis.com/v1beta` | Erforderlich | Chat, Embedding |
| **DeepSeek** | `https://api.deepseek.com` | Erforderlich | Chat |
| **Alibaba Qwen** | `https://dashscope.aliyuncs.com/compatible-mode/v1` | Erforderlich | Chat, Embedding |
| **Moonshot Kimi** | `https://api.moonshot.ai/v1` | Erforderlich | Chat |
| **Ollama** | `http://127.0.0.1:11434/api` | Optional (Cloud) | Chat, Embedding |
| **Cohere** | `https://api.cohere.com/v2` | Erforderlich | Chat, Embedding, Rerank |
| **OpenAI-compatible** | Manuelle `http(s)://`-URL | Optional | Chat, Embedding, Rerank |

Jeder Modelltyp erfüllt eine klare Aufgabe:

- **Chat**: Betreibt [Chat-Agenten](business-agents.md), KI-gestützte Formularentwürfe sowie zeit- oder ereignisgesteuerte Hintergrundanalysen.
- **Embedding**: Erzeugt semantische Vektoren für die Indexierung und Ähnlichkeitssuche in der [Wissensdatenbank](knowledge.md).
- **Rerank**: Bewertet vorab gefundene Textstellen aus der Wissensdatenbank neu, um die Trefferrelevanz gezielt zu schärfen.

<span id="setup-and-operational-essentials"></span>
## Einrichtung und Grundlagen für den Betrieb

Klicken Sie auf **Add service**, wählen Sie einen Anbieter und hinterlegen Sie die Zugangsdaten. Fünf Details sorgen für einen reibungslosen Betrieb:

- **Modelle abrufen oder per Model ID ergänzen**: Laden Sie verfügbare Modelle nach Eingabe Ihres API-Schlüssels automatisch ab oder fügen Sie eine eigene **Model ID** für Preview- oder private Gateway-Modelle hinzu. Lassen Sie die Base URL für offizielle Endpunkte leer oder tragen Sie Ihre Proxy-Adresse ein.
- **Chat-Agenten beim Speichern automatisch anlegen**: Enthält ein aktivierter Dienst neu ausgewählte Chat-Modelle, bleibt „Add Chat Agents“ beim Speichern standardmäßig angehakt und erstellt passende [Chat-Agenten](business-agents.md) automatisch – ganz ohne doppelte Pflege auf der Agenten-Seite.
- **Tests auf Dienst- und Modellebene**: Führen Sie vor dem Speichern einen Verbindungstest mit Ihrem noch ungespeicherten Entwurf aus oder testen Sie jede Modellzeile einzeln, um falsch klassifizierte Modelltypen sofort zu erkennen.
- **Embedding-Dimensionen stabil halten**: Embedding-Modelle akzeptieren eine optionale Dimension (`1–8192`). Sobald die Wissensdatenbank einen semantischen Index aufgebaut hat, sollten Sie die Dimension dieses Modells nur dann ändern, wenn ein Neuaufbau eingeplant ist.
- **Verschlüsselte Schlüssel und sicheres Deaktivieren**: API-Schlüssel werden mit dem App-Master-Key (`secrets.keys`, siehe [Anwendungskonfiguration](../operations/configuration.md)) verschlüsselt und niemals zurück an den Browser gesendet. Das Deaktivieren eines Dienstes oder Abwählen eines Modells pausiert abhängige Chat-Agenten bis zur erneuten Aktivierung; beim Löschen eines Dienstes bleiben historische Konversationen, Nutzungsprotokolle und Preisregeln für die Abrechnung erhalten.

> [!NOTE] Rollentrennung und ausschließlich menschliche Änderungen (`humanOnly`)
> **Model services** und [Nutzung und Preise](usage.md) verfügen über getrennte Ansichts- und Verwaltungsberechtigungen – Finanzteams können den Verbrauch prüfen, ohne Zugriff auf Anbieter-Schlüssel zu erhalten. Das Hinzufügen, Bearbeiten oder Löschen von Diensten und API-Schlüsseln ist `humanOnly` und erfordert eine interaktive Browser-Sitzung (nicht über API-Schlüssel möglich).

## Modelle nach Vertraulichkeit per Coding-Agent routen

```prompt
Ergänze unser Modul für die Vertragsprüfung um eine automatisierte Risikoprüfung: Sobald ein neuer Vertrag hochgeladen wird, nutze im Hintergrund still unser konfiguriertes Modell „On-prem Ollama“, um zentrale Klauseln, Gesamtwert und Ausfallrisiken in das Feld für die Risikozusammenfassung des Vertrags zu extrahieren. Sende Vertragsinhalte niemals an externe Cloud-Modelle.
```

## Weiterführende Dokumentation

- Chat-Agenten auf Basis dieser Modelle konfigurieren: [Geschäfts-Agenten](business-agents.md)
- Hosts und Coding-Tools für Coding-Agenten anbinden: [Runtimes](runtimes.md)
- Modellpreise pflegen und Teamverbrauch prüfen: [Nutzung und Preise](usage.md)
- Semantische Suche mit Embedding- und Rerank-Modellen aktivieren: [Wissensdatenbank](knowledge.md)
- Verschlüsselung und Rotation von `secrets.keys` verwalten: [Anwendungskonfiguration](../operations/configuration.md)
- Entwicklerreferenz zum einheitlichen Modell-Gateway: [Entwickeln › Agents-Plugin](../../core/using-plugins/agents-and-knowledge/agents.md)
