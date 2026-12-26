---
title: Anwendung erstellen und starten
metaDescription: Installieren Sie Node.js 24+, pnpm, Git und einen beliebigen Coding-Agenten, um Ihre erste NocoBase-Anwendung in wenigen Minuten lokal zu erstellen und zu starten.
---

Die folgenden Schritte erstellen eine lokale NocoBase-Anwendung auf Basis der Standard-Community-Vorlage und SQLite. Wenn Sie PostgreSQL, MySQL oder eine andere Datenbank einsetzen möchten, teilen Sie dies einfach Ihrem Coding-Agenten mit. Für die Professional- oder Enterprise-Edition melden Sie sich zunächst im **NocoBase Customer Portal** an, um Ihre Lizenzzugangsdaten abzurufen.

## Voraussetzungen

Sie benötigen **Node.js 24+**, **pnpm 11.11+**, **Git** sowie einen beliebigen angemeldeten **Coding-Agenten**. Führen Sie alle Befehle in einer Unix-ähnlichen Shell aus.

### Windows (WSL)

NocoBase unterstützt die Entwicklung nicht direkt in Windows PowerShell oder cmd. Installieren Sie WSL über eine PowerShell mit Administratorrechten, starten Sie das System bei Aufforderung neu und öffnen Sie **Ubuntu**. Führen Sie anschließend alle Tools, Befehle, Repositories und Coding-Agent-Sitzungen innerhalb von WSL aus:

```powershell
wsl --install
```

### Node.js, pnpm und Git

Installieren Sie Node.js 24 mit [nvm](https://github.com/nvm-sh/nvm) oder [fnm](https://github.com/Schniz/fnm) und anschließend pnpm:

```bash
nvm install 24
npm install -g pnpm@11.11
```

Installieren Sie Git (`git --version` unter macOS bzw. `sudo apt install git` unter Linux / WSL) und richten Sie Ihre Autorenidentität ein:

```bash
git config --global user.name "Ihr Name"
git config --global user.email "sie@example.com"
```

### Coding-Agent

Verwenden Sie den Coding-Agenten Ihrer Wahl – etwa Claude Code, Codex, OpenCode, Cursor oder andere. NocoBase bindet Sie nicht an ein bestimmtes Tool oder Modell; jeder Agent liest die Datei `AGENTS.md` und die Skills des Projekts automatisch ein.

## Erstellen und starten

Wählen Sie eine der beiden folgenden Methoden.

### Mit einem Coding-Agenten (empfohlen)

Öffnen Sie Ihren Coding-Agenten in einem leeren Verzeichnis und senden Sie folgenden Prompt (optional können Sie zuvor den globalen Erstellungs-Skill mit `npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g` installieren):

```prompt
Lies https://docs.nocobase.com/de-DE/manual/start/create-and-start/ und erstelle in diesem Verzeichnis eine lokale NocoBase-3-Anwendung mit der Standardvorlage und SQLite. Starte die Anwendung und teile mir die lokale URL sowie die ersten Anmeldedaten mit.
```

Der Agent prüft Ihre Umgebung, legt das Projektgerüst an, initialisiert die Konfiguration, startet den Server und nennt Ihnen die lokale URL sowie die Anmeldedaten.

### Über die CLI

Führen Sie diese Befehle im übergeordneten Verzeichnis Ihres Projekts aus:

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

- Solange sich NocoBase 3 in der Beta-Phase befindet, sorgt `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` nur für diesen Aufruf dafür, dass pnpm frisch veröffentlichte Pakete installieren kann. Übergeben Sie `--template pro` oder `--template enterprise` für kommerzielle Vorlagen.
- `config init` erstellt die Datei `config.yml` sowie Ihren Verschlüsselungsschlüssel (von Git ausgeschlossen); `config check` prüft die Einrichtung; `pnpm dev` startet den Entwicklungsserver und gibt die lokale URL aus.

## Erste Anmeldung

Öffnen Sie die ausgegebene URL im Browser (standardmäßig `http://127.0.0.1:13000/main/` – **behalten Sie das abschließende `/main/` bei**) und melden Sie sich mit dem initialen Administratorkonto an:

- Benutzername: `nocobase`
- Passwort: `admin123`

![Standard-Startseite der Anwendung nach der ersten Anmeldung](https://static-docs.nocobase.com/v3/manual/start/home-v2.webp)

> [!TIP] Vor dem Teilen oder Deployment
> Ändern Sie das Standard-Administratorpasswort in den persönlichen Einstellungen (**Personal settings**), bevor Sie die Anwendung anderen zugänglich machen, und bewahren Sie `secrets.keys` in `config.yml` sicher auf.

**Fertig, wenn**: Sie sind erfolgreich angemeldet und sehen die Startseite sowie die linke Navigationsleiste.

## Nächste Schritte

- Erkunden Sie die vier Bereiche der Anwendungsoberfläche: [Anwendungsoberfläche](app-interface.md)
- Entwickeln Sie Ihre erste Geschäftsfunktion mit einem Coding-Agenten: [Erste Geschäftsfunktion entwickeln](first-feature.md)
