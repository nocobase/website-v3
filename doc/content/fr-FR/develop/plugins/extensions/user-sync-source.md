---
title: Développer une source de synchronisation des utilisateurs (expérimental)
metaDescription: "Écrivez un plugin source pour NocoBase 3 afin d'importer les utilisateurs et les départements d'un système RH ou d'un autre système externe dans System settings › User sync : exemple RH, type de source et paramètres, données complètes, gestion des erreurs et tests."
---

Un plugin source relie un système externe, comme un système RH ou un annuaire d'entreprise, à la [synchronisation des utilisateurs](../../../manual/foundation/user-sync.md). Il se contente de se connecter au système externe et de renvoyer les utilisateurs et les départements. La page de paramètres, le rapprochement des comptes, la vérification, l'aperçu, l'écriture et l'historique sont assurés par `@nocobase/app-plugin-user-sync`.

> [!WARNING] Interface expérimentale
> L'interface des sources peut encore évoluer tant que d'autres plateformes ne sont pas prises en charge. Figez la version que vous avez testée et lisez le journal des modifications de `@nocobase/app-plugin-user-sync` avant de le mettre à niveau.

## Exécuter l'exemple RH

L'[exemple RH](https://github.com/nocobase/nocobase/tree/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/examples/hr) est une source de synchronisation minimale et complète, avec sa propre API RH simulée. C'est un exemple dans le code source du plugin de synchronisation des utilisateurs ; il ne fait pas partie du paquet npm publié et s'exécute dans le dépôt source de NocoBase.

1. Installez les dépendances à la racine du dépôt, placez-vous dans le modèle par défaut et générez sa configuration, ici avec SQLite :

   ```bash
   pnpm install
   cd packages/templates/app-template-default
   pnpm nocobase config init --dialect sqlite
   ```

2. Enregistrez le plugin de synchronisation des utilisateurs et copiez l'exemple dans l'application :

   ```bash
   pnpm nocobase plugin register user-sync --workspace-root ../../.. --app app-template-default
   cp -R ../../plugins/app-plugin-user-sync/examples/hr server/hr-example
   ```

3. Ajoutez l'exemple dans `server/app.ts`, puis démarrez l'application avec `pnpm dev` :

   ```ts
   import { addHrExample } from './hr-example/index.js';

   // Dans createApp() :
   app.addRuntimeContributions(runtime);
   addHrExample(app);
   ```

4. Connectez-vous en tant qu'administrateur, ouvrez **System settings › User sync**, cliquez sur **Add source** et choisissez le type **HR system**.
5. Dans **API URL**, saisissez l'adresse `Local:` affichée au démarrage suivie de `/api/userSyncExample`, par exemple `http://127.0.0.1:13000/main/api/userSyncExample`. Dans **API key**, saisissez `demo-hr-key`.
6. Cliquez sur **Test connection**, puis sur **Save and start sync**, et enfin sur **Confirm and write** dans l'aperçu.

![Ajout d'une source RH : saisie de l'URL et de la clé de l'API, test de connexion réussi (la capture montre l'interface en chinois)](/assets/develop/plugins/user-sync-hr-source-zh.webp)

**Terminé lorsque**: dans une application vide, l'aperçu annonce la création de 4 départements et de 7 utilisateurs. Après l'écriture, une nouvelle synchronisation affiche « Everything is up to date ».

Les données d'exemple comprennent des employés sans e-mail, partageant un e-mail, dont l'identifiant est invalide ou ayant quitté l'entreprise. Les remarques de l'aperçu montrent comment chaque cas est traité. Les étapes ci-dessus modifient le `package.json` du modèle, les fichiers d'enregistrement des plugins, `server/app.ts` et le fichier de verrouillage. Restaurez-les et supprimez `server/hr-example` avant de valider du code.

## Créer un plugin source

Créez d'abord un plugin en suivant [Écrire votre premier plugin](../start/first-plugin.md). Ajoutez `@nocobase/app-plugin-user-sync` à `peerDependencies`, et enregistrez dans l'application le plugin de synchronisation des utilisateurs ainsi que le vôtre.

Un plugin source ne nécessite généralement que deux fichiers serveur : le type de source et le Provider qui l'enregistre.

### Déclarer le type de source

Le code suivant convertit les données d'une API RH au format attendu par la synchronisation des utilisateurs :

```ts
// server/hr-source.ts
import {
  UserSyncSourceError,
  type UserSyncSettings,
  type UserSyncSourceType,
  type UserSyncText,
} from '@nocobase/app-plugin-user-sync/server';

const text = (key: string, defaultValue: string): UserSyncText => ({
  ns: '@acme/app-plugin-hr-sync', // nom du paquet du plugin
  key,
  defaultValue,
});

interface HrData {
  departments: { id: string; name: string; parentId: string | null }[];
  employees: {
    id: string;
    account: string;
    name: string;
    email?: string;
    departmentId?: string;
    active?: boolean;
  }[];
}

async function request(
  { baseUrl, apiKey }: UserSyncSettings,
  signal: AbortSignal,
): Promise<HrData> {
  const response = await fetch(
    `${String(baseUrl).replace(/\/+$/u, '')}/organization`,
    { headers: { authorization: `Bearer ${String(apiKey)}` }, signal },
  ).catch(() => {
    throw new UserSyncSourceError(
      'UNREACHABLE',
      text('unreachable', 'The HR system cannot be reached.'),
    );
  });
  if (response.status === 401 || response.status === 403)
    throw new UserSyncSourceError(
      'ACCESS_DENIED',
      text('denied', 'The HR system refused the API key.'),
    );
  if (!response.ok) throw new UserSyncSourceError('UNREACHABLE');
  const data = (await response.json().catch(() => undefined)) as
    Partial<HrData> | undefined;
  if (!Array.isArray(data?.departments) || !Array.isArray(data.employees))
    throw new UserSyncSourceError('INVALID_DATA');
  return data as HrData;
}

export const hrSource: UserSyncSourceType = {
  type: 'hr',
  label: text('title', 'HR system'),
  connectionFields: [
    {
      path: 'baseUrl',
      type: 'string',
      label: text('baseUrl', 'API URL'),
      required: true,
      validate: (value) =>
        URL.canParse(String(value)) && /^https?:/iu.test(String(value))
          ? null
          : text('invalidUrl', 'Enter a full http or https address.'),
    },
    {
      path: 'apiKey',
      type: 'string',
      label: text('apiKey', 'API key'),
      required: true,
      secret: true,
    },
  ],
  optionFields: [],
  async test(connection, signal) {
    await request(connection, signal);
  },
  async read(connection, { includeUsers, includeDepartments, signal }) {
    const { departments, employees } = await request(connection, signal);
    return {
      ...(includeDepartments ? { departments } : {}),
      ...(includeUsers
        ? {
            users: employees.map((employee) => ({
              id: employee.id,
              username: employee.account,
              name: employee.name,
              email: employee.email,
              disabled: employee.active === false,
              ...(includeDepartments
                ? {
                    departments: employee.departmentId
                      ? [{ id: employee.departmentId }]
                      : [],
                    primaryDepartmentId: employee.departmentId,
                  }
                : {}),
            })),
          }
        : {}),
      issues: [],
    };
  },
};
```

- `type` ne peut contenir que des lettres minuscules, des chiffres et des traits d'union, doit commencer par une lettre et compte au plus 64 caractères. Ne le changez plus dès qu'une source l'utilise, sinon ces sources affichent « The sync source plugin is not enabled ».
- Les traductions de `text()` se placent dans les fichiers de langue **serveur** du plugin. Voir [Extensions d'internationalisation](i18n.md).
- `test()` est utilisé par **Test connection**. Levez une `UserSyncSourceError` en cas d'échec.

### Enregistrer la source

Enregistrez-la dans `boot()` d'un Provider serveur et retirez-la dans `shutdown()` :

```ts
// server/provider.ts
import { userSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { hrSource } from './hr-source.js';

export class HrSyncProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@acme/app-plugin-hr-sync';
  private release?: () => void;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(userSyncSourceTypesToken)
      .register(hrSource);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}
```

Ajoutez `HrSyncProvider` aux `serviceProviders` de `defineServerPlugin()`. Voir [Extensions serveur](server.md). Après un redémarrage, « HR system » apparaît parmi les types de source dans **Add source**.

## Paramètres

Le formulaire de paramètres est généré à partir des champs déclarés. `connectionFields` décrit la connexion et `optionFields` ce qu'il faut synchroniser. Fournissez au moins `connectionFields` ou `authenticator`.

La synchronisation stocke les sources dans `userSyncSources` et chiffre ensemble `connection` et `options`. Les paramètres sont conservés quand le plugin est désactivé. Il est inutile de les déclarer dans la configuration de l’application.

### Paramètres de connexion et secrets

- Marquez chaque mot de passe, jeton et clé avec `secret: true`. La valeur est chiffrée à l'enregistrement et n'est jamais renvoyée à la page. `test()` et `read()` reçoivent la valeur déchiffrée.
- Enregistrez l'adresse d'un serveur sous la forme d'une URL complète avec son protocole, comme `https://hr.example.com/api`. Ne la séparez pas en hôte et port, et contrôlez-la dans `validate`. La synchronisation se sert de l'URL pour savoir si le serveur a changé et redemande alors tous les secrets. Avec une adresse qu'elle ne sait pas reconnaître, les secrets enregistrés pourraient être envoyés à un autre serveur.
- Indiquez dans `identityFields` les champs de connexion qui déterminent l'ID externe. Ils ne peuvent plus être modifiés après l'écriture de données.

### Options de synchronisation

`optionFields` convient aux réglages tels que le périmètre et les filtres. Lisez-les dans `context.options` au sein de `read()` :

```ts
optionFields: [
  {
    path: 'employeeType',
    type: 'string',
    label: text('employeeType', 'Employee type'),
    onlyFor: 'users',
  },
],
```

`onlyFor` vaut `'users'` ou `'departments'`. Si le contenu correspondant n'est pas synchronisé, le champ n'est ni affiché ni contrôlé. Les valeurs par défaut viennent de `defaultOptions()`. Cette fonction s'exécute pendant la saisie du formulaire et ne doit pas se connecter au système externe.

Si le système externe peut dépasser la limite de 10 000 utilisateurs et 2 500 départements par synchronisation, proposez une option qui réduit le périmètre, afin que les administrateurs puissent répartir les données entre plusieurs sources.

### Associer une méthode de connexion

Ne fournissez `authenticator` que si les utilisateurs se connectent aussi avec ce système :

- `type` : type de la méthode de connexion, par exemple `ldap`.
- `toConnection(entry)` : convertit les paramètres de la méthode de connexion en paramètres de connexion à la source. Levez `CONFIG_INVALID` s'il manque un paramètre nécessaire. Cette fonction s'exécute pendant la saisie du formulaire et ne doit pas se connecter au système externe.
- `accountPolicy(entry)` : facultatif. Indique s'il faut mettre à jour le nom et l'e-mail, et quels ensembles de permissions attribuer aux nouveaux comptes.

L'`id` d'utilisateur renvoyé par la synchronisation doit être strictement identique à l'ID de compte externe enregistré à la connexion. Générez les deux avec le même code, sinon les utilisateurs synchronisés obtiendront un autre compte en se connectant. Pour une implémentation complète, voir la [source LDAP](https://github.com/nocobase/nocobase/tree/9fe0d7d5a8ae8569c3a360ef163f09f36e359456/packages/plugins/app-plugin-auth-ldap/server/user-sync).

### Formulaire de connexion personnalisé

Si le formulaire généré ne suffit pas, enregistrez le vôtre dans `boot()` d'un Provider client et retirez-le dans `shutdown()` :

```ts
import { clientUserSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/client';

this.release = this.app.container
  .resolve(clientUserSyncSourceTypesToken)
  .register({
    type: 'hr',
    connectionForm: () => import('./connection-form.js'),
  });
```

Le composant est l'export par défaut et reçoit `UserSyncConnectionFormProps` :

| Propriété | Rôle |
| --- | --- |
| `value`, `onChange`, `disabled` | Valeur actuelle, fonction de rappel et état désactivé |
| `fields` | Les `connectionFields` traduits |
| `savedSecrets` | Champs dont le secret est enregistré. Leur valeur est vide ; la laisser vide conserve le secret |
| `problems` | Erreur de chaque champ. Le formulaire doit l'afficher à côté du champ et définir `aria-invalid` |
| `lockedFields` | Champs qui ne peuvent plus être modifiés, avec la raison |

## Renvoyer les données

`read()` renvoie toutes les données ou lève une erreur. Si l'API est paginée, lisez toutes les pages avant de renvoyer le résultat et transmettez `signal` à chaque requête. Si vous ne renvoyez qu'une partie des données, toutes les autres personnes seront signalées à tort comme « Not found in the source ».

Renvoyez `users` uniquement lorsque `includeUsers` est vrai, et `departments` uniquement lorsque `includeDepartments` est vrai. Si les données ne respectent pas les règles ci-dessous, toute la synchronisation s'arrête avec `INVALID_DATA`.

### Utilisateurs

| Champ | Exigences |
| --- | --- |
| `id` | Obligatoire. Identifiant unique et invariable dans le système externe, 320 caractères au maximum. N'utilisez ni nom, ni e-mail, ni nom de compte |
| `username`, `email`, `name` | À omettre s'ils n'existent pas. Ne remplacez pas un nom vide par l'identifiant : le nom influe sur l'association automatique à un compte existant |
| `disabled` | Renvoyez `true` pour une personne partie ou désactivée. Ne l'omettez pas simplement |
| `departments` | Obligatoire lorsque les départements sont synchronisés. Renvoyez un tableau vide s'il n'y en a pas. Chaque `id` doit figurer parmi les départements de cette synchronisation |
| `primaryDepartmentId` | Obligatoire si l'utilisateur a des départements ; doit être l'un de ceux de `departments` |
| `path` | Facultatif, uniquement pour le diagnostic |

`isLeader` dans `departments` n'est pas utilisé pour le moment. Les responsables se définissent toujours dans la gestion des départements de l'application.

### Départements

| Champ | Exigences |
| --- | --- |
| `id` | Obligatoire, mêmes règles que pour les utilisateurs |
| `name` | Renvoyez le nom d'origine. `/` est converti automatiquement en `／`. Un département dont le nom dépasse 100 caractères ou est en double au même niveau est signalé en erreur ; ni lui ni ceux qui en dépendent ne sont écrits |
| `parentId` | `null` pour un département de premier niveau. Les autres renvoient à un département de la même synchronisation, sans former de boucle |
| `path` | Facultatif, uniquement pour le diagnostic |

### Entrées illisibles

Si certaines entrées ne peuvent pas être lues, placez-les dans `issues` et renvoyez le reste normalement :

```ts
issues: [{ item: 'R&D / Wang Fang', code: 'UNREADABLE' }];
```

Utilisez `MISSING_ID` si l'ID externe manque et `UNREADABLE` dans les autres cas. L'aperçu liste ces entrées, et cette synchronisation ne signale aucun utilisateur ni département comme « Not found in the source ».

## Gérer les erreurs

Levez `UserSyncSourceError(code, text)` lorsque la connexion ou la lecture échoue. `text` est affiché tel quel à l'administrateur, dans la limite de 500 caractères. Indiquez ce qu'il faut vérifier, sans inclure de secret ni la réponse brute. S'il est omis, la description par défaut du code est affichée.

| Code | Cas d'utilisation |
| --- | --- |
| `CONFIG_INVALID` | Paramètres incomplets ou inutilisables |
| `UNREACHABLE` | Connexion impossible, ou erreur renvoyée par le système externe |
| `ACCESS_DENIED` | Identifiants incorrects ou permissions insuffisantes |
| `INCOMPLETE` | Lecture interrompue, délai dépassé ou limite atteinte |
| `INVALID_DATA` | Format incorrect ou données non conformes aux règles |

Les autres exceptions sont écrites dans le journal du serveur, et l'administrateur voit seulement « The connection failed. See the service log. »

## Tester et vérifier

Les tests automatisés peuvent démarrer un serveur HTTP local à la place du système externe. Voir les [tests de l'exemple RH](https://github.com/nocobase/nocobase/blob/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/tests/server/hr-example.test.ts). Couvrez au minimum :

- une clé correcte et une clé incorrecte, un serveur injoignable et un format de réponse incorrect ;
- la synchronisation des utilisateurs seuls et des départements seuls ;
- la lecture de toutes les pages, et une erreur levée en cas d'échec en cours de route ;
- l'arrêt des requêtes après l'annulation de `signal`.

Vérifiez ensuite dans l'application :

1. Une clé incorrecte affiche votre message, une clé correcte affiche « Connection succeeded ».
2. À la réouverture d'une source enregistrée, le secret est vide et indiqué comme défini. Si vous remplacez l'adresse par celle d'un autre serveur, l'enregistrement et le test redemandent tous deux le secret.
3. Les utilisateurs, les départements et les départements principaux de l'aperçu correspondent au système externe, et rien n'est écrit avant la confirmation.
4. Une nouvelle synchronisation juste après l'écriture affiche « Everything is up to date ».
5. Après un changement de nom ou le déplacement d'un département dans le système externe, la synchronisation suivante met à jour le compte et le département d'origine, sans créer de doublon.
