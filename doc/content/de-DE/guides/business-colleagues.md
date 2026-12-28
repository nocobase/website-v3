---
title: Fachkollegen einbinden
metaDescription: Laden Sie den Asset-Manager in Studio ein, damit er in My sessions Anforderungen in Fachsprache formuliert und unter My issues Rückfragen beantwortet, Entscheidungen trifft und Ergebnisse abnimmt – ganz ohne eigenen Agenten zu installieren.
deprecated: true
---

Die Anforderung zur Geräteinventur kam vom Asset-Manager – trotzdem waren Sie die Person, die sie weitergereicht, Rückfragen beantwortet und das Ergebnis abgenommen hat. Auf dieser Seite laden Sie Xu Ning, den Asset-Manager (einen Fachkollegen), direkt in das Projekt `itam-lite` ein: So kann Xu Ning Anforderungen direkt in der Studio-Weboberfläche einreichen, fachliche Rückfragen der Agenten beantworten und Ergebnisse selbst abnehmen – ohne Code zu schreiben oder einen Agenten zu installieren.

## 1. Xu Ning einladen

Öffnen Sie **Settings › Members**, klicken Sie auf **Invite members**, geben Sie die E-Mail-Adresse von Xu Ning ein, wählen Sie unter **Projects** das Projekt `itam-lite` aus und klicken Sie auf **Send invitations**. Siehe [Mitglieder einladen](../studio/admin/members-and-roles.md).

![Mitglieder einladen](https://static-docs.nocobase.com/20261030155133745.png)

Xu Ning öffnet den Einladungslink, gibt Name und Passwort ein und klickt auf **Create account and join**. Siehe [Anmeldung und persönliche Einstellungen](../studio/admin/members-and-roles.md).

**Fertig, wenn**: Xu Ning in der Liste unter **Settings › Members** erscheint.

## 2. Xu Ning reicht eine Anforderung ein

Xu Ning möchte eine Geräteausmusterung einführen. In Studio öffnet Xu Ning **My sessions**, klickt auf **New session**, wählt den Modus **Runner Agent** und wählt `itam-lite` als Projekt:

```prompt
Wenn ein Gerät defekt oder zu alt ist, wird es ausgemustert. Bisher löschen wir es einfach ohne Nachweis aus dem Verzeichnis. Das wünsche ich mir:
- Wenn der IT-Support ein Gerät entdeckt, das ausgemustert werden sollte, reicht er einen Ausmusterungsantrag mit Begründung und Fotos ein.
- Der Asset-Manager genehmigt den Antrag. Nach der Freigabe wechselt der Gerätestatus auf „Ausgemustert“, und das Gerät erscheint nicht mehr bei den beantragbaren Geräten.
- Bei einem ausgemusterten Gerät ist nachvollziehbar, wer die Ausmusterung beantragt hat, wer sie genehmigt hat und aus welchem Grund.
Frage mich zuerst zu allem, was noch nicht eindeutig ist.
```

Der Agent stellt Rückfragen, und Xu Ning antwortet gemäß Unternehmensrichtlinie: Laptops dürfen nach 4 Jahren ausgemustert werden, Monitore nach 5 Jahren; davor muss der Schaden beschrieben werden; ein Gerät, das sich noch bei einem Mitarbeiter befindet, muss zuerst zurückgegeben werden; die Freigabe erfolgt durch den Asset-Manager. Xu Ning schreibt „Lege das Issue an“ und klickt anschließend auf **Start**. Xu Ning ist nun der Issue-Verantwortliche, sodass spätere Rückfragen und die Abnahme direkt bei Xu Ning landen. Siehe [My sessions](../studio/join/runner-agent.md).

<!-- TODO screenshot (English interface, browser width 1440): Xu Ning discussing device retirement in the Runner Agent mode of My sessions, with the created issue and Start listed on the right of the session -->

**Fertig, wenn**: das Projekt `itam-lite` ein Issue zur Geräteausmusterung enthält, Xu Ning als Verantwortlicher eingetragen ist und das Issue den Status `In progress` hat.

## 3. Xu Ning beantwortet Rückfragen

Während der Entwicklung fragt der Agent nach: Sollen ausgemusterte Geräte weiterhin im Verzeichnis angezeigt werden? Unter **My issues** sieht Xu Ning das Issue mit der Markierung **Needs your reply** und klickt auf **Reply**:

```text
Ausgemusterte Geräte standardmäßig nicht im Verzeichnis anzeigen, aber über einen Statusfilter einblendbar machen. Für Audits wird die Historie benötigt.
```

<!-- TODO screenshot (English interface, browser width 1440): Xu Ning's My issues, with the device retirement issue marked Needs your reply in the Waiting for you group -->

## 4. Xu Ning nimmt das Ergebnis ab

Sobald das Issue auf `In review` wechselt, prüft Xu Ning Lieferbericht und Screenshots und testet die Funktion in der Vorschau: einen Ausmusterungsantrag für ein Gerät einreichen, das noch einem Mitarbeiter zugewiesen ist, und prüfen, dass dies blockiert wird; nachdem das Gerät zurückgegeben wurde, den Antrag erneut stellen und nach der Freigabe kontrollieren, dass das Gerät nicht mehr in der Liste der beantragbaren Geräte erscheint. Wenn alles wie erwartet funktioniert, klickt Xu Ning auf **Merge**. Siehe [Eine Aufgabe abnehmen](../studio/use/accept.md).

**Fertig, wenn**: das Issue zur Geräteausmusterung den Status `Done` hat und Xu Ning jede fachliche Rückfrage direkt selbst beantwortet hat.
