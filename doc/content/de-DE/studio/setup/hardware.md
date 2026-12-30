---
title: Hardware- und Kapazitätsplanung
metaDescription: Dimensionieren Sie CPU, RAM und Speicher für den Studio-Server und Runner-Hosts im lokalen Test oder in verteilten Team-Umgebungen inklusive paralleler Sitzungen und Vorschau-Apps.
---

Eine passende Dimensionierung von CPU, Arbeitsspeicher und Datenträger für Ihren Studio-Server und Ihre Runner-Hosts verhindert, dass parallele Builds um Ressourcen konkurrieren, gleichzeitige Sitzungen an Speichergrenzen stoßen oder Vorschau-Apps unerwartet gestoppt werden. Die Ressourcenlast von Studio verteilt sich auf zwei Hauptbereiche: parallele Entwicklung und Builds auf den Runner-Hosts sowie gehostete Vorschau- und Testanwendungen auf dem Studio-Server.

## Dimensionierung für den lokalen Test

Der [schnelle lokale Test](quick-try.md) betreibt Studio, PostgreSQL, einen lokalen Git-Server (Gitea) und einen persönlichen Runner auf einem einzigen Rechner.

- **Empfohlener Ausgangspunkt**: Stellen Sie **Max concurrency** des Runners auf **2** ein und reservieren Sie mindestens **8 GB** verfügbaren Arbeitsspeicher für gleichzeitige Sitzungen.
- **Systemreserve**: Planen Sie darüber hinaus genügend Speicher für das Betriebssystem, Docker-Container und geöffnete Vorschauanwendungen ein.
- **Vor dem Skalieren messen**: Führen Sie zunächst eine repräsentative Entwicklungsaufgabe aus, öffnen Sie deren Vorschau und prüfen Sie freien Arbeitsspeicher sowie CPU-Auslastung, bevor Sie die Parallelität erhöhen.

## Verteilte Team-Bereitstellung

Betreiben Sie für den produktiven Team-Einsatz den Studio-Server und die Runner-Hosts auf getrennten Maschinen oder isolierten VMs, damit Builds und Tests die Reaktionszeit der Plattform nicht beeinträchtigen:

| Host-Rolle | Empfohlene Start-CPU | Empfohlener Start-RAM | Empfohlener Start-Speicher |
| --- | --- | --- | --- |
| Studio-Server | 4 vCPU | 16 GB | 100 GB+ |
| Runner-Host (je Host) | 16 vCPU | 32 GB | 200 GB+ |

### Dimensionierung des Studio-Servers

Studio übernimmt die Web-Oberfläche, die Aufgaben-Orchestrierung, die Speicherung von Build-Artefakten und gehostete Vorschauanwendungen:

- **Arbeitsspeicher**: Reservieren Sie ausreichend Kapazität für die maximale Anzahl gleichzeitig laufender Vorschau- und Testanwendungen. Läuft PostgreSQL auf demselben Host, kalkulieren Sie den Datenbank-Cache separat ein.
- **Datenträger**: Berücksichtigen Sie gespeicherte Build-Artefakte, Arbeitsverzeichnisse der Vorschauen, hochgeladene Anhänge und Protokolle. Wenn Ihr Team wächst, lagern Sie Anhänge und Artefakte in Objektspeicher aus – siehe [Datei- und Artefaktspeicher](../reference/storage.md).

<span id="runner-hardware-and-concurrent-sessions"></span>

### Parallelitätsplanung für Runner

Runner führen Coding-Tools aus, installieren Abhängigkeiten, kompilieren Projekte und lassen automatisierte Tests laufen – sie tragen den Großteil der Rechenlast:

- **Startausstattung und Speicherverhältnis**: Starten Sie jeden gemeinsam genutzten Runner-Host mit **16 vCPU, 32 GB RAM und 200 GB+ SSD** und kalkulieren Sie **4 GB RAM pro gleichzeitiger Sitzung** ein, während 3–6 GB für Betriebssystem und Systemdienste frei bleiben.
- **Datenträger und Cache-Wiederverwendung**: Parallele Builds über Projekte hinweg teilen sich einen Bare-Git-Repository-Cache und einen hartverlinkten `.pnpm-store`, während die integrierte geplante Garbage Collection abgelaufene Artefakte entfernt. Eine 200–300-GB-SSD trägt einen dauerhaften Team-Betrieb zuverlässig. Runner unterstützen zudem eine [automatische Überlastungspause](../configure/runtimes.md#resource-overload) anhand von CPU-, Speicher- und Platten-Schwellenwerten.
- **Tuning auf Betriebssystemebene**: Konfigurieren Sie auf gemeinsam genutzten Linux-Produktivrunnern cgroup-Speichergrenzen, `OOMPolicy=continue`, ZRAM und Thread-Limits – siehe [Runtime-Tuning](../configure/runtime-tuning.md).

## Speicherbedarf für Vorschau- und Testanwendungen

Wenn Sie PR-Vorschauen oder Testumgebungen auf dem Studio-Server hosten, addieren Sie den Laufzeitspeicher der Anwendungen zu Ihrem Grundbedarf:

- **PR-Vorschau-Apps**: Kalkulieren Sie **etwa 500 MB RAM pro laufender Vorschau** ein (der tatsächliche Verbrauch hängt von Anwendungsmodulen und Datenmenge ab). Acht gleichzeitige Vorschauen belegen allein rund 4 GB RAM.
- **Gestoppte Vorschauen und Speicherplatz**: Das Stoppen einer ungenutzten Vorschau gibt den Prozessspeicher sofort frei, während Build-Artefakte und Arbeitsdateien auf der Festplatte erhalten bleiben.
- **Testumgebungen**: Hostet derselbe Server auch Projekt-Testumgebungen, kalkulieren Sie den Spitzenbedarf während Testläufen separat ein. Parallelitätsgrenzen und Leerlauf-Timeouts lassen sich unter [Gehostete Umgebungen](../admin/environments.md) anpassen – alternativ lassen sich Test-Apps in eigene Docker-Container auslagern.
