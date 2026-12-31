---
title: Eigene Formularseiten
minimumEdition: professional
metaDescription: "Eigene Freigabe-Formularseiten in NocoBase 3 Pro: Funktionsgrenzen und Fallback, Host-Einrichtung, @nocobase/approval-ui-Komponenten, zulässige Module und Kompilierungsgrenzen."
---

Pro erlaubt die Anpassung von Layouts und Steuerelementen je Schritt über `steps/start.tsx` (Start und erneutes Einreichen) sowie `steps/<node key>.tsx` (Freigabe-, Bearbeitungs- oder Kopieschritte) im Freigabepaket. Das Schreiben oder Importieren von Code für eigene Formularseiten erfordert die kritische Berechtigung **Edit approval code** (`approvalFlows.flows/code`).

## Funktionsgrenzen und Fallback

Jeder Freigabeschritt erzeugt aus seinen Feldberechtigungen automatisch ein Standardformular. Allein zum Umordnen der Felder im Startformular benötigen Sie keine eigene Formularseite. Wenn Sie mehrspaltige Layouts, eigene Eingabesteuerelemente oder Live-Hinweise auf Basis aktueller Werte brauchen, klicken Sie im Designer im Knoten-Tab **Interface** auf **Customize the interface with the Agent** oder beauftragen einen lokalen Agenten.

Wichtige Grenzen im Überblick:

- **Nur Layout und Darstellung**: Aktionsschaltflächen, Kommentarfelder, Einreichung und Feldberechtigungen bleiben vollständig in der Hand der Freigaben. Eigene Seiten können weder serverseitige Feldberechtigungen umgehen noch direkt in Geschäftstabellen schreiben.
- **Client-Hinweise ersetzen keine Servervalidierung**: In der Oberfläche berechnete Live-Werte dienen ausschließlich der Anzeige und werden niemals im Antrag gespeichert. Nutzen Sie Ereignisse für verbindliche serverseitige Berechnungen oder blockierende Prüfungen.
- **Kompilierung und Vorschau je Version**: Seiten werden je Freigabeversion kompiliert, sodass eingereichte Anträge stets das Layout ihrer Version beibehalten. Prüfen Sie Desktop- und Mobilbreiten in der Vorschau des Designers, die zudem ausgelassene bearbeitbare oder Pflichtfelder markiert.
- **Automatischer Fallback bei Fehlern**: Schlägt das Laden oder Rendern einer eigenen Seite fehl oder entfernt ein Upgrade ein referenziertes Paket bzw. eine Komponente, fällt der Schritt automatisch auf das Standardformular zurück und weist Administratoren in der Freigabeverwaltung darauf hin, sodass die Arbeit niemals blockiert wird.
- **Bekannte Grenzen**: Beziehungen und Untertabellen verfügen noch nicht über dedizierte Steuerelemente für eigene Seiten, und direkte statische Asset-Importe (Bilder, Schriftarten) werden nicht unterstützt.

## Host-Einrichtung

Eigene Pro-Formularseiten nutzen `@nocobase/app-plugin-approvals-pro/vite`, um `@nocobase/approval-ui` mit der Host-Anwendung zu teilen. Standardvorlagen rufen bereits `loadAppVitePlugins()` in `vite.config.ts` auf; falls Sie `vite.config.ts` angepasst haben, behalten Sie diesen Aufruf unter `plugins` bei:

```ts
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';

// Innerhalb von createAppViteConfig(async (environment) => ({ ... })):
plugins: [
  ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
],
```

Wenn mehrere Freigaben zusätzliche Drittanbieter-npm-Pakete oder shadcn-Komponenten gemeinsam nutzen:

- **Zusätzliche npm-Pakete zulassen**: Installieren Sie das Paket unter `dependencies` der Anwendung (Deployments überspringen `devDependencies`), tragen Sie es unter `approvals.ui.packages` in `config.yml` ein (oder kommagetrennt in `APPROVALS_UI_PACKAGES`) und starten Sie neu. Nehmen Sie weder `react`, `react-dom` oder `@nocobase/approval-ui` auf noch Pakete, die globale Host-Provider voraussetzen (wie `sonner` oder `next-themes`).
- **Host-shadcn-Komponenten installieren**: Führen Sie `yes n | pnpm exec shadcn add <name>` im Stammverzeichnis der Anwendung aus und bauen Sie neu, damit Schrittseiten `#components/ui/<name>` importieren können. Wird eine Komponente nur von einer einzelnen Freigabe benötigt, ohne Host-Code anzupassen, legen Sie sie unter `components/ui/<name>.tsx` im Paket ab (oder laden Sie sie auf einer laufenden Anwendung per `nocobase-app approvals versions file put <key> <version> components/ui/<name>.tsx --revision <revision> --content-file ...` hoch).

## Schrittseiten erstellen und Kernkomponenten

Jede Datei exportiert standardmäßig eine React-Komponente ohne Props, die ausschließlich für Layout und Darstellung der Felder mithilfe von `@nocobase/approval-ui` zuständig ist:

| Export | Zweck |
| --- | --- |
| `<ApprovalFields names? className?>` | Rendert eine Liste von Feldern mit Standardsteuerelementen (ohne `names` alle sichtbaren Felder; verborgene Felder werden übersprungen) |
| `<ApprovalField name label? className? render?>` | Rendert ein einzelnes Feld unter Berücksichtigung von Schreibschutz und Sichtbarkeit; übergeben Sie `render` für ein eigenes Steuerelement |
| `useField(name)` | Liefert `FieldState` (`name`, `title`, `value`, `permission`, `required`, `error`, `onChange`) oder `null`, wenn verborgen |
| `useRecord()` | Aktuelle Live-Formularwerte (ohne verborgene Felder), ausschließlich für Anzeige und Hinweise – ersetzt keine Servervalidierung |
| `useTask()` | Schrittkontext: `nodeKey`, `mode` (`start`/`resubmit`/`task`/`view`), `task` und `document` |
| `useT()` | Lokalisierungshilfe `t(key, vars?)`, liest zuerst Paket-`locales/` und danach die Anwendungslokalisierung |

Beispiel für ein gruppiertes Layout mit bedingtem Hinweis (`steps/start.tsx`):

```tsx
import { ApprovalField, ApprovalFields, useRecord, useT, useTask } from '@nocobase/approval-ui';
import { Card, CardContent, CardHeader, CardTitle } from '#components/ui/card';
import { TriangleAlert } from 'lucide-react';

export default function Start() {
  const { mode } = useTask();
  const values = useRecord();
  const t = useT();
  const overLimit = Number(values.amount ?? 0) > 5000;

  return (
    <div className='grid gap-4'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900'>{t('page.returned')}</p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{t('page.basics')}</CardTitle>
        </CardHeader>
        <CardContent className='grid gap-3 sm:grid-cols-2'>
          <ApprovalField name='title' className='sm:col-span-2' />
          <ApprovalField name='expenseType' />
          <ApprovalField name='amount' />
        </CardContent>
      </Card>
      {overLimit ? (
        <p className='flex items-center gap-2 text-sm text-amber-700'>
          <TriangleAlert className='size-4 shrink-0' />
          {t('page.overLimit', { limit: 5000 })}
        </p>
      ) : null}
      <ApprovalFields names={['expenseDate', 'description']} />
    </div>
  );
}
```

Wenn Sie `<ApprovalField render={...} />` verwenden, rendern Sie Beschriftung, Pflichtfeld-Markierung und Fehlermeldung selbst und sperren die Eingabe, sobald `field.permission === 'read' || mode === 'view'`. Die Wertformate der Felder entsprechen dem Standardformular: Zeichenketten für `decimal`, `YYYY-MM-DD` für Daten, ISO-Zeichenketten für Datums-/Zeitwerte, Booleans für Schalter und Optionswerte für Auswahllisten. Legen Sie gemeinsam genutzte Layouts im paketlokalen Verzeichnis `components/` ab, belassen Sie beschreibbare `<ApprovalField>`-Aufrufe jedoch direkt in `steps/<key>.tsx`, damit die Prüfung auf fehlende Felder im Designer sie zuverlässig erkennt.

## Zulässige Module und Kompilierungsgrenzen

| Zulässiger Import | Hinweise |
| --- | --- |
| `@nocobase/approval-ui`, `react`, `react/jsx-runtime` | Freigabeformular-Komponenten, Hooks und gemeinsame React-Instanz der Host-Anwendung |
| `cn`, `class-variance-authority`, `lucide-react` | Styling-Hilfen und tree-shaken Symbole |
| `@base-ui/react/<subpath>` | Nur Unterpfad-Importe (kein Wurzelimport `@base-ui/react`) |
| `#components/ui/<name>` | Host-`client/components/ui/`- oder paketlokale `components/ui/`-shadcn-Komponenten |
| Relative Pfade `./`, `../` | Paketlokale `components/`, `lib/`, andere `steps/` und `*.css` (nicht `hooks/`) |
| Zusätzliche Host-npm-Pakete | In `dependencies` der Anwendung installiert und in `approvals.ui.packages` aufgeführt |

- Seiten werden auf dem Server pro Version mit auf den Formular-Container begrenzten Styles kompiliert (auf `body` gemountete Portale sollten bestehende Host-Klassen nutzen) und bleiben an die Version der Einreichung gebunden.
- Nicht gelistete npm-Importe schlagen mit `UI_IMPORT` fehl; `node:*` oder interne Anwendungsimporte schlagen mit `UI_COMPILE` fehl. Versionen mit Kompilierungsfehlern lassen sich nicht aktivieren; Laufzeitfehler fallen automatisch auf das Standardformular zurück.
- Beziehungen und Untertabellen verfügen noch über keine dedizierten Steuerelemente für eigene Seiten, statische Asset-Importe (Bilder, Schriftarten) werden nicht unterstützt, und Schrittseiten dürfen niemals direkt schreibende APIs aufrufen.
