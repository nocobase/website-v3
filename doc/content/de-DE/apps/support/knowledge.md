---
title: "Wissensdatenbank"
description: "Die Wissensdatenbank von NocoSupport: das Hilfe-Center für Kundinnen und Kunden, eingelesene externe Produktdokumentation und interne Artikel für Ihr Team – sowie wie der Agent sie nutzt und zitiert."
---

Die Wissensdatenbank wird von Ihrem Team und dem Agenten gemeinsam genutzt: Support-Mitarbeitende schlagen dort Antworten nach, der Agent zitiert sie in Antwortentwürfen und automatischen Antworten, und Kundinnen und Kunden finden im Hilfe-Center selbstständig Lösungen. Öffnen Sie **Knowledge** in der Seitenleiste. Oben auf der Seite stehen drei Reiter zur Verfügung: **Help center**, **External documents** und **Internal**.

![Der Reiter Help center der Wissensdatenbank mit kürzlich aktualisierten sowie länger nicht geprüften Artikeln](https://static-docs.nocobase.com/v3/apps/support/knowledge.webp)

| Reiter | Inhalt | Sichtbarkeit | Nutzung durch den Agenten |
| --- | --- | --- | --- |
| **Help center** | Artikel für Kundinnen und Kunden | Bei geöffnetem Hilfe-Center für alle ohne Anmeldung einsehbar | Wird sowohl in [Antwortentwürfen](summary-and-drafts.md#draft-a-reply) als auch in [automatischen Antworten](auto-reply.md) mit einem Link zum Artikel zitiert |
| **External documents** | Seiten, die von Ihrer Produktdokumentations-Website eingelesen wurden | Nur der Agent; sie erscheinen nicht im Hilfe-Center | Wird sowohl in Antwortentwürfen als auch in automatischen Antworten mit Links zu den Originalseiten zitiert |
| **Internal** | Artikel, die nur Ihr Team sieht, z. B. interne Abläufe und Schritte zur Fehlerbehebung | Nur Ihr Team | Antwortentwürfe können darauf zurückgreifen, geben ihren Text aber niemals an Kundinnen und Kunden weiter; automatische Antworten lesen sie nicht |

Artikel in **Help center** und **Internal** werden in Markdown verfasst und in Ordnern organisiert; jedes Speichern legt eine neue Version an. Standardmäßig können Support-Mitarbeitende Artikel lesen und Änderungen vorschlagen, während Supervisoren die Wissensdatenbank bearbeiten und verwalten.

<span id="help-center"></span>
## Help center

Das Hilfe-Center ist eine öffentliche Website unter `<application address>/help`, die ohne Anmeldung zugänglich ist. Kundinnen und Kunden können Artikel durchsuchen, links durch die Ordner navigieren und von einem Artikel zum nächsten blättern.

Die Inhalte des Hilfe-Centers stammen aus den Artikeln im Bereich **Help center**. Über die Aktionen neben dem Titel des Reiters **Help center** in der Wissensdatenbank können Sie **Open the help center** deaktivieren; standardmäßig ist das Hilfe-Center geöffnet. Ist es deaktiviert, ist die Website nicht mehr öffentlich erreichbar, und automatische Antworten greifen nicht mehr darauf zu.

Wenn eine Antwort oder eine automatische Antwort einen Hilfe-Artikel zitiert, endet sie mit „Reference:“ und dem Link zum Artikel. Der Link verwendet die [öffentliche Adresse](deploy-from-source.md#configure-before-going-live) `app.publicOrigin`; richten Sie diese für den Produktivbetrieb entsprechend ein.

![Das öffentliche Hilfe-Center mit den Artikelordnern links und dem Suchfeld in der Mitte](https://static-docs.nocobase.com/v3/apps/support/help-center.webp)

<span id="external-documents"></span>
## External documents

Wenn Sie bereits eine Produktdokumentations-Website betreiben, müssen Sie deren Inhalte nicht manuell in die Wissensdatenbank kopieren. Fügen Sie die Website einfach als Quelle unter **External documents** hinzu – das System liest sie regelmäßig ein.

1. Klicken Sie auf **Add source** und wählen Sie den Typ: **Sitemap** (die Adresse einer Sitemap oder einer Website, deren `robots.txt` auf die Sitemap verweist) oder **Single page**.
2. Legen Sie bei Bedarf ein **Path prefix** (es werden nur Seiten unterhalb dieser Pfade eingelesen) sowie **Exclude paths** fest.
3. Wählen Sie das Synchronisierungsintervall: **Daily**, **Weekly** oder **Manual only**.

Jede Quelle liest höchstens 500 Seiten ein und respektiert die `robots.txt` der Website. Während einer Synchronisierung wird der Fortschritt angezeigt, und Sie können den Vorgang über **Stop sync** abbrechen; über **Sync now** starten Sie jederzeit eine sofortige Synchronisierung. Ein Klick auf die Seitenzahl zeigt alle eingelesenen Seiten samt ihrem Text an.

Eingelesene Inhalte werden getrennt gespeichert. Sie werden weder zu **Help center**- noch zu **Internal**-Artikeln und stehen ausschließlich dem Agenten zur Verfügung. Zitiert der Agent eine solche Quelle, verweist der Link direkt auf die Originalseite. Schlägt eine Synchronisierung fehl, benachrichtigt das System die Person, die die Quelle zuletzt gespeichert hat (**Document sync failed**). Wenn Sie eine Quelle löschen, nutzt der Agent deren Inhalte ab sofort nicht mehr.

Für das Hinzufügen, Ändern und Synchronisieren von Quellen ist die Berechtigung zum Bearbeiten der Wissensdatenbank erforderlich, über die Supervisoren standardmäßig verfügen.

## Internal

Artikel auf dem Reiter **Internal** sind ausschließlich für Ihr Team bestimmt. Nutzen Sie diesen Bereich für Informationen, die nicht direkt an Kundinnen und Kunden weitergegeben werden dürfen: interne Abläufe, Schritte zur Fehlerbehebung, Workarounds für bekannte Probleme, Zusammenarbeit mit der Entwicklung und Ähnliches. Die Handhabung entspricht dem **Help center**: Ordnung in Ordnern, Schreiben in Markdown und Versionierung bei jedem Speichern.

Interne Artikel erscheinen niemals im Hilfe-Center. Wenn der Agent [eine Antwort entwirft](summary-and-drafts.md#rules-for-writing-to-customers), kann er sich an ihnen orientieren, übernimmt ihren Text aber niemals in Nachrichten an Kundinnen und Kunden. Automatische Antworten und die Suche für Kundinnen und Kunden lesen interne Artikel nicht.

Wenn ein interner Artikel zur Veröffentlichung geeignet ist, arbeiten Sie seinen Inhalt in das **Help center** ein. Auch die Empfehlung zu einer [Wissenslücke](knowledge-gaps.md) schlägt dies gegebenenfalls vor – oder regt das Anlegen eines neuen internen Artikels an.

## Die Wissensdatenbank laufend ausbauen

- **[Knowledge gaps](knowledge-gaps.md)**: Fragen, die der Agent beim Entwerfen einer Antwort nicht beantworten konnte, werden als Wissenslücken erfasst; der Agent schlägt zudem vor, welcher Artikel ergänzt werden sollte und was darin stehen muss.
- **[Insights](insights.md)**: Wöchentliche Auswertungen fassen zusammen, zu welchen Themen Kundinnen und Kunden in der jeweiligen Woche am häufigsten Fragen gestellt haben.
