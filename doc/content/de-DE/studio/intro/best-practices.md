---
title: Best-Practices-Leitfaden
metaDescription: Trennen Sie My Sessions und My Tasks klar, ordnen Sie Durchlaufzeiten richtig ein, kombinieren Sie lokale Coding-Agenten mit der Studio-Abnahme und nutzen Sie Vorlagen für Entwicklung und PR-Abnahme.
---

<p class="sbp-lead">Effektive Zusammenarbeit in Studio basiert auf einer klaren Grenze: <strong>My Sessions dient der Anforderungsklärung, Lösungsplanung und Unterstützung bei der Abnahme; My Tasks ist ausschließlich für die Ausführung bestimmt.</strong> Behandeln Sie jede Aufgabe als reinen Ausführungs-Subagenten, dann verdichtet sich die tägliche Entwicklung zu einem schnellen dreistufigen Kreislauf.</p>

## Zwei Kernbereiche mit klaren Grenzen

Zu wissen, wann Sie in [My Sessions](../join/runner-agent.md) diskutieren und wann Sie an [My Tasks](../use/my-tasks.md) übergeben, ist die Grundlage für den erfolgreichen Einsatz von Studio.

<div class="sbp-grid-2">
  <div class="sbp-card sbp-card-session">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My Sessions</div>
      <span class="sbp-badge sbp-badge-primary">Hauptchat · Denken &amp; entscheiden</span>
    </div>
    <p class="sbp-card-sub">Für <strong>Anforderungen, Problemanalyse, Lösungsentwurf und unterstütztes Review</strong>.</p>
    <ul class="sbp-list">
      <li>Unklare Anforderungen, Fachkontext, Umfang und Nicht-Ziele klären</li>
      <li>Ursachen analysieren und technische sowie UX-Optionen vergleichen</li>
      <li>Umsetzungsplan, schlanken Prototyp und Abnahmekriterien festzurren</li>
      <li>Aufgaben aufteilen und anlegen sowie Auffälligkeiten bei der Abnahme prüfen</li>
    </ul>
    <div class="sbp-card-foot"><strong>Stil:</strong> Frei erkunden, Rückfragen stellen und jede Unklarheit hier klären.</div>
  </div>
  <div class="sbp-card sbp-card-task">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My Tasks</div>
      <span class="sbp-badge sbp-badge-info">Subagent · Reine Ausführung</span>
    </div>
    <p class="sbp-card-sub">Für die <strong>Übernahme eines klaren Plans und die eigenständige Ende-zu-Ende-Umsetzung</strong>.</p>
    <ul class="sbp-list">
      <li>Der Lead-Agent orchestriert die Schritte und weist Ausführungs-Agenten zu</li>
      <li>Führt Prüfungen und Builds aus und stellt die PR-Vorschau bereit</li>
      <li>Prüft das Ergebnis zuerst selbst anhand der Abnahmekriterien der Aufgabe</li>
      <li>Veröffentlicht Lieferbericht und Vorschau-Link und wechselt zu <strong>In Review</strong></li>
    </ul>
    <div class="sbp-card-foot"><strong>Stil:</strong> Konkrete, eindeutige Anweisungen geben – <strong>offene Fragen vermeiden</strong>.</div>
  </div>
</div>

<div class="sbp-callout" role="note">
  <div class="sbp-callout-title">Grundregel: Jede Aufgabe als reinen Ausführungs-Subagenten behandeln – keine Anforderungen in der Aufgabe diskutieren</div>
  <p>Aufgaben laufen asynchron über orchestrierte Schritte hinweg. Wenn Sie innerhalb einer Aufgabe Anforderungen besprechen, Details abwägen oder offene Fragen stellen, führt das zu <strong>langen Durchlaufzeiten pro Rückfrage</strong> und oft zu verfrühten Änderungen, die <strong>am Ziel vorbeigehen und Nacharbeit verursachen</strong>.</p>
  <p><strong>Stattdessen:</strong> Verlagern Sie jede Diskussion, Analyse und Abwägung zurück in <strong>My Sessions</strong> und kehren Sie erst mit einer konkreten Anweisung zur Aufgabe zurück.</p>
</div>

## Zusammenarbeitsmodell: Eine Hauptsitzung steuert mehrere Ausführungsaufgaben

::figure studio-best-practices-style+studio-sessions-and-tasks | My Sessions verdichtet Anforderungen zu finalen Plänen und verteilt sie; die Aufgaben 1, 2 und 3 laufen unabhängig voneinander.

## Vereinfachter dreistufiger Entwicklungsablauf

Die tägliche Entwicklung folgt drei klaren Schritten (siehe [PR-Vorschauen](../configure/pr-previews.md) und [Abnehmen und mergen](../use/accept.md)):

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Lösungsentwurf</div>
        <span class="sbp-badge sbp-badge-primary">My Sessions</span>
      </div>
      <p>Besprechen Sie Anforderungen, Grenzen und den Umsetzungsplan mit einem Agenten in <strong>My Sessions</strong> und fügen Sie bei UI-Änderungen einen schlanken Prototyp nach den Frontend-Konventionen Ihres Projekts bei. <strong>Vergewissern Sie sich, dass der Plan vollständig ist und keine offenen Punkte enthält</strong>, bevor Sie die eigenständige Beschreibung samt Abnahmekriterien erstellen und Aufgaben starten.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Ausführung durch den Agenten</div>
        <span class="sbp-badge sbp-badge-info">My Tasks</span>
      </div>
      <p>Starten Sie die Aufgabe, damit der Lead-Agent Implementierung, Prüfungen und Vorschau-Builds selbstständig koordiniert. Vermeiden Sie beiläufiges Chatten während der Ausführung – wechselt die Aufgabe auf <strong>Blocked</strong> und erfordert eine Entscheidung, klären Sie die Optionen zuerst in <strong>My Sessions</strong> und antworten Sie danach mit einer klaren Anweisung.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Selbstprüfung und menschliche Abnahme</div>
        <span class="sbp-badge sbp-badge-success">My Tasks &amp; My Sessions</span>
      </div>
      <p>Die Abnahme durchläuft zwei Stufen – zuerst die Selbstprüfung des Agenten in der Aufgabe, danach die menschliche Freigabe in der Vorschau:</p>
      <div class="sbp-substeps">
        <div class="sbp-substep">
          <div class="sbp-substep-label">Stufe 1 · Selbstprüfung in der Aufgabe</div>
          <p>Vor dem Wechsel zu <strong>In Review</strong> prüfen die Agenten jeden Punkt der <strong>Abnahmekriterien</strong>, bestehen die Prüfungen und hängen Lieferbericht sowie Vorschau-Link an.</p>
        </div>
        <div class="sbp-substep">
          <div class="sbp-substep-label">Stufe 2 · Menschliche Vorschau-Abnahme (Agent-unterstützt)</div>
          <p>Prüfen Sie, ob die Vorschau dem neuesten Commit entspricht, und testen Sie Kernabläufe sowie Berechtigungen mit <strong>echten Fachrollen</strong> (bei der Fehlersuche hilft <strong>My Sessions</strong>). Nennen Sie beim Zurückgeben <strong>verwendetes Konto, durchgeführte Schritte, tatsächliches und erwartetes Ergebnis</strong> und mergen Sie nach erfolgreicher Prüfung.</p>
        </div>
      </div>
    </div>
  </div>
</div>

## Vier zentrale Regeln für den Lösungsentwurf

<p class="sbp-desc">Die Ausführungsqualität hängt maßgeblich von der Eingabe aus Schritt 1 ab. Prüfen Sie diese vier Punkte vor dem Aufgabenstart:</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Regel 01</span>
      <div class="sbp-rule-title">Eigenständige Beschreibung ohne TBD – Berechtigungen und Grenzen klären</div>
    </div>
    <p>Jede Aufgabe läuft isoliert und kennt keine unausgesprochenen Absprachen aus einer Sitzung. Legen Sie vor dem Start alles ohne TBD-Punkte fest und nennen Sie explizit <strong>Berechtigungen, Auswirkungen auf Bestandsdaten, Out-of-Scope-Punkte und prüfbare Abnahmekriterien</strong>.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Empfohlen</span>Ziele, Umfang, Berechtigungs- und Bestandsdatenregeln sowie testbare Abnahmekriterien vollständig in die Aufgabe schreiben.</div>
      <div><span class="sbp-no">Vermeiden</span>Nur einen einzeiligen Titel oder den Normalfall notieren und offene Fragen dem Agenten überlassen.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Regel 02</span>
      <div class="sbp-rule-title">Zuerst Codebasis lesen und vorhandene Funktionen wiederverwenden</div>
    </div>
    <p>Wählen Sie in <strong>My Sessions</strong> das Zielprojekt aus und lassen Sie den Agenten bestehende Tabellen, Komponenten und eingebaute Funktionen (z. B. Berechtigungen, Freigaben, Dateispeicher) prüfen, bevor Sie Änderungen planen – so passt der Entwurf zur realen Architektur statt das Rad neu zu erfinden.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Empfohlen</span>Den Sitzungs-Agenten zuerst den Ist-Zustand und wiederverwendbare Module ermitteln lassen, dann den Plan festlegen.</div>
      <div><span class="sbp-no">Vermeiden</span>Ohne Projektauswahl planen oder APIs und Tabellen aus dem Gedächtnis vorgeben.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Regel 03</span>
      <div class="sbp-rule-title">Material in My Sessions verdichten – keine Großdokumente, ZIPs oder geschützten Links</div>
    </div>
    <p>Isolierte Runtimes haben keinen Zugriff auf Ihre persönliche Anmeldung für geschützte Links, und externe Dokumente ändern sich oft nachträglich; auch Dutzende Seiten Rohdokumentation oder <code>.zip</code>-Archive verwässern Kernregeln und fördern Fehlinterpretationen.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Empfohlen</span>Externe Quellen, Entwürfe und Archive zuerst in <strong>My Sessions</strong> auswerten und die bestätigten Kernaussagen in die Aufgabe schreiben.</div>
      <div><span class="sbp-no">Vermeiden</span>Riesige PRDs oder <code>.zip</code>-Archive anhängen oder Wiki-, Dokument- bzw. Figma-URLs als alleinige Spezifikation einfügen.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Regel 04</span>
      <div class="sbp-rule-title">Bei UI-Änderungen erst schlanken Prototyp bauen und Projektkonventionen einhalten</div>
    </div>
    <p>Seitenlayouts und komplexe Interaktionen lassen sich per Text allein kaum abstimmen – erstellen Sie bei UI-Änderungen zuerst einen einseitigen HTML-Prototyp in <strong>My Sessions</strong> und richten Sie ihn am bestehenden UI-System Ihres Projekts aus. Bei NocoBase-Anwendungen bedeutet das typischerweise:</p>
    <div class="sbp-pills" aria-label="Beispielhafte Frontend-Konventionen">
      <span class="sbp-pill">shadcn/ui-Komponenten</span>
      <span class="sbp-pill">Semantische Theme-Tokens</span>
      <span class="sbp-pill">Bestehende Seitenlayouts</span>
      <span class="sbp-pill">Einheitliche Formulare &amp; Tabellen</span>
      <span class="sbp-pill">Konsistente Dialoge / Sheets</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Empfohlen</span>Layout und Interaktion zuerst per Einzelseiten-Prototyp abstimmen und bestehende Komponenten sowie Theme-Tokens wiederverwenden.</div>
      <div><span class="sbp-no">Vermeiden</span>Komplexe Oberflächen nur textlich beschreiben oder eigenes Styling erfinden, das mit dem Rest der Anwendung bricht.</div>
    </div>
  </div>
</div>

## Praxisszenarien und Zeitbedarf richtig einordnen

<p class="sbp-desc">Wer versteht, warum eine einzelne Studio-Aufgabe länger dauert, und je nach Phase lokale Coding-Agenten mit <strong>My Sessions</strong> kombiniert, reduziert Wartezeiten und Nacharbeit spürbar.</p>

### Warum eine Studio-Aufgabe länger dauert

Ein lokaler Coding-Agent stoppt, sobald er Code für eine Person geschrieben hat. Eine Standardaufgabe in Studio automatisiert im Hintergrund die gesamte Team-Lieferkette (siehe [Workflows](../project/workflows.md)):

- **Automatisierte Lieferkette**: Legt einen isolierten Branch an, lädt Projekt-Skills und Memory, erstellt bei Bedarf einen Umsetzungsplan, implementiert und behebt fehlgeschlagene Prüfungen automatisch, führt ein **unabhängiges modellübergreifendes Review eines anderen Anbieters** durch, stellt eine Live-PR-Vorschau bereit und prüft vor dem Lieferbericht alle Abnahmekriterien selbst.
- **Was Sie damit gewinnen**: Die längere asynchrone Laufzeit je Aufgabe ermöglicht parallele Ausführung ohne Terminal-Betreuung und teamtaugliche Lieferqualität – Menschen konzentrieren sich auf Konzept und Abnahme.
- **Kleine Änderungen beschleunigen**: Stellen Sie risikoarme Anpassungen (z. B. Texte oder Feldnamen) in den Aufgabeneigenschaften auf den **Lightweight**-Workflow um und aktivieren Sie bei Bedarf **No preview required** (siehe [PR-Vorschauen](../configure/pr-previews.md)).

### Grundlage mit lokalem Coding-Agenten bauen, dann in Studio abnehmen

Unterschiedliche Phasen brauchen ein anderes Verhältnis aus Sofort-Feedback und Governance – nicht jeder Schritt muss im selben Modus laufen:

- **0-auf-1-Grundaufbau und starke Exploration**: Grundgerüst, zentrale Seitenlayouts und schnelle Prototypen profitieren von direkter Echtzeit-Iteration mit einem lokalen Coding-Agenten. Sobald die Basis steht, pushen Sie ins Repository und öffnen einen PR, damit Studio automatisierte Prüfungen, unabhängiges Review und Live-PR-Vorschau übernimmt (siehe [Vorlage für Abnahmeaufgaben zu einem bestehenden PR](#vorlage-für-abnahmeaufgaben-zu-einem-bestehenden-pr)).
- **1-auf-N-Weiterentwicklung und Teamarbeit**: Ist das Fundament stabil, laufen alltägliche Features, Bugfixes und parallele Teamarbeit über den Studio-Kreislauf **My Sessions → My Tasks → Vorschau-Abnahme**. Über `nb-studio` lässt sich Ihr lokaler Coding-Agent zusätzlich zum Prüfen und Anlegen von Aufgaben anbinden (siehe [Lokalen Coding-Agenten nutzen](../join/local-agent.md)).

### Große Anforderungen in eigenständig abnehmbare Fach-Scheiben aufteilen

Packen Sie weder ein ganzes Modul in eine einzige Mammutaufgabe (übergroße PRs, wiederholte Review-Schleifen, schwer prüfbare Vorschauen), noch trennen Sie mechanisch nach Schichten („Aufgabe 1 Backend, Aufgabe 2 Frontend“, wodurch Aufgabe 1 sich nicht fachlich in der Vorschau testen lässt und Aufgabe 2 warten muss).

- **Vertikale, prüfbare Schleifen schneiden**: Jede Aufgabe sollte idealerweise einen kleinen, geschlossenen Ablauf liefern, der sich eigenständig in der Live-Vorschau demonstrieren und abnehmen lässt.
- **Reihenfolge über Voraussetzungen steuern, nur konfliktfreies parallelisieren**: Bei zwingender Reihenfolge richten Sie **Voraussetzungen** in den Aufgabeneigenschaften ein (siehe [Anforderung erstellen](../use/raise-a-request.md)); parallel laufen sollten nur Aufgaben auf getrennten Dateibereichen.

### Viele kleine Aufgaben gebündelt vom Agenten bearbeiten lassen

Nach einer Testrunde fallen oft viele Kleinigkeiten an (Textkorrekturen, Abstände, zusätzliche Filter). Statt jedes Formular einzeln auszufüllen und manuell nachzuverfolgen, übergeben Sie die gesamte Liste an einen Agenten in **My Sessions** (oder an einen per `nb-studio` verbundenen lokalen Coding-Agenten):

- **Änderungen an derselben Seite oder demselben Modul zu einer Aufgabe bündeln**: Mehrere parallele PRs auf dieselben Dateien führen zu ständigen Merge-Konflikten und vervielfachen Review- und Vorschauzeiten.
- **Unabhängige Kleinigkeiten in einem Rutsch aufteilen und parallel ausführen**: Lassen Sie den Agenten Beschreibungen und Abnahmekriterien gesammelt erstellen und risikoarme Aufgaben im **Lightweight**-Workflow anlegen; anschließend fassen Sie Status und abnahmebereite Aufgaben direkt über die verknüpfte Aufgabenliste in **My Sessions** zusammen.

### Bei blockierten Aufgaben in My Sessions den Agenten nach Lösungen fragen

Wechselt eine Aufgabe auf **Blocked** mit einer **Needs you**-Karte und Sie sind bei fachlichen Auswirkungen, technischen Abwägungen oder Fehlerursachen unsicher, stellen Sie keine offenen Rückfragen im Aufgaben-Thread – jede Rückfrage löst eine neue Orchestrierungsrunde mit langer Wartezeit aus.

- **Direkt mit Aufgabenkontext beraten lassen**: Klicken Sie oben rechts auf der Aufgabenseite auf **Ask Agent** (lädt den Kontext der Aufgabe automatisch; siehe [Fortschritt verfolgen](../use/follow-progress.md)) oder ziehen Sie die blockierte Aufgabe mit `#<Aufgaben-ID>` in Ihre Themensitzung.
- **Erst klären, dann anweisen**: Lassen Sie den Sitzungs-Agenten Code und Ausführungsprotokolle lesen, den Blocker erklären und Optionen mit Vor- und Nachteilen vergleichen; erst nach Ihrer Entscheidung schreiben Sie die klare Vorgabe zurück in die Aufgabe.

### Dauerhafte Regeln in Skills, Wissensdatenbank und Project Memory verankern

Dieselben Konventionen und Geschäftsregeln in jeder Aufgabenbeschreibung zu wiederholen kostet Zeit und führt zu Lücken. Hinterlegen Sie dauerhafte Regeln an der passenden Stelle, damit künftige Aufgaben sie automatisch nutzen:

- **Code-, UI- und Review-Konventionen**: Als [Skills](../project/skills.md) speichern und als ständige Projekt-Skills einbinden, damit sie nicht bei jeder Aufgabe neu erklärt werden müssen.
- **Langfristige Fachrichtlinien und Referenzdokumente**: In der [Wissensdatenbank](../project/knowledge-base.md) pflegen – gemeinsam zugänglich für Team und Agenten mit geregelten Berechtigungen.
- **Während Entwicklung und Abnahme geklärte Detailregeln**: Gemeinsam mit PRs im [Project Memory](../project/project-memory.md) festhalten, damit Kontext über Personen- und Modellwechsel hinweg erhalten bleibt, und veraltete Einträge regelmäßig bereinigen.

## Kommunikation in Aufgaben: Klare Anweisungen vs. offene Fragen

<p class="sbp-desc">Fragen Sie sich vor jeder Antwort in einer Aufgabe: „Enthält dieser Text eine offene Frage oder eine unentschiedene Wahl?“ Wenn ja, klären Sie sie zuerst in <strong>My Sessions</strong>.</p>

<div class="sbp-table-wrap">
  <table class="sbp-table">
    <thead>
      <tr>
        <th style="width:18%">Situation</th>
        <th style="width:40%">Vermeiden (fragen / chatten in der Aufgabe)</th>
        <th style="width:42%">Bevorzugen (in der Sitzung entscheiden, Anweisung senden)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>UI-Interaktion</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>„Soll das Erstellungsformular ein Dialog oder eine Seitenleiste sein? Was fühlt sich besser an?“</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>„Erstellungsformular von Dialog auf ein mittelbreites Sheet rechts umstellen, Felder unverändert lassen; nach erfolgreichem Speichern schließen und Liste neu laden.“</td>
      </tr>
      <tr>
        <td>Fehler in der Vorschau</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>„In der Vorschau passiert beim Klick auf Speichern nichts – schlägt die API fehl oder sendet das Frontend nichts? Kannst du nachsehen?“</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Zuerst in <strong>My Sessions</strong> analysieren, dann anweisen: „Speichern-Button korrigieren: Bei ungültigen Eingaben Validierungsfehler am jeweiligen Feld anzeigen und die API erst bei gültigem Formular aufrufen.“</td>
      </tr>
      <tr>
        <td>Umfangsänderung unterwegs</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>„Könntest du nebenbei noch einen Massenexport einbauen? Falls es zu aufwendig ist, lass es einfach weg.“</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>In <strong>My Sessions</strong> entscheiden, ob es hier hinein- oder in eine eigene Aufgabe gehört; falls enthalten, klar vorgeben: „CSV-Export-Button in die Listen-Toolbar aufnehmen, nur gefilterte Zeilen exportieren, gleiche Berechtigung wie Listenansicht.“</td>
      </tr>
      <tr>
        <td>Entscheidung bei Blocker</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>„Hier hängt es – welche Option (A oder B) beeinflusst bestehende APIs weniger? Ich bin mir unsicher.“</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Zuerst in <strong>My Sessions</strong> Optionen abwägen, dann mit der Entscheidung antworten: „Option A umsetzen: bestehende API-Felder abwärtskompatibel behalten, das neue Feld optional machen und Unit-Tests ergänzen.“</td>
      </tr>
    </tbody>
  </table>
</div>

## Wiederverwendbare Vorlage für Aufgabenbeschreibungen

### Standard-Vorlage für Entwicklungsaufgaben

Sobald der Entwurf in **My Sessions** ohne offene Punkte abgeschlossen ist, strukturieren Sie die Aufgabe nach dieser Vorlage – so bleibt der Kontext vollständig und Stufe 1 hat klare Prüfkriterien.

```markdown title="Standard-Vorlage für Aufgabenbeschreibungen (Markdown)"
## Hintergrund und Ziel
- Welches Problem gelöst wird und welches Ergebnis erwartet wird (ein Satz zum Kernnutzen)

## Umsetzungsplan (final, ohne offene Punkte)
- Betroffene Seiten / Module / APIs / Tabellen: explizit benennen (fachliche Anforderer können technische Pfade vom Sitzungs-Agenten aus der Codebasis ergänzen lassen)
- Zentrale Geschäftsregeln und Interaktionslogik (vollständig festgelegt, keine TBD-Punkte):
  1. Regel 1 (wichtige Felder, Statusübergänge, Berechtigungen)
  2. Regel 2 (Validierungsmeldungen, Leerzustände, Randfälle)

## Außerhalb des Umfangs (Out of Scope)
- Explizit aufführen, was unverändert bleibt, um Ausuferung zu verhindern

## Schlanker Prototyp (optional, bei UI-Änderungen)
- Kompakten Einzelseiten-Prototyp nach den Frontend-Konventionen Ihres Projekts anhängen (bei NocoBase-Apps z. B. shadcn/ui und semantische Tokens)
- Keine riesigen Spezifikationen, ZIP-Archive oder geschützten externen Links anhängen

## Abnahmekriterien (Selbstprüfung in der Aufgabe + Vorschau-Abnahme)
1. [Verhalten] Konkret überprüfbares Verhalten und erwartetes Ergebnis
2. [UI / Konventionen] (Bei UI-Änderungen) Entspricht den Frontend-Konventionen des Projekts über Themes und schmale Viewports hinweg
3. [Randfälle / Berechtigungen] Ungültige Eingaben und fehlende Berechtigungen verhalten sich wie festgelegt
4. [Lieferung] Alle Pflichtprüfungen bestanden und alle Punkte lassen sich in der Vorschau verifizieren
```

### Vorlage für Abnahmeaufgaben zu einem bestehenden PR

Wenn Sie die Grundimplementierung bereits lokal mit einem lokalen Coding-Agenten abgeschlossen und als PR gepusht haben, erstellen Sie die Abnahmeaufgabe nach dieser Struktur und verknüpfen den PR mit der Aufgabe, damit die Agenten **Prüfungen, unabhängiges Review, Vorschau-Verifizierung und Korrekturen direkt auf dem bestehenden PR-Branch ausführen und keinen zweiten PR anlegen**:

```markdown title="Abnahmevorlage für bestehende PRs (Markdown)"
## Bestehender PR und Hintergrund
- Ziel-Repository und PR: <Repository> #<PR-Nummer> (Branch: <Quell-Branch> -> <Ziel-Branch>)
- Ausführungsanweisung: Die Grundimplementierung liegt bereits auf diesem PR; Prüfungen, unabhängiges modellübergreifendes Review und Korrekturen direkt auf diesem PR-Branch durchführen – keinen neuen Branch anlegen und nicht neu implementieren
- Ziel: Ein Satz zum gelösten Problem und zum fachlichen Nutzen dieses PR

## Änderungsumfang und Prüfvoraussetzungen
- Betroffene Seiten / Module / APIs / Tabellen: zentrale Änderungsbereiche aufführen
- Prüfvoraussetzungen und Einstiegspunkte: benötigte Umgebungsvariablen oder Beispieldaten, Startseite/Menü sowie Testrollen-Konten
- Lokal geprüft: z. B. Unit-Tests und lokale Kernabläufe
- Schwerpunkt für Studio-Prüfung: z. B. Mehrrollen-Berechtigungen, Randfälle und Live-PR-Vorschau

## Anforderungen an Review und Korrekturen
- Review-Schwerpunkte: Einhaltung der Geschäftsregeln, Rechteausweitungsrisiken, Datenkompatibilität und Regressionen, Code- und UI-Konventionen des Projekts
- Fehlerbehebung: Bei fehlgeschlagenen Pflichtprüfungen oder blockierenden Review-Befunden direkt auf diesem PR-Branch korrigieren und pushen, bis alle Prüfungen bestehen und die Vorschau dem neuesten Commit entspricht
- Außerhalb des Umfangs (Out of Scope): Explizit benennen, was in diesem PR nicht umgebaut werden soll

## Abnahmekriterien (Selbstprüfung in der Aufgabe + Vorschau-Abnahme)
1. [Verhalten] Konkrete Kernabläufe und erwartete Ergebnisse punktweise überprüfen
2. [Berechtigungen / Randfälle] Menüs, Datensichtbarkeit und blockierte unzulässige Aktionen mit echten Fachrollen (nicht nur als Admin) prüfen
3. [UI / Konventionen] (Bei UI-Änderungen) Entspricht den Frontend-Konventionen des Projekts über Themes und schmale Viewports hinweg
4. [Lieferung] Alle Pflichtprüfungen bestanden, keine blockierenden Review-Punkte, Live-PR-Vorschau erreichbar samt Lieferbericht und Prüfnachweisen
```
