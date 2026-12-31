---
title: Pages de formulaire personnalisées
minimumEdition: professional
metaDescription: "Pages de formulaire d'étape personnalisées dans NocoBase 3 Pro : limites et repli, configuration de l'hôte, composants @nocobase/approval-ui, modules autorisés et limites de compilation."
---

Pro permet de personnaliser les mises en page et contrôles par étape via `steps/start.tsx` (initiation et resoumission) et `steps/<node key>.tsx` (étapes d'approbation, de traitement ou de copie) à l'intérieur du paquet de validation. La rédaction ou l'importation de code de page de formulaire personnalisée requiert la permission à haut risque **Edit approval code** (`approvalFlows.flows/code`).

## Limites de capacité et repli

Chaque étape de validation génère automatiquement un formulaire par défaut à partir de ses permissions de champs. Vous n'avez pas besoin d'une page de formulaire personnalisée simplement pour réordonner les champs du formulaire d'initiation. Lorsque vous avez besoin de mises en page multicolonnes, de contrôles de saisie personnalisés ou d'indications en direct basées sur les valeurs courantes, cliquez sur **Customize the interface with the Agent** dans l'onglet **Interface** du nœud dans le concepteur, ou demandez à un Agent local de la réaliser.

Limites clés à retenir :

- **Mise en page et présentation uniquement** : les boutons d'action, zones de commentaire, la soumission et les permissions de champs restent gérés par Approvals. Les pages personnalisées ne peuvent ni contourner les permissions de champs côté serveur ni écrire directement dans des tables métier.
- **Les indications client ne remplacent pas la validation serveur** : les valeurs calculées en direct dans l'interface servent uniquement à l'affichage et ne sont jamais enregistrées dans la demande. Utilisez des événements pour les calculs serveur fiables ou les contrôles bloquants.
- **Compilation par version et aperçu** : les pages sont compilées pour chaque version de validation, de sorte que les demandes soumises conservent toujours la mise en page de leur version. Prévisualisez les largeurs bureau et mobile dans le concepteur, qui signale aussi les champs modifiables ou obligatoires omis.
- **Repli automatique en cas d'échec** : si une page personnalisée échoue au chargement ou au rendu, ou si une mise à niveau supprime un paquet ou composant référencé, Approvals bascule automatiquement sur le formulaire standard et alerte les administrateurs dans la gestion des validations afin que le travail ne soit jamais bloqué.
- **Limites connues** : les relations et sous-tables ne disposent pas encore de contrôles dédiés pour les pages personnalisées, et les imports directs d'actifs statiques (images, polices) ne sont pas pris en charge.

## Configuration de l'hôte

Les pages de formulaire personnalisées Pro s'appuient sur `@nocobase/app-plugin-approvals-pro/vite` pour partager `@nocobase/approval-ui` avec l'application hôte. Les modèles par défaut appellent déjà `loadAppVitePlugins()` dans `vite.config.ts` ; si vous avez personnalisé `vite.config.ts`, conservez-le dans `plugins` :

```ts
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';

// Dans createAppViteConfig(async (environment) => ({ ... })) :
plugins: [
  ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
],
```

Lorsque plusieurs validations partagent des paquets npm tiers supplémentaires ou des composants shadcn :

- **Autoriser des paquets npm supplémentaires** : installez le paquet dans les `dependencies` de l'application (les déploiements ignorent `devDependencies`), listez-le sous `approvals.ui.packages` dans `config.yml` (ou séparé par des virgules dans `APPROVALS_UI_PACKAGES`), puis redémarrez. Ne listez pas `react`, `react-dom`, `@nocobase/approval-ui` ni des paquets dépendant de providers globaux de l'hôte (tels que `sonner` ou `next-themes`).
- **Installer des composants shadcn dans l'hôte** : exécutez `yes n | pnpm exec shadcn add <name>` depuis la racine de l'application puis recompilez afin que les pages d'étape puissent importer `#components/ui/<name>`. Si une seule validation a besoin d'un composant sans modifier le code de l'hôte, placez-le sous `components/ui/<name>.tsx` dans le paquet (ou téléversez-le sur une application en cours d'exécution via `nocobase-app approvals versions file put <key> <version> components/ui/<name>.tsx --revision <revision> --content-file ...`).

## Écriture des pages d'étape et composants principaux

Chaque fichier exporte par défaut un composant React sans props, chargé uniquement de la mise en page et du rendu des champs avec `@nocobase/approval-ui` :

| Export | Rôle |
| --- | --- |
| `<ApprovalFields names? className?>` | Affiche une liste de champs avec leurs contrôles par défaut (tous les champs visibles si `names` est omis ; les champs masqués sont ignorés) |
| `<ApprovalField name label? className? render?>` | Affiche un champ en respectant son état lecture seule/masqué ; passez `render` pour un contrôle personnalisé |
| `useField(name)` | Renvoie `FieldState` (`name`, `title`, `value`, `permission`, `required`, `error`, `onChange`), ou `null` si le champ est masqué |
| `useRecord()` | Valeurs courantes du formulaire en direct (hors champs masqués), uniquement pour l'affichage et les indications — ne remplace pas la validation côté serveur |
| `useTask()` | Contexte de l'étape : `nodeKey`, `mode` (`start`/`resubmit`/`task`/`view`), `task` et `document` |
| `useT()` | Utilitaire de localisation `t(key, vars?)` lisant d'abord `locales/` du paquet, puis les traductions de l'application |

Exemple de mise en page groupée et d'alerte conditionnelle (`steps/start.tsx`) :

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

Lorsque vous utilisez `<ApprovalField render={...} />`, affichez vous-même le libellé, l'indicateur de champ obligatoire et le message d'erreur, et désactivez la saisie lorsque `field.permission === 'read' || mode === 'view'`. Les formats de valeurs des champs correspondent au formulaire par défaut : chaînes pour `decimal`, `YYYY-MM-DD` pour les dates, chaînes ISO pour les dates et heures, booléens pour les interrupteurs et valeurs d'options pour les sélections. Placez les mises en page partagées dans `components/` local au paquet, mais gardez les appels `<ApprovalField>` modifiables directement dans `steps/<key>.tsx` afin que le contrôle de champs manquants du concepteur les détecte avec précision.

## Modules autorisés et limites de compilation

| Import autorisé | Remarques |
| --- | --- |
| `@nocobase/approval-ui`, `react`, `react/jsx-runtime` | Composants et hooks de formulaire de validation, et instance React partagée de l'hôte |
| `cn`, `class-variance-authority`, `lucide-react` | Utilitaires de style et icônes compatibles tree-shaking |
| `@base-ui/react/<subpath>` | Imports par sous-chemin uniquement (pas de racine `@base-ui/react`) |
| `#components/ui/<name>` | Composants shadcn `client/components/ui/` de l'hôte ou `components/ui/` locaux au paquet |
| Chemins relatifs `./`, `../` | Fichiers locaux au paquet `components/`, `lib/`, autres `steps/` et `*.css` (pas `hooks/`) |
| Paquets npm hôtes supplémentaires | Installés dans les `dependencies` de l'application et déclarés dans `approvals.ui.packages` |

- Les pages sont compilées côté serveur pour chaque version, avec des styles isolés au conteneur du formulaire (les portails montés sur `body` doivent utiliser les classes existantes de l'hôte) et restent verrouillées sur la version de soumission.
- Les imports npm non déclarés échouent avec `UI_IMPORT` ; les imports `node:*` ou internes à l'application échouent avec `UI_COMPILE`. Les versions comportant des erreurs de compilation ne peuvent pas être activées ; les erreurs d'exécution basculent automatiquement sur le formulaire par défaut.
- Les relations et sous-tables ne disposent pas encore de contrôles dédiés pour les pages personnalisées, les imports d'actifs statiques (images, polices) ne sont pas pris en charge, et les pages d'étape ne doivent jamais appeler d'API d'écriture directement.
