---
title: "Häufige Fragen (FAQ)"
description: "Antworten auf häufige Fragen zu KI, Kanälen, Kundenkonten, Daten und Einrichtung in NocoSupport."
---

## Antwortet der Agent Kunden selbstständig?

Standardmäßig nicht. Triage, das Erkennen desselben Problems, Untersuchungen und Zusammenfassungen bereiten das Ticket lediglich für Ihr Team vor, und ein Antwortentwurf wird erst versendet, wenn jemand auf Senden klickt. Der Agent antwortet Kunden nur dann direkt, wenn [automatische Antworten](auto-reply.md) auf **Send directly** eingestellt sind – und dafür muss zunächst die Probezeit erfolgreich bestanden sein. Selbst dann beantwortet er ausschließlich Fragen, die durch öffentliche Quellen belegt sind, sowie Höflichkeitsfloskeln und eine einzelne Rückfrage nach fehlenden Angaben; alles andere übergibt er an eine Support-Mitarbeiterin oder einen Support-Mitarbeiter.

## Welche KI-Modelle kann ich verwenden?

Jedes Modell, das eine Administratorin oder ein Administrator unter **System settings › AI › Models** einrichtet – etwa DeepSeek, OpenAI, Claude, Gemini oder Qwen; ebenso können Sie ein selbst gehostetes Modell nutzen. Welches Modell der Agent verwendet, wählen Sie auf der [Agent-Seite](agents.md#basics).

## Was funktioniert ohne KI-Modell?

Alles außer den KI-Funktionen: Tickets, Kanäle, SLA, automatische Zuweisung, Aufgaben, Freigaben, Wissensdatenbank, **Help center** und Berichte funktionieren wie gewohnt. Der Agent ist standardmäßig eingeschaltet, bleibt aber inaktiv, bis ein funktionierendes Modell ausgewählt ist – bis dahin erscheinen keinerlei KI-Inhalte an Tickets.

## Warum wurde ein neues Ticket nicht triagiert?

Prüfen Sie zunächst unter **Agent** in der Seitenleiste, ob **Turn on the agent** aktiviert und ein Modell ausgewählt ist, ob oben auf der Seite **The chosen model is not available** angezeigt wird (der zugehörige Modelldienst wurde deaktiviert oder entfernt) und ob der Schalter für **Ticket triage** eingeschaltet ist. Öffnen Sie anschließend die Läufe der Ticket-Triage, um zu sehen, ob ein Lauf fehlgeschlagen ist und warum – etwa weil der Modelldienst den Schlüssel abgelehnt hat oder das Kontingent aufgebraucht war.

## Warum wurden Nachrichten in einer Gruppe nicht zu Tickets?

Eine neue Gruppe oder eine neue Kundin bzw. ein neuer Kunde muss zuerst einer Firma zugeordnet werden. Suchen Sie in der Seitenleiste unter **Support › Channels › <platform>** die als **Not bound** markierte Gruppe und klicken Sie auf **Bind**; siehe [Gruppen und Chats verknüpfen](channels.md#bind-groups-and-chats). In Slack, Discord und Teams müssen Kunden außerdem den Bot per @-Erwähnung ansprechen, um ein Ticket zu eröffnen.

## Warum wurde die E-Mail einer Kundin oder eines Kunden nicht zu einem Ticket?

Kann das System die Absenderin oder den Absender nicht zuordnen, ist der Kontakt nicht mehr im Unternehmen tätig, ist die Firma inaktiv oder ist die Frist zum Wiederöffnen des ursprünglichen Tickets abgelaufen, verbleibt die E-Mail unter **Support › Channels › Mail** in der Seitenleiste. Dort kann eine Support-Mitarbeiterin oder ein Support-Mitarbeiter sie in ein Ticket umwandeln oder ignorieren; siehe [Wartende E-Mails](mail.md#waiting-mail).

## Können sich Kunden selbst für das Kundenportal registrieren?

Nein. Ihr Team legt Portalkonten direkt an den jeweiligen Kontakten an; das System erzeugt ein Initialpasswort, das Sie an die Kundin oder den Kunden weitergeben. Kunden, die kein Konto wünschen, können Anfragen über das [Webformular](web-form.md) einreichen. Siehe [Kundenportal](customer-portal.md).

## Wie werden die Fristen eines Tickets berechnet?

Anhand des Services, den das Ticket nutzt: Maßgeblich sind die Zielwerte für erste Antwort, nächste Antwort und Lösung entsprechend der Priorität, gezählt innerhalb der Arbeitszeiten des Services. Besitzt die Firma keinen aktiven Service, gilt der Standardservice. Siehe [Services und SLA](services-and-sla.md).

## Warum kann ich ein Ticket nicht löschen?

Nur von Mitarbeitenden angelegte Tickets ohne Freigaben lassen sich löschen, und standardmäßig dürfen dies nur Supervisoren. Von Kunden stammende Tickets dokumentieren den Gesprächsverlauf; werden sie nicht mehr benötigt, setzen Sie sie auf **Closed**.

## Warum lassen sich Links zum Help center in Antworten nicht öffnen?

Die Links verwenden die [öffentliche Adresse](deploy-from-source.md#configure-before-going-live) `app.publicOrigin`. In einem Produktivsystem muss dieser Wert auf eine für Kunden erreichbare Adresse gesetzt sein.

## Warum funktionieren gespeicherte Modellschlüssel oder Kanalverbindungen plötzlich nicht mehr?

Die Datei `config.yml` ging verloren oder wurde neu erzeugt, wodurch sich die darin enthaltenen Verschlüsselungsschlüssel `secrets.keys` geändert haben. Stellen Sie `config.yml` aus einer Datensicherung wieder her oder geben Sie Modellschlüssel, Postfachpasswörter und Plattform-Zugangsdaten erneut ein.

## Wie stelle ich vereinfachtes Chinesisch als Standardsprache ein?

Führen Sie vor dem ersten Start folgenden Befehl aus:

```bash
pnpm nocobase config set i18n.defaultLocale=zh-CN
```

Die Standardsprache des Systems bestimmt, welche Oberflächensprache neue Mitglieder zuerst sehen und in welcher Sprache die Demodaten angelegt werden. Jede Person kann ihre eigene Oberflächensprache zusätzlich im Kontomenü oben rechts umstellen. Die Sprache, in der der Agent für Ihr Team schreibt, richtet sich nach **Agent working language** auf der **Agent**-Seite.

## Die Seite öffnet sich nach dem Start nicht. Was soll ich tun?

Öffnen Sie die Adresse aus der Zeile der Ausgabe von `pnpm dev`, die mit `Local:` beginnt – einschließlich des Pfads, etwa `/main/`. Ist Port 13000 bereits belegt, wird ein anderer Port verwendet. In einem Verzeichnis kann jeweils nur eine Instanz von `pnpm dev` laufen; beenden Sie also zuerst die andere.

## Wie lösche ich alle Daten und fange neu an?

Beenden Sie NocoSupport und löschen Sie das Verzeichnis `storage/`, in dem die SQLite-Datenbank `storage/database.sqlite` sowie hochgeladene Dateien liegen; behalten Sie `config.yml`. Beim nächsten Start wird eine leere Datenbank erstellt und erneut mit den Initialdaten befüllt. Dadurch werden alle lokalen Daten gelöscht. Wenn Sie PostgreSQL oder MySQL verwenden, leeren Sie zusätzlich diese Datenbank.

## Wie vermittle ich dem Agenten Informationen zu unseren Produkten und Richtlinien?

Hinterlegen Sie Angaben zu Ihrer Firma, Ihren Produkten und Editionen sowie Ihren Servicerichtlinien im [Hintergrund](agents.md#basics) auf der **Agent**-Seite, dokumentieren Sie öffentlich teilbare Antworten im **Help center** und binden Sie Ihre Produktdokumentation als [**External documents**](knowledge.md#external-documents) ein. Die Arbeitsweise des Agenten ist in [Skills](agents.md#skills) beschrieben, die Sie unter **System settings › AI › Skills** anpassen können.

## Kann ich NocoSupport selbst anpassen?

Ja. NocoSupport ist eine Open-Source-NocoBase-Anwendung – Sie können Felder, Seiten, Kanäle und Regeln in [Studio](../../studio/index.md) oder mithilfe eines Coding-Agenten erweitern. Siehe [Entwicklungsübersicht](development.md) und [Anpassung](customization.md).
