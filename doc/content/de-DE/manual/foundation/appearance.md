---
title: Erscheinungsbild
metaDescription: Versehen Sie Ihre NocoBase-Anwendung online im White-Label-Stil mit eigenem Markennamen, Logos, Standardsprache, Themes und Seitenleisten-Layout – oder lassen Sie Ihren Coding-Agenten individuelle Markenfarben, Layouts und Themes anpassen.
---

Mit **Appearance** (Erscheinungsbild) passen Sie Ihre Anwendung im White-Label-Stil an Ihre eigene Marke an (Anwendungsname, Logos, Favicon, Wasserzeichen und Anmelde-Branding), legen die anwendungsweite Standardsprache sowie helle/dunkle Themes fest und konfigurieren Stil und Platzierung der Seitenleiste. Laufende Branding-Anpassungen werden direkt aus den Systemeinstellungen ohne Neustart übernommen; tiefergehende Markenfarben, Layouts oder eigene Theme-Presets setzt Ihr Coding-Agent direkt im Code um.

- **Zugang für Administratoren**: **System settings › Appearance** (`/main/settings/appearance`)

## Marken-Assets und anwendungsweite Standards

![System settings › Appearance: 1 Anwendungsname und Standardsprache, 2 Logos, Favicon und Wasserzeichen, 3 Live-Vorschau](https://static-docs.nocobase.com/v3/manual/foundation/appearance-settings-v2.webp)

1. **Anwendungsname und Standardsprache**: Der Anwendungsname erscheint in Browser-Tabs, auf dem Anmeldebildschirm und im Kopf der Seitenleiste; die Standardsprache legt die Ausgangssprache für neue Besucher sowie für Mitglieder ohne eigene Sprachauswahl fest.
2. **Logos, Favicon und Wasserzeichen**: Laden Sie bei Bedarf helle/dunkle Varianten für die geöffnete und eingeklappte Seitenleiste hoch (fehlende Varianten greifen automatisch auf Fallbacks zurück); **sobald ein eigenes Logo hinterlegt ist, wird das NocoBase-Infopanel auf der Anmeldeseite automatisch ausgeblendet**. Tauschen Sie zudem Favicon und Wasserzeichen aus (bis zu 2 MB auf dem Standarddatenträger des [Dateispeichers](file-storage.md) oder über `public/`-Pfade bzw. HTTPS-URLs).
3. **Live-Vorschau**: Zeigt Hell-/Dunkelmodus sowie geöffnete und eingeklappte Seitenleiste noch vor dem Speichern live an – ohne Codeänderungen oder Neustarts. Darunter legen Sie das Standard-Farbschema (Light / Dark / System) und das Theme-Preset fest (die integrierten Presets **Compact** / **Spacious** sowie alle eigenen Themes Ihres Coding-Agenten).

> [!NOTE] Persönliche Einstellungen haben Vorrang
> Änderungen an den anwendungsweiten Standards überschreiben niemals die unter **Personal settings › Preferences** gespeicherte Sprach-, Farbschema- oder Theme-Auswahl einzelner Mitglieder.

## Seitenleisten-Stil, Einstiegspunkte und Fußzeile

- **Seitenleisten-Stil**: Wählen Sie auf dem Desktop zwischen **Inset**, **Floating** oder **Flush** (mobil wird stets ein Drawer verwendet).
- **Platzierung der Einstiegspunkte**: Platzieren Sie die Systemeinstellungen unten links in der Seitenleiste, in der oberen rechten Leiste oder blenden Sie sie aus (notieren Sie sich vorab `/main/settings`); öffnen Sie die persönlichen Einstellungen wahlweise als Vollbildseite oder als Overlay-Dialog.
- **Fußzeile der Seitenleiste**: In der Community-Edition wird die Standard-Fußzeile von NocoBase angezeigt; in **Professional und Enterprise** können Sie eigenen Titel, Untertitel und Linktext festlegen.

Jede Online-Überschreibung lässt sich per Klick auf **Reset to default** auf `config.yml` oder die Werkseinstellungen zurücksetzen; bei gleichzeitigen Bearbeitungen warnt das System vor dem Überschreiben. Schreibgeschützte Felder weisen auf reine Leserechte, einen deaktivierten Datenbank-Konfigurationsspeicher, Sperren durch Umgebungsvariablen / `config.locked` oder Kurzschreibweisen in `config.yml` (wie ein einzeiliges `logo: /logo.svg`) hin.

## Farben, Layouts oder Themes mit dem Coding-Agenten anpassen

Wenn Sie **die primäre Markenfarbe ändern, Typografie oder Eckenradien anpassen, das Standard-Layout umgestalten oder ein eigenes Theme-Preset hinzufügen** möchten, beschreiben Sie es direkt Ihrem Coding-Agenten:

```prompt
Ändere die primäre Markenfarbe im Hell- und Dunkelmodus auf ein tiefes Tannengrün und achte auf klaren Kontrast bei Schaltflächen und aktiven Navigationselementen.
```

```prompt
Füge ein eigenes Theme-Preset namens „Warm Slate“ mit größeren Eckenradien sowie Hell- und Dunkelpaletten hinzu, damit es unter Appearance und Personal preferences ausgewählt werden kann.
```

## Weiterführende Dokumentation

- Menüs strukturieren und Layout anpassen: [Seiten und Menüs](pages-and-menus.md)
- Standarddatenträger für hochgeladene Marken-Assets: [Dateispeicher](file-storage.md)
- Konfigurationsrangfolge und Sperren: [Konfiguration](../operations/configuration.md)
- Entwicklerreferenz: [Entwickeln › Themes und Stile](../../core/developing-apps/themes-and-styles.md)
