---
title: "Demodaten"
description: "Testen Sie NocoITAM beim ersten Start mit den Daten eines fiktiven Unternehmens und melden Sie sich mit den Demo-Konten an, um die einzelnen Rollen kennenzulernen."
---

Die Demodaten füllen NocoITAM mit den IT-Assets eines fiktiven Unternehmens, damit Sie jede Seite ausprobieren können, bevor Sie Ihre eigenen Daten pflegen.

## Demodaten laden

Die Demodaten werden über den Beispieldaten-Mechanismus von NocoBase einmalig pro System eingespielt:

- **Beim ersten Start**: Starten Sie mit `APP_SAMPLE_DATA=true` oder setzen Sie `app.sampleData: true` in `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Bei späteren Starts werden die Daten nicht erneut hinzugefügt.
- **Nachträglich in der Entwicklung**: Führen Sie auf einem bereits gestarteten System `pnpm nocobase db sample` aus.

Die Sprache der Demodaten richtet sich nach der Standardsprache des Systems: Ein System mit chinesischer Standardsprache (vereinfacht oder traditionell) erhält vereinfachte chinesische Daten, jedes andere System englische Daten. Standardmäßig ist Englisch eingestellt. Um vereinfachte chinesische Daten zu laden, tragen Sie vorab `i18n.defaultLocale: zh-CN` in `config.yml` ein oder stellen Sie `APP_DEFAULT_LOCALE=zh-CN` vor den Startbefehl.

Der Datensatz umfasst:

- ein Unternehmen mit rund vierzig Mitarbeitenden und Standorten in Shanghai und Tokio;
- Geräte, Zubehör, Verbrauchsmaterial, Komponenten und Softwarelizenzen (unbefristete Lizenzen und Abonnements) mit mehrjähriger Nutzungshistorie, Reparaturen und Inventuren;
- Bestellungen in sämtlichen Status, Reparaturen mit unterschiedlichen Ausgängen (teils mit Lieferantenangebot und Einschätzung von Asset Steward zu Reparatur oder Ersatz), Inventuraufgaben sowie Aussonderungen, die verschrottet, gespendet, verkauft oder abgelehnt wurden;
- eine ausscheidende Person und zwei neue Mitarbeitende vor ihrem Eintritt;
- Demo-Plattformen für Intune und Jamf, damit Sie die MDM-Prüfung ohne echte MDM-Anbindung testen können;
- Vorschläge vom **Approval assistant** und von der Nachverfolgung von MDM-Abweichungen, von Asset Steward ausgewählte Geräte für die neuen Mitarbeitenden sowie einige Beispielunterhaltungen mit Asset Steward.

Die Daten enthalten bewusst einige typische Probleme – etwa überfällige Ausleihen, eine überbelegte Softwarelizenz, Inventurabweichungen und einen Rechner, der nach dem Austritt seines Nutzers noch nicht zurückgegeben wurde. Alle Datumsangaben sind relativ zum Tag des Ladens berechnet. Die KI-Vorschläge in den Demodaten sind vorab hinterlegt; beim Einspielen wird kein Sprachmodell aufgerufen. Preise werden in die eingestellte **Currency** umgerechnet; die Beispielunterhaltungen werden nur dann angelegt, wenn diese Währung zur Sprache der Demodaten passt (Yuan bei Chinesisch, US-Dollar bei Englisch).

Steht die Geschäftszeitzone beim Laden der Demodaten noch auf ihrem Anfangswert, wird sie automatisch auf die Zeitzone der Demodaten gesetzt: Shanghai für Chinesisch, US Eastern Time für Englisch.

## Demo-Konten

Der Benutzername des Administratorkontos lautet `nocobase`, das Passwort `admin123`. Bei einer Docker-Installation heißt der Administrator `admin` mit dem Passwort, das der Installer am Ende anzeigt. In den Demodaten hat dieses Konto zusätzlich die Rolle **IT Asset Manager** und ist für einige Bestellungen, Reparaturen, Aussonderungen und Inventuren verantwortlich, sodass auch seine **Workbench** direkt Aufgaben enthält.

Darüber hinaus legen die Demodaten folgende IT-Konten an. Das Passwort besteht jeweils aus dem Benutzernamen gefolgt von `123`.

| Sprache | IT Asset Manager | IT Support | Ausgeschieden (Anmeldung deaktiviert) |
| --- | --- | --- | --- |
| Chinesisch | `sunqiang` (孙强), `wujing` (吴静) | `zhouyu` (周宇) | `chenjie` (陈杰) |
| Englisch | `daniel` (Daniel Brooks), `emily` (Emily Carter) | `ryanm` (Ryan Mitchell) | `markt` (Mark Taylor) |

Melden Sie sich mit dem **IT Support**-Konto an, um zu sehen, was diese Rolle tun darf und was nicht. Die übrigen Mitarbeitenden sind lediglich Personen im Inventar ohne eigene Benutzerkonten.

## Produktiver Einsatz

Die Demodaten lassen sich nicht wieder entfernen. Für den produktiven Betrieb starten Sie NocoITAM mit einer neuen Datenbank ohne `APP_SAMPLE_DATA`; siehe [Erste Schritte](get-started.md#install).

Die [Online-Demo](https://solutions.nocobase.com/itam/) nutzt denselben Demodatensatz, erzeugt durch das Demo-Mode-Plugin von NocoBase. Sie werden dort automatisch mit einem Demo-Konto angemeldet, und die Daten werden täglich zurückgesetzt. In der Online-Demo lassen sich keine neuen Unterhaltungen mit Asset Steward starten, die Beispielunterhaltungen können Sie jedoch vollständig lesen.
