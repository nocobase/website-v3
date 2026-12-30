---
title: Veröffentlichungsziele
description: Verbinden Sie das Quellcode-Repository Ihrer Website und das Blog-CMS, legen Sie fest, wo Änderungen und Artikel der Agenten veröffentlicht werden, und bestimmen Sie ein Ziel je Ablaufplan.
---

Veröffentlichungsziele legen fest, wohin freigegebene Arbeit geht: Website-Änderungen werden als PRs an ein Code-Repository übermittelt, Artikel in ein CMS oder in Dateien eines Repositorys geschrieben. Agenten können nur in die von Ihnen verbundenen Ziele schreiben und nur nach der Freigabe.

## Code-Repositorys

Öffnen Sie **Website-Quellcode (Git-Repository)** unter **Einstellungen › Datenquellen** und geben Sie das GitHub-Repository mit dem Quellcode Ihrer Website sowie die zugehörige Adresse ein. Agenten öffnen PRs nur in diesen Repositorys und nie in einem Upstream-Repository.

Ein Projekt kann mehrere Repositorys verbinden, etwa eines für die Website und eines für die Dokumentation. Jede Adresse gehört zu genau einem Repository. Sollen Agenten nur einen Teil der Inhalte ändern, schränken Sie die Verzeichnisse ein.

Die [Laufzeitumgebung](agents.md#runtimes), die die Aufgabe ausführt, muss mit einem GitHub-Konto angemeldet sein, das in das Repository schreiben darf.

<span id="blog-cms"></span>
## Blog-CMS

Öffnen Sie **Blog-CMS**, klicken Sie auf **Neues Veröffentlichungsziel** und wählen Sie einen Typ:

| Typ | Geeignet für | Neue Artikel |
| --- | --- | --- |
| **Artikel-API** | Jedes CMS, das eine Artikel-API [nach dieser Beschreibung](https://github.com/nocobase/NocoReach/blob/main/docs/ARTICLE-API.md) bereitstellt | Werden als Entwurf gespeichert |
| **Git-Dateien** | Artikel, die als Markdown-Dateien in einem Repository liegen | Werden in das Repository committet |

Geben Sie Name, Adresse und Schlüssel ein. Die Zuordnung der Felder legen Sie unter **Erweiterte Einstellungen** (JSON) fest. Klicken Sie nach dem Speichern auf **Erneut prüfen**, um Lese- und Schreibzugriff zu bestätigen.

Erstellen Sie für NocoReach einen eigenen Schlüssel, der nur Artikel lesen und schreiben darf, und verwenden Sie nicht den eines Administrators.

Vor der Veröffentlichung prüft NocoReach, ob jemand anderes den Artikel im Ziel geändert hat, und beim Schreiben prüft das Ziel die Version noch einmal; so werden Änderungen anderer nicht überschrieben.

## Ein Ziel je Ablaufplan festlegen

Haben Sie mehrere Ziele, legen Sie das übliche als Standard fest und wählen Sie unter **Veröffentlichungsziel je Ablaufplan** bei Bedarf andere: zum Beispiel Blogbeiträge in das CMS der Website und Versionshinweise in das Dokumentations-Repository. Vor dem Start einer Aufgabe können Sie das Ziel weiterhin ändern.

![Veröffentlichungsziel je Ablaufplan, wo jeder Ablaufplan ein eigenes Ziel haben kann](https://static-docs.nocobase.com/v3/apps/reach/en/publishing-target.webp)

Eine Aufgabe kann bis zu 5 Ziele haben. Derselbe Artikel wird in jedes geschrieben, und jedes Ergebnis wird einzeln festgehalten.
