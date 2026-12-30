---
title: Abnehmen und mergen
metaDescription: Prüfen Sie Lieferbericht, PR-Prüfungen und unabhängiges Review, testen Sie in der Live-PR-Vorschau mit echten Fachrollen und mergen Sie anschließend oder geben Sie die Aufgabe zur Nachbesserung zurück.
---

Sobald die Agenten Implementierung, Selbsttests und unabhängiges Review abgeschlossen haben, erstellt Studio einen strukturierten Lieferbericht und reicht die Aufgabe zur Abnahme ein. Gleichen Sie den Lieferbericht und die automatisierten Prüfungen mit Ihren Abnahmekriterien ab – und **öffnen Sie vor dem Merge immer die Live-Vorschau, um echte Geschäftsabläufe und Berechtigungen selbst zu testen**.

Wenn Anforderungen und Entwicklung auf zwei Rollen aufgeteilt sind, nimmt zuerst der Anforderer (Requester) das fachliche Ergebnis ab, und die Entwicklungsverantwortung (Development Owner) mergt anschließend den PR bzw. schließt die Aufgabe ab. Siehe [Mehrrollen-Workflow](multi-role-workflow.md#requester).

## Lieferbericht prüfen

Öffnen Sie die Aufgabe unter **My Tasks › Waiting for you** oder unter **Requester decisions** im [Posteingang](my-tasks.md#inbox). Prüfen Sie die Karte **Needs you** ganz oben und gehen Sie dann den Lieferbericht durch:

![Abnahmeaktionen stehen oben in der Aufgabe direkt über dem strukturierten Lieferbericht](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

| Abschnitt | Was zu prüfen ist |
| --- | --- |
| Before and agreed approach | Entspricht der ursprünglichen Anforderung und jeder während der Diskussion geklärten Geschäftsregel |
| Changes | Genauer Umfang dieser Auslieferung |
| Verification | Testnachweise, Prüfumgebungen und Ergebnisse des unabhängigen Reviews |
| Remaining issues | Offene Punkte und deren Auswirkung |
| Acceptance criteria | Nachprüfbare Ergebnisse samt zugehörigen Nachweisen |

Klicken Sie auf angehängte Screenshots, um sie zu vergrößern. Fehlen wichtige Prüfnachweise, fordern Sie diese beim Agenten an, bevor Sie entscheiden.

## In der Live-Vorschau testen

> [!IMPORTANT] Testen Sie immer in der Live-Vorschau – mergen Sie niemals allein wegen grüner Prüfungen
> Automatisierte Prüfungen und modellübergreifende Reviews erkennen Build-Fehler, Regressionen und offensichtliche Code-Mängel, ersetzen aber keine praktische Produktprüfung. Öffnen Sie vor dem Merge stets die Live-Vorschau und spielen Sie Ihre Abnahmeszenarien durch, um UI-Layout, Berechtigungen echter Rollen und Randfälle zu verifizieren.

Es gibt **zwei schnelle Wege in die Live-Vorschau** (unten hervorgehoben):

1. **Rechts in der PR-Zeile unter dem Aufgabentitel**: Klicken Sie auf **Preview**, um die Live-Vorschau-App direkt zu öffnen, und klicken Sie daneben auf **Account**, um die initialen Administrator-Zugangsdaten der Vorschau-App anzuzeigen und zu kopieren.
2. **Tab Code & previews**: Klicken Sie auf **Open preview** in der Karte des verknüpften PRs und prüfen Sie am unteren Kartenrand, ob der Vorschaustatus **Accessible** ist und den neuesten Commit abbildet.

![Live-Vorschau öffnen und Zugangsdaten aus der PR-Zeile oder dem Tab Code & previews kopieren](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

Prüfen Sie in der Vorschau-App drei Punkte:

- **Aktuellen Commit bestätigen**: Wurden nach dem Erstellen der Vorschau neue Commits gepusht, warten Sie auf die aktualisierte Vorschau, damit Sie keinen veralteten Stand testen.
- **Prototyp und Abnahmeszenarien durchlaufen**: Vergleichen Sie die laufende Oberfläche mit Ihrem freigegebenen HTML-Prototyp und den Abnahmekriterien und testen Sie sowohl Hauptabläufe – anlegen, bearbeiten, filtern, freigeben – als auch Randfälle.
- **Mit echten Fachrollen anmelden, um Berechtigungen zu prüfen**: Klicken Sie nicht nur als Systemadministrator durch und mergen Sie blind. Melden Sie sich als reguläre und eingeschränkte Rollen an, um Menüsichtbarkeit, zeilenbasierte Datenbereiche und gesperrte unberechtigte Aktionen zu überprüfen.

Informationen zur Konfiguration von Vorschau-Builds, zur Wiederholung von Deployments und zu Überspringregeln finden Sie unter [PR-Vorschauen](../configure/pr-previews.md#pr-previews).

## PR-Prüfungen und unabhängiges Review

Klicken Sie auf **View changes**, um den PR direkt bei Ihrem Code-Host zu öffnen, oder wechseln Sie in den Tab **Code & previews**, um verknüpfte PRs, Prüfstatus und Protokolllinks gebündelt einzusehen:

![PR-Prüfergebnisse, Vorschaudetails und Merge-Einstieg direkt in der Aufgabe](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

- **PR-Prüfungen**: Prüfquellen werden pro Repository konfiguriert und unterstützen Code-Host-CI, externe CI oder Agenten-Selbstprüfungen (siehe [Repository-Prüfungen](../configure/checks.md)). Jede nicht als **Reference** markierte Prüfung ist verpflichtend; fehlgeschlagene Referenzprüfungen blockieren das Mergen in Studio nicht.
- **Unabhängiges Code-Review**: Im Standard-Workflow bevorzugt der Lead-Agent für das unabhängige Review einen verfügbaren, geeigneten Agenten eines **anderen Modellanbieters** (und greift nur dann auf denselben Anbieter zurück, wenn kein anbieterübergreifendes Modell verfügbar ist). Review-Kriterien und Schweregrade richten sich nach den Review-[Skills](../project/skills.md) des Projekts. Blockierende Mängel gehen zur Behebung an die Implementierung zurück; Punkte außerhalb des aktuellen Umfangs werden mit Auswirkung und Nachweis zur separaten Nachverfolgung dokumentiert.

Treten bei einem PR in der Abnahme Merge-Konflikte auf oder schlagen Pflichtprüfungen fehl, klicken Sie in der Karte **Needs you** auf **Resolve conflicts**, **Fix failed checks** oder **Resolve conflicts and fix checks**. Die Aufgabe kehrt in **In Progress** zurück, damit ein Agent das Problem automatisch behebt:

![Fehlgeschlagene PR-Prüfungen direkt aus der Karte Needs you an einen Agenten zurückgeben](https://static-docs.nocobase.com/studio-en-fix-20261218-fe655663f1.webp)

## PR mergen

Sobald Ihre Tests in der Live-Vorschau erfolgreich waren, der PR kein Draft mehr ist, keine Merge-Konflikte bestehen und alle Pflichtprüfungen grün sind:

1. Klicken Sie auf **Merge**, prüfen Sie Ziel-Branch, Merge-Methode und Commit-Titel und bestätigen Sie.
2. Treffen während Ihrer Bestätigung neue Commits im PR ein, fordert Studio eine erneute Bestätigung an, sodass ungeprüfter Code nie versehentlich gemergt wird.
3. Sobald alle verknüpften PRs gemergt sind, wechselt die Aufgabe automatisch in den Status **Done**.

Bei Aufgaben ohne PR (etwa Recherche oder Dokumentation) klicken Sie auf **Accept**, um die Aufgabe abzuschließen.

**Zuständigkeiten und Grenzen beim Mergen**:

- Weder der Lead-Agent noch Ausführungs-Agenten können stellvertretend für eine Person eine Aufgabe abnehmen oder Code mergen.
- Merges nutzen vorrangig Ihr verbundenes persönliches Git-Konto und greifen nur dann auf die Workspace-Git-Verbindung zurück, wenn keines verknüpft ist. Berechtigungen und Branch-Schutzregeln Ihres Code-Hosts gelten dabei uneingeschränkt.
- Schlagen Pflichtprüfungen fehl oder liegt kein Prüfergebnis vor, können Mitglieder mit Override-Berechtigung **Merge anyway** wählen und eine Begründung angeben; Studio protokolliert diese Aktion sowohl am PR als auch in der Aufgabenaktivität (Agenten können keine Overrides ausführen).

Wenn Sie einen PR direkt beim Code-Host mergen, synchronisiert Studio den Status automatisch per Webhook oder Polling. Verwenden Sie **Mark as merged** nur dann, wenn eine manuelle Erfassung erforderlich ist. Wie Sie die Auslieferung nach dem Merge weiterverfolgen, erfahren Sie unter [Releases](../release/overview.md).

## Zur Überarbeitung zurückgeben

Entdecken Sie beim Testen in der Vorschau oder im Lieferbericht eine Abweichung, erzwingen Sie keinen Merge. Klicken Sie auf **Send back**, geben Sie präzise an, **mit welchem Konto Sie getestet haben, welche Schritte Sie ausgeführt haben, was tatsächlich passiert ist und was Sie erwartet haben**, und senden Sie die Rückmeldung ab. Die Aufgabe wechselt zurück auf **In Progress**, sodass der Lead-Agent Korrekturen beauftragt und das Ergebnis erneut zur Abnahme vorlegt:

```prompt
Als Einkäufer in der Vorschau angemeldet konnte ich weiterhin eine neue Bestellung für einen gesperrten Lieferanten anlegen. Bitte sperre neue Bestellungen für gesperrte Lieferanten, während bestehende Bestellungen sichtbar bleiben und Wareneingänge weiterhin möglich sind.
```

<span id="reopen"></span>

## Aufgabe wieder öffnen

Aufgaben, die vom Lead-Agenten verwaltet werden, lassen sich auch nach dem Erreichen von **Done** oder **Canceled** fortführen. Erwähnt die verantwortliche Person in einem Kommentar `@` Lead-Agent und beschreibt die Anschlussarbeiten, wechselt die Aufgabe automatisch zurück in **In Progress**. Ist noch eine Übergabe der Zuständigkeit offen, schließen Sie diese zuerst ab.
