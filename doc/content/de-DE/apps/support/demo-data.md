---
title: "Demodaten"
description: "Testen Sie NocoSupport mit den beim ersten Start geladenen Daten des Support-Teams eines fiktiven Softwareanbieters und nutzen Sie die Demo-Konten, um das System aus Sicht von Support-Mitarbeitenden, Supervisoren und Kunden kennenzulernen."
---

Die Demodaten füllen NocoSupport mit dem Support-Team eines fiktiven Softwareanbieters, sodass Sie jede Seite und jede Agenten-Fähigkeit ausprobieren können, noch bevor Sie eigene Kanäle und Kunden anbinden.

## Demodaten laden

Die Demodaten werden über den Beispieldaten-Mechanismus von NocoBase genau einmal pro System eingespielt:

- **Beim ersten Start laden**: Starten Sie mit `APP_SAMPLE_DATA=true` oder setzen Sie `app.sampleData: true` in der `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Bei späteren Starts werden die Daten nicht erneut hinzugefügt.
- **Später in der Entwicklung laden**: Bei einem bereits gestarteten System führen Sie `pnpm nocobase db sample` aus.

Die Sprache der Demodaten richtet sich nach der Standardsprache des Systems: Ist Chinesisch als Standardsprache eingestellt, werden Daten in vereinfachtem Chinesisch geladen, andernfalls englische Daten. Standardmäßig verwendet das System Englisch; um Daten in vereinfachtem Chinesisch zu laden, setzen Sie zuerst `i18n.defaultLocale: zh-CN` in der `config.yml` oder stellen Sie `APP_DEFAULT_LOCALE=zh-CN` vor den Startbefehl. Beim Einspielen der Daten wird auch die Arbeitssprache des Agenten auf die Sprache der Demodaten eingestellt.

## Was der Datensatz enthält

Im Mittelpunkt steht **Perchwood** (栖木 in den vereinfacht-chinesischen Daten), ein fiktiver Softwareanbieter, dessen Support-Team Geschäftskunden von **Perchwood ERP** betreut:

- **15 Kundenfirmen** und 42 Kontakte aus verschiedenen Branchen, darunter Partner und Distributoren. Die gebuchten Services decken alle Zustände ab: aktiv, läuft bald ab, abgelaufen, noch nicht gestartet sowie ohne aktiven Service. Die meisten Firmen verfügen über ein eigens für die Demo gestaltetes Logo.
- **99 Tickets**, größtenteils aus dem Kundenportal und im Übrigen aus E-Mail, Lark / Feishu, Slack, Discord, Teams, WeChat Customer Service, WhatsApp, API und Webformular, in sämtlichen Status. Zehn weitere Tickets sind auf Japanisch, Koreanisch, Spanisch, Deutsch, Russisch und Englisch verfasst.
- Ein gezielter **Anstieg**: Bei einer Firma ist das Ticketaufkommen der letzten sieben Tage sechsmal so hoch wie üblich. Außerdem wurde **dieselbe Störung** von drei verschiedenen Firmen gemeldet, damit Sie das Erkennen desselben Problems und **Top issues** ausprobieren können.
- **Aufgaben**, die mit Einträgen auf GitHub, Linear, Jira und NocoBase Studio verknüpft sind, sowie **Freigaben** in allen Status.
- Hilfeartikel in der **Wissensdatenbank**, von denen einige die Fragen einzelner Tickets exakt beantworten; dazu Wissenslücken (**Knowledge gaps**) und eine Woche **Weekly insights**.
- Ergebnisse jeder Agenten-Fähigkeit: Triage, Gruppen ähnlicher Tickets, Untersuchungsnotizen, Zusammenfassungen usw. stammen aus Aufzeichnungen echter Modellläufe – beim Laden wird kein Modell aufgerufen. **Automatic replies** steht auf **On trial**.
- Evaluierungsdatensätze sowie eine **Ticket push**-Regel, die nach Slack sendet.

### Demo-Verbindungen

Die Demodaten legen jeweils eine **Demo-Verbindung** für E-Mail, Lark / Feishu, Slack, Discord, Teams, WhatsApp und WeChat Customer Service sowie für GitHub, Linear, Jira und NocoBase Studio an (nur sofern im System noch keine Verbindung des jeweiligen Typs besteht). Sie antworten ausschließlich lokal und kommunizieren niemals mit den echten Plattformen. Das Support-Postfach lautet `support@perchwood.demo.example`; auf seiner Einstellungsseite steht der Hinweis, dass es sich um ein Demo-Postfach handelt, das keine E-Mails sendet oder empfängt.

## Demo-Konten

Das Administratorkonto hat den Benutzernamen `nocobase` und das Passwort `admin123`. Bei einer Installation mit Docker lautet der Benutzername `admin` mit dem Passwort, das der Installer am Ende anzeigt. In den Demodaten hat dieses Konto zugleich die Rolle Supervisor und besitzt bereits einige zugewiesene Tickets und Aufgaben.

Darüber hinaus legen die Demodaten Konten für das Support-Team an:

| Sprache | Supervisor | Support-Mitarbeitende |
| --- | --- | --- |
| Chinesisch | `shenjiayi` (沈嘉怡) | `limingxuan` (李明轩), `wangsiqi` (王思琪) |
| Englisch | `sarahmitchell` | `danielbrooks`, `oliviagrant` |

Auch Kundenkontakte verfügen über [Kundenportal](customer-portal.md)-Konten mit E-Mail-Adressen wie `<name>@<company>.demo.example`, die Sie in den Details des jeweiligen Kontakts einsehen können. Das Passwort jedes Demo-Kontos besteht aus dem Teil der E-Mail-Adresse vor dem `@` gefolgt von `123`, zum Beispiel `sarahmitchell123` oder `shenjiayi123`.

Melden Sie sich mit dem Konto einer Support-Mitarbeiterin oder eines Support-Mitarbeiters an, um zu sehen, was diese Rolle darf und was nicht, und öffnen Sie `/portal` mit einem Kundenkonto, um das Portal aus Kundensicht zu erleben.

## Produktiv einsetzen

Die Demodaten lassen sich nicht wieder entfernen. Für den Produktivbetrieb starten Sie NocoSupport mit einer neuen Datenbank ohne `APP_SAMPLE_DATA`; siehe [Erste Schritte](get-started.md#install).

Die [Online-Demo](https://solutions.nocobase.com/support/) nutzt denselben Demodatensatz, erzeugt durch das Demo-Mode-Plugin von NocoBase. Beim Öffnen werden Sie automatisch mit einem Demo-Konto angemeldet, Sie können das Konto in der oberen Leiste wechseln, und die Daten sind schreibgeschützt und werden täglich automatisch zurückgesetzt. In der Online-Demo verwendet der Agent ein simuliertes Modell, ruft also kein echtes Modell auf und versendet keine E-Mails.
