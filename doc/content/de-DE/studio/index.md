---
title: Was ist Studio
metaDescription: NocoBase Studio ist eine Plattform für KI-Entwicklungs-Governance im Team, die Coding-Agenten wie Claude Code, Codex und OpenCode über Design, Entwicklung, Testing, Review und Release-Auslieferung hinweg koordiniert.
---

NocoBase Studio ist eine Plattform für KI-Entwicklungs-Governance im Team. Sie führt Coding-Agenten, Projektmanagement, Code-Review, Qualitätstests und Release-Auslieferung in einem gemeinsamen Workflow zusammen, damit Produkt- und Entwicklungsteams Geschäftsanwendungen nach einheitlichen Standards entwickeln und langfristig pflegen können.

![Studio koordiniert Agenten anwendungsübergreifend, sobald neue Anforderungen und Feedback in den Aufgaben-Workflow eingehen](https://static-docs.nocobase.com/studio-en-architecture-20261119-61e212f336.svg)

## Kernfunktionen

Lokale Coding-Agenten beschleunigen die Arbeit einzelner Entwickler – pflegt jedoch ein Team mehrere Anwendungen dauerhaft gemeinsam, führen isolierte Sitzungen rasch zu unklaren Anforderungen, wiederholten Übergaben, auseinanderdriftenden Standards und Kontextverlust. Studio macht aus individueller KI-Entwicklung eine strukturierte Team-Auslieferung durch vier Kernfunktionen:

- **Multi-Agenten-Auslieferung**: Verbinden Sie Coding-Tools wie Claude Code, Codex, OpenCode und Pi zusammen mit Modellen verschiedener Anbieter. Der Lead-Agent verteilt Design, Implementierung, Testing und unabhängige modellübergreifende Reviews gezielt nach Stärken.
- **Durchgängige Transparenz**: Teammitglieder reichen Anforderungen über **My Sessions** oder die Aufgabenliste ein. Diskussionen, Übergaben zwischen Agenten, Laufprotokolle, PR-Prüfungen, Vorschau-Apps und Lieferberichte bleiben geschlossen an einer einzigen Aufgabe gebunden.
- **Kontinuierliches Qualitätsmanagement**: Führen Sie automatisierte Live-Tests auf geschäftskritischen Szenarien in sechs Dimensionen aus – Funktionalität, Berechtigungen, Sicherheit, Performance, Codequalität und Benutzererlebnis – und legen Sie gefundene Probleme automatisch als Folgeaufgaben an.
- **Gemeinsame Standards und Liefertransparenz**: Halten Sie Engineering- und Review-Praktiken in **Skills** fest, dokumentieren Sie Fachregeln in **Knowledge Base** und **Project Memory** und verfolgen Sie Durchsatz sowie Modellkosten über Effizienz- und Nutzungsanalysen.

<figure class="map concept-map" aria-label="Projekte strukturieren Aufgaben und Repositories; Agenten und Runtimes führen die Arbeit aus; Skills, Knowledge Base und Project Memory liefern gemeinsamen Kontext">
<div class="row"><div class="box brand"><b>Projekte</b><span>Strukturieren Aufgaben, Repositories und Teamressourcen</span></div></div>
<div class="down">Aufgaben und Repositories gehören zum selben Projekt</div>
<div class="row c2"><div class="box human"><b>Aufgaben</b><span>Anforderungen, Verantwortliche, Fortschritt und Lieferungen</span></div><div class="box"><b>Repositories</b><span>Code, PRs und Releases</span></div></div>
<div class="down">Das Agenten-Team bearbeitet Aufgaben und reicht Codeänderungen ein</div>
<div class="row c2"><div class="box agent"><b>Agenten</b><span>Der Lead-Agent weist zu; Ausführungs-Agenten erledigen die Schritte</span></div><div class="box agent"><b>Runtimes</b><span>Stellen Coding-Tools, Modelle und Rechenleistung bereit</span></div></div>
<div class="row"><div class="box knowledge"><b>Skills · Knowledge Base · Project Memory</b><span>Liefern Standards, Fachdokumentation und Projektkontext</span></div></div>
</figure>

## Wie Menschen und Agenten die Arbeit teilen

In Studio geben Menschen die Produktrichtung vor, bestätigen zentrale Fachregeln, nehmen Lieferungen ab und entscheiden über den Release-Zeitpunkt. Das Agenten-Team übernimmt Designvorschläge, Implementierung, automatisierte Verifizierung, Fehlerbehebung und unabhängiges Code-Review.

::figure roles | Menschen verantworten Entscheidungen und Abnahme; der Lead-Agent koordiniert Ausführungs-Agenten zur Umsetzung der Aufgaben

Sobald eine Geschäftsregel oder Abwägung eine menschliche Entscheidung erfordert, pausiert der Lead-Agent den Schritt und fragt direkt beim Verantwortlichen nach. Haben automatisierte Prüfungen und das unabhängige Review bestanden, erstellt er einen Lieferbericht zur Abnahme. Den vollständigen Ablauf zeigt [Wie eine Anforderung umgesetzt wird](intro/how-a-request-gets-done.md).

## Zusammenspiel mit NocoBase

Studio orchestriert das Agenten-Team, das Anwendungen entwickelt und ausliefert, während die Anwendungen selbst auf [NocoBase](../manual/index.md) laufen. NocoBase stellt das gemeinsame Anwendungs-Fundament bereit – Benutzer, Berechtigungen, Organisationsstrukturen, Freigaben und Dateispeicher –, sodass sich die Agenten voll auf Ihre Geschäftslogik und Benutzeroberfläche konzentrieren können.

<figure class="map studio-architecture" aria-label="Ihr Team nutzt Studio, um Agenten beim Aufbau von Geschäftsanwendungen auf NocoBase zu koordinieren">
<div class="row"><div class="box team"><b>Ihr Team</b><span>Anforderungen einreichen · Regeln bestätigen · Abnehmen &amp; ausliefern</span></div></div>
<div class="down">Aufgaben über Studio steuern</div>
<div class="delivery"><div class="delivery-title"><b>NocoBase Studio</b><span>Entwicklung &amp; Auslieferung steuern</span></div><div class="row c2"><div class="box"><b>Lead-Agent</b><span>Schritte zuweisen · Ergebnisse verfolgen · Entscheidungen eskalieren</span></div><div class="box"><b>Ausführungs-Agenten</b><span>Design · Entwicklung · Testing · Review</span></div></div><div class="delivery-tools">Projekte &amp; Aufgaben · Git &amp; CI/CD · Skills &amp; Project Memory</div></div>
<div class="down">Bauen, verifizieren und ausliefern</div>
<div class="application"><div class="app-title"><b>Ihre Geschäftsanwendung</b><span>Fachfunktionen &amp; Benutzeroberfläche</span></div><div class="core-base"><b>NocoBase</b><span>Daten · Berechtigungen · Freigaben · Dateien</span></div></div>
</figure>

## Editionen

Sowohl Studio als auch die damit erstellten Anwendungen lassen sich vollständig selbst gehostet auf Ihrer eigenen Infrastruktur betreiben. Ihr Unternehmen behält die volle Hoheit über Code, Zugangsdaten und Daten und kann beliebige unterstützte Coding-Tools und Modelle einsetzen.

| Edition | Am besten geeignet für |
| --- | --- |
| Community Edition (CE) | Kostenfrei nutzbar. Enthält Standard- und Lightweight-Workflows sowie die zentrale Team-Auslieferung mit Abnahme durch den Aufgabenverantwortlichen. |
| Professional | Ergänzt [rollenübergreifende Zusammenarbeit](use/multi-role-workflow.md) und benutzerdefinierte Workflows mit getrennten Anforderern und Aufgabenverantwortlichen. |
| Enterprise (EE) | Enthält den gesamten Funktionsumfang von Professional plus kontinuierliches [Qualitätsmanagement](quality/overview.md): Verwaltung von Kernszenarien, Live-Tests in sechs Dimensionen und Qualitätstrend-Tracking. |

## Nächste Schritte

- [Schneller lokaler Test](setup/quick-try.md): Starten Sie in wenigen Minuten eine lokale Studio Community Edition auf Ihrem Laptop.
- [Produktiv-Bereitstellung](setup/install.md): Stellen Sie Studio auf Ihrem eigenen Server bereit und richten Sie den Betrieb mit lokalen Agenten ein.
- [Wie eine Anforderung umgesetzt wird](intro/how-a-request-gets-done.md): Verfolgen Sie ein durchgehendes Beispiel von der Anforderung bis zum Release.
- [Meine Sitzungen](join/runner-agent.md): Besprechen Sie Anforderungen im Browser mit dem Runner-Agenten und wandeln Sie sie mit einem Klick in Aufgaben um.
