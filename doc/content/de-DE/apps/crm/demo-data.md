---
title: "Demodaten"
description: "Testen Sie NocoCRM mit den beim ersten Start erzeugten Daten eines fiktiven Vertriebsteams und melden Sie sich als Demo-Vertriebsmitglied an."
---

Die Demodaten füllen NocoCRM mit der laufenden Arbeit eines fiktiven Vertriebsteams, damit Sie jede Seite ausprobieren können, bevor Sie eigene Daten eingeben: Leads, Deals, Firmen, Kontakte, Aufgaben, Freigaben, E-Mail- und WhatsApp-Unterhaltungen sowie Vorschläge der Agenten.

## Demodaten laden

Die Demodaten werden über den Beispieldaten-Mechanismus von NocoBase geladen – jeweils einmal pro System:

- **Beim ersten Start**: Starten Sie mit `APP_SAMPLE_DATA=true` oder setzen Sie `app.sampleData: true` in `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Bei späteren Starts werden die Daten nicht erneut hinzugefügt.
- **Nachträglich in der Entwicklung**: Führen Sie auf einem bereits gestarteten System `pnpm nocobase db sample` aus.

Die Sprache der Demodaten richtet sich nach der Standardsprache des Systems: Ist Chinesisch (vereinfacht oder traditionell) als Standardsprache eingestellt, werden vereinfachte chinesische Daten geladen; bei allen anderen Sprachen sind die Daten auf Englisch. Standardmäßig nutzt das System Englisch. Um die vereinfachten chinesischen Daten zu laden, setzen Sie vorab `i18n.defaultLocale: zh-CN` in `config.yml` oder stellen `APP_DEFAULT_LOCALE=zh-CN` vor den Startbefehl.

Der Datensatz umfasst:

- rund 30 Firmen, über 60 Deals und mehr als 40 Leads (einige davon im Lead-Pool) samt zugehörigen Kontakten, Aufgaben, Freigaben, Zeitleisten und Kommentaren;
- rund 100 E-Mail-Unterhaltungen in Demo-Postfächern, die niemals E-Mails nach außen versenden;
- zwei Demo-WhatsApp-Nummern und fast 60 Unterhaltungen;
- einen Monat an Agenten-Durchläufen sowie offene Vorschläge unter **To decide**;
- mehrere benutzerdefinierte Felder für Firmen und Kontakte – bereits befüllt, aber deaktiviert, sodass sie sichtbar werden, sobald Sie sie einschalten;
- vier abgeschlossene Unterhaltungen mit dem **Sales Expert**.

Beim Laden der Demodaten werden zudem Währung, Zeitzone, KI-Arbeitssprache und Geschäftsleitfaden angepasst – allerdings nur dort, wo noch die Standardwerte gelten. Außerdem wird **Stalled leads return to the lead pool** aktiviert.

## Demo-Konten

Der Benutzername des Administratorkontos lautet `nocobase` und das Passwort `admin123`. Bei einer Installation mit Docker heißt das Administratorkonto `admin`, mit dem Passwort, das der Installer am Ende ausgibt. In den Demodaten hat dieses Konto gleichzeitig die Rolle **Sales manager**.

Zusätzlich legen die Demodaten vier Vertriebsmitglieder an. Das Passwort jedes Kontos besteht aus dem Benutzernamen gefolgt von `123`.

| Sprache | Vertriebsleitung (**Sales manager**) | Vertrieb (**Salesperson**) |
| --- | --- | --- |
| Englisch | `daniel`, `emily` | `sophie`, `oliver` |
| Chinesisch | `liming`, `zhaomin` | `wangxiaofang`, `chenxiaohao` |

Jedes Konto besitzt ein Demo-Postfach (`<username>@demo.example`). Melden Sie sich als Vertriebsmitglied an, um zu testen, was diese Rolle sehen und tun darf.

## Produktiver Einsatz

Die Demodaten lassen sich nicht wieder entfernen. Für den produktiven Einsatz starten Sie NocoCRM mit einer neuen, leeren Datenbank ohne `APP_SAMPLE_DATA`; siehe [Erste Schritte](get-started.md#install).

Die [Online-Demo](https://solutions.nocobase.com/crm/) verwendet denselben Demodatensatz, erzeugt über das Demo-Mode-Plugin von NocoBase, und wird täglich automatisch zurückgesetzt.
