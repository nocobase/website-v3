---
title: Plugins
metaDescription: "Erfahren Sie, wie NocoBase integrierte und kommerzielle Funktionen als quellcodeverwaltete Plugins bereitstellt, wie Sie diese aktivieren, aktualisieren und deaktivieren und ihren Status unter System settings › Plugins prüfen."
---

Die integrierten Funktionen und kommerziellen Erweiterungen von NocoBase (wie Freigaben, Wissensdatenbank, Vorlagendruck, Audit-Logs und Mandantenfähigkeit) werden als **Plugins** ausgeliefert. Anders als bei dynamischen Hot-Swap-Systemen sind **NocoBase-Plugins Teil Ihres Anwendungsquellcodes und Ihrer Abhängigkeiten**: Das Aktivieren eines Plugins ergänzt `package.json` und registriert dessen Client-, Server- oder CLI-Einstiegspunkte statisch, sodass alles vollständig unter Git, Typprüfung, Tests und Builds bleibt.

## Plugins aktivieren, aktualisieren und deaktivieren

Im Alltag müssen Sie sich weder Paketnamen noch CLI-Befehle merken – beschreiben Sie die gewünschte Geschäftsfunktion einfach Ihrem Coding-Agenten, der das passende Plugin prüft und aktiviert. Wenn Sie Befehle manuell in Ihrem **Anwendungsquellverzeichnis** ausführen:

- **Aktivieren**: Führen Sie `pnpm nocobase plugin register <name>` aus (fehlende Abhängigkeiten werden in der richtigen Reihenfolge eingebunden). Starten Sie lokal `pnpm dev` neu oder bauen und deployen Sie für die Produktion neu.
- **Aktualisieren**: Führen Sie `pnpm nocobase plugin update <name>` aus; mitgelieferte Skills werden automatisch synchronisiert.
- **Deaktivieren oder entfernen**: Führen Sie `pnpm nocobase plugin unregister <name>` aus, um die Laufzeitregistrierung zu entfernen, oder `pnpm nocobase plugin remove <name>`, um zusätzlich die Abhängigkeit und die Skills zu entfernen.

Beim Ändern von Plugins greifen drei Schutzmechanismen:

- **Abhängigkeits-Leitplanken**: Importiert ein anderes aktives Plugin oder Ihr eigener Geschäftscode das Plugin noch, wird das Deaktivieren blockiert und zeigt die genauen Plugins oder Dateipfade an, die zuvor bereinigt werden müssen.
- **Historische Daten bleiben erhalten**: Das Deaktivieren oder Entfernen eines Plugins löscht niemals automatisch bestehende Datenbanktabellen oder Datensätze.
- **Produktion ist schreibgeschützt**: Ausgelieferte Artefakte enthalten keine Quelldateien. Ändern Sie Plugins immer im Quell-Repository, committen Sie die Änderungen und deployen Sie neu.

## Erweiterungen und partielles Eject

Wenn ein integriertes Plugin geschäftsspezifisches Verhalten benötigt, gehen Sie vom leichtgewichtigsten zum tiefgreifendsten Ansatz vor:

- **Erweiterungspunkte zuerst**: Die meisten Anpassungen (Textüberschreibungen, zusätzliche Felder, Lifecycle-Hooks, eigene Anbieter) funktionieren über Plugin-Optionen und Service-APIs, ohne künftige Upgrades zu beeinträchtigen.
- **Partielles Quellcode-Eject (`plugin eject`)**: Um eine einzelne Plugin-Seite oder Route anzupassen (z. B. firmenspezifische Spalten in der Benutzeransicht), lagern Sie per Eject ausschließlich diese Einheit in Ihr Projekt aus, während der Rest des Plugins weiterhin regulär aktualisiert wird. Nach Upgrades listet `pnpm nocobase plugin eject --status` alle ausgelagerten Einheiten auf, deren Upstream-Quelle sich geändert hat.
- **Projektübergreifende interne Plugins**: Paketieren Sie gemeinsam genutzte Fachmodule (wie eine zentrale Vertrags-Engine oder einen ERP-Konnektor) als interne Plugins, damit jedes Projekt Versionen unabhängig pinnen und aktualisieren kann.

## Status in den Systemeinstellungen prüfen

Öffnen Sie **System settings › Plugins** (`/main/settings/plugins`), um alle aktivierten, vorinstallierten oder fehlerhaft konfigurierten Plugins zu prüfen und fertige Befehle zum Registrieren, Reparieren, Aktualisieren oder Deaktivieren zu kopieren (kommerzielle Plugins tragen das Badge **Professional** oder **Enterprise**, und Einträge mit Handlungsbedarf stehen ganz oben):

![System settings › Plugins mit den Status Enabled, Not enabled (preinstalled) und Needs attention](https://static-docs.nocobase.com/v3/manual/foundation/plugins-overview-v2.webp)

| Status | Bedeutung |
| --- | --- |
| **Enabled** | In `dependencies` deklariert und alle erforderlichen Einstiegspunkte sind registriert |
| **Not enabled (preinstalled)** | Über die Vorlage in `devDependencies` für eine schnelle lokale Aktivierung enthalten; von Produktions-Builds ausgeschlossen |
| **Needs attention** | Ein Einstiegspunkt (Client, Server oder CLI) oder eine erforderliche Abhängigkeit fehlt; öffnen Sie **Commands**, um **Repair** auszuführen, oder bitten Sie Ihren Coding-Agenten um Korrektur |

## Weiterführende Dokumentation

- Wie Coding-Agenten integrierte Funktionen wiederverwenden und lokal anpassen: [Integrierte Funktionen wiederverwenden und anpassen](../agent/built-in-capabilities.md)
- NocoBase-Versionen aktualisieren oder auf Professional und Enterprise wechseln: [Versions-Upgrades](../operations/upgrade.md)
- Entwicklerreferenz zur Erstellung wiederverwendbarer Plugins und Eject-Einheiten: [Entwickeln › Wann Sie ein Plugin schreiben sollten](../../develop/plugins/start/when-to-write.md), [Quellcode-Anpassung](../../develop/plugins/delivery/source-customization.md)
