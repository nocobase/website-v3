---
title: Best-Practices-Leitfaden
metaDescription: Trennen Sie My Sessions und My Tasks klar voneinander, arbeiten Sie im dreistufigen Ablauf aus Entwurf, Ausführung und Abnahme und erstellen Sie eigenständige Aufgabenbeschreibungen für NocoBase Studio.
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

Keine schwerfälligen Freigabestufen oder manuellen Übergaben – die tägliche Entwicklung reduziert sich auf drei klare Schritte (siehe [PR-Vorschauen](../configure/pr-previews.md) und [Abnehmen und mergen](../use/accept.md)):

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Lösungsentwurf mit dem Agenten</div>
        <span class="sbp-badge sbp-badge-primary">My Sessions</span>
      </div>
      <p>Besprechen Sie Anforderungen, Grenzen und den Umsetzungsplan mit einem Agenten in <strong>My Sessions</strong> und fügen Sie bei UI-Änderungen einen schlanken Prototyp nach NocoBase-Frontend-Konventionen bei. <strong>Vergewissern Sie sich, dass der Umsetzungsplan vollständig ist und keine offenen Punkte enthält</strong>, bevor Sie die eigenständige Beschreibung samt Abnahmekriterien erstellen und Aufgaben starten.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Ausführung durch den Agenten</div>
        <span class="sbp-badge sbp-badge-info">My Tasks</span>
      </div>
      <p>Starten Sie die Aufgabe, damit der Lead-Agent Implementierung, Prüfungen und Vorschau-Builds selbstständig koordiniert. Vermeiden Sie beiläufiges Chatten während der Ausführung – wechselt die Aufgabe auf <strong>Blocked</strong> oder wird eine Änderung nötig, antworten Sie mit einer klaren Anweisung; komplexe Fragen klären Sie zuerst in <strong>My Sessions</strong>.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Abnahme mit Agenten-Unterstützung</div>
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
          <p>Testen Sie echte Seiten und Geschäftsabläufe in der <strong>Vorschau-Umgebung</strong>; nutzen Sie bei der Fehlersuche einen Agenten in <strong>My Sessions</strong> und mergen Sie nach erfolgreicher Prüfung.</p>
        </div>
      </div>
    </div>
  </div>
</div>

## Vier zentrale Regeln für den Lösungsentwurf

<p class="sbp-desc">Die Ausführungsqualität wird durch die Eingabe aus Schritt 1 begrenzt. Halten Sie diese vier Regeln konsequent ein:</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Regel 01</span>
      <div class="sbp-rule-title">Keinen Kontext auslassen</div>
    </div>
    <p>Jede Aufgabe läuft isoliert und kann implizite Absprachen aus einer Sitzung nicht erraten, wenn sie nicht in der Aufgabe stehen.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Empfohlen</span>Die Beschreibung vollständig halten: Ziel, Umfang, Nicht-Ziele und Abnahmekriterien.</div>
      <div><span class="sbp-no">Vermeiden</span>Einen einzeiligen Titel schreiben und erwarten, dass die Aufgabe Regeln selbst errät.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Regel 02</span>
      <div class="sbp-rule-title">Plan ohne offene Punkte abschließen; keine riesigen Dokumente oder ZIPs</div>
    </div>
    <p>Klären Sie vor dem Start jede Entscheidung ohne offene TBD-Punkte. Schreiben Sie Kernlogik, Feldregeln und Abnahmekriterien direkt in den Aufgabentext und fügen Sie höchstens einen schlanken Prototyp an.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Empfohlen</span>Den finalen Plan direkt in die Aufgabe schreiben (null TBD) + einen schlanken Einzelseiten-Prototyp.</div>
      <div><span class="sbp-no">Vermeiden</span>Mit ungeklärten Punkten starten oder umfangreiche Dokumente bzw. <code>.zip</code>-Archive anhängen.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Regel 03</span>
      <div class="sbp-rule-title">Keine externen Links direkt einfügen</div>
    </div>
    <p>Isolierte Runtimes haben keinen Zugriff auf Ihre persönliche Anmeldung für geschützte Links, und externe Dokumente können sich nachträglich ändern.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Empfohlen</span>Externe Quellen zuerst in <strong>My Sessions</strong> auswerten und die bestätigten Ergebnisse in die Aufgabe übernehmen.</div>
      <div><span class="sbp-no">Vermeiden</span>Wiki-, Dokument- oder Figma-URLs als alleinige Spezifikation einfügen.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Regel 04</span>
      <div class="sbp-rule-title">NocoBase-Frontend-Konventionen im Prototyp einhalten</div>
    </div>
    <p>Richten Sie Prototypen von Anfang an am bestehenden UI-System aus, um Stilbrüche, Sonderkomponenten und Nacharbeit zu vermeiden.</p>
    <div class="sbp-pills" aria-label="NocoBase-Frontend-Konventionen">
      <span class="sbp-pill">shadcn/ui-Komponenten</span>
      <span class="sbp-pill">Semantische Tokens</span>
      <span class="sbp-pill">Eine Hauptaktion im PageHeader</span>
      <span class="sbp-pill">DataTable + …-Zeilenmenü</span>
      <span class="sbp-pill">Sheet / Dialog / AlertDialog</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Empfohlen</span>Standard-Layouts, Basiskomponenten und Theme-Tokens wiederverwenden, damit der Code nahtlos entsteht.</div>
      <div><span class="sbp-no">Vermeiden</span>Eigenes Styling erfinden, das mit dem Rest der Anwendung bricht.</div>
    </div>
  </div>
</div>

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
    </tbody>
  </table>
</div>

## Wiederverwendbare Vorlage für Aufgabenbeschreibungen

<p class="sbp-desc">Sobald der Entwurf in <strong>My Sessions</strong> ohne offene Punkte abgeschlossen ist, strukturieren Sie die Aufgabe nach dieser Vorlage – so bleibt der Kontext vollständig und Stufe 1 hat klare Prüfkriterien.</p>

```markdown title="Vorlage für Aufgabenbeschreibungen (Markdown)"
## Hintergrund und Ziel
- Welches Problem gelöst wird und welches Ergebnis erwartet wird (ein Satz zum Kernnutzen)

## Umsetzungsplan (final, ohne offene Punkte)
- Betroffene Seiten / Module / APIs / Tabellen: explizit benennen
- Zentrale Geschäftsregeln und Interaktionslogik (vollständig festgelegt, keine TBD-Punkte):
  1. Regel 1 (wichtige Felder, Statusübergänge, Berechtigungen)
  2. Regel 2 (Validierungsmeldungen, Leerzustände, Randfälle)

## Außerhalb des Umfangs (Out of Scope)
- Explizit aufführen, was unverändert bleibt, um Ausuferung zu verhindern

## Schlanker Prototyp (optional)
- Kompakten Einzelseiten-Prototyp nach NocoBase-Frontend-Konventionen anhängen (shadcn/ui, semantische Tokens, Standard-Layout)
- Keine riesigen Spezifikationen, ZIP-Archive oder geschützten externen Links anhängen

## Abnahmekriterien (Selbstprüfung in der Aufgabe + Vorschau-Abnahme)
1. [Verhalten] Konkret überprüfbares Verhalten und erwartetes Ergebnis
2. [UI / Konventionen] Entspricht den NocoBase-Frontend-Konventionen im hellen/dunklen Theme und auf schmalen Viewports
3. [Randfälle / Berechtigungen] Ungültige Eingaben und fehlende Berechtigungen verhalten sich wie festgelegt
4. [Lieferung] Erforderliche Prüfungen sind grün und alle Punkte lassen sich in der Vorschau verifizieren
```

<div class="sbp-summary" aria-label="Kurzzusammenfassung">
  <div class="sbp-summary-item">
    <strong>My Sessions = Denken &amp; entscheiden</strong>
    <span>Anforderungen klären, Ursachen prüfen, Pläne festzurren und Abnahme unterstützen.</span>
  </div>
  <div class="sbp-summary-item">
    <strong>My Tasks = Ausführungs-Subagent</strong>
    <span>Nur fertige Pläne und konkrete Anweisungen übergeben – kein Chat, keine offenen Fragen.</span>
  </div>
  <div class="sbp-summary-item">
    <strong>Saubere Eingabe = Auf Anhieb richtig</strong>
    <span>Null offene Punkte, vollständiger Kontext, keine ZIPs oder Rohlinks, Prototypen nach NocoBase-Regeln.</span>
  </div>
</div>
