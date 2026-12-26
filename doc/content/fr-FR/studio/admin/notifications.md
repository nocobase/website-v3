---
title: Notifications
metaDescription: Configurez les services d'e-mail SMTP et Resend, les notifications Web Push en HTTPS ainsi que les canaux webhook Feishu et DingTalk dans le fichier config.yml de Studio.
---

Studio avertit les membres concernés dès qu'une tâche passe en revue, qu'un agent pose une question ou qu'une validation est requise, afin que la collaboration ne reste jamais bloquée. Au-delà des rappels intégrés dans l'application, l'envoi d'e-mails, le Web Push et les canaux de bots de groupe se configurent côté serveur dans `config.yml` :

| Canal | Configuration serveur requise | Idéal pour |
| --- | --- | --- |
| Rappels intégrés | Aucune | Compteur de badge **My tasks**, alertes sonores et notifications de bureau dans le navigateur |
| E-mail | `app.publicOrigin` et `mailers` dans `config.yml` | E-mails d'invitation d'équipe et réinitialisation de mot de passe |
| Web Push | HTTPS, `app.publicOrigin` et `push` dans `config.yml` | Recevoir des rappels de tâches et de sessions même lorsque le navigateur est fermé ou le téléphone verrouillé |

Pour activer les alertes sonores, les notifications de bureau et abonner vos téléphones ou navigateurs depuis **Account settings › Notifications**, consultez [Membres et rôles](members-and-roles.md#personal-settings).

![Activer les alertes et abonner des appareils dans les préférences de notification](https://static-docs.nocobase.com/studio-en-notifications-20261111-normal-2x.webp)

<span id="invitation-email"></span>

## Configuration du service d'e-mail

L'envoi des invitations membres et des e-mails de réinitialisation de mot de passe exige de configurer à la fois l'origine externe `app.publicOrigin` (protocole, nom d'hôte et port éventuel — sans `/main`) et un service de messagerie sous `mailers` dans `config.yml`. Si `mailers` est renseigné sans `app.publicOrigin`, Studio n'envoie aucun e-mail, même si les administrateurs peuvent toujours copier manuellement les liens d'invitation depuis la fenêtre d'invitation.

### Exemple de configuration SMTP

```yaml
app:
  publicOrigin: https://studio.example.com

mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    secure: false
    auth:
      user: notifications@example.com
      pass: replace-with-smtp-password
    from: "Studio <notifications@example.com>"

auth:
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true
  passwordReset:
    enabled: true
```

- Vérifiez que `port`, le mode TLS (`secure`) et l'adresse d'expéditeur (`from`) correspondent aux exigences de votre fournisseur d'e-mails.
- En production, injectez le mot de passe SMTP via la variable d'environnement `MAILERS_SYSTEM_PASSWORD`. Consultez la [référence de configuration](../reference/config.md) pour la liste complète des surcharges par variable d'environnement.

### Exemple de configuration Resend

Pour utiliser Resend au lieu de SMTP, remplacez la section `mailers` par la configuration ci-dessous (ne mélangez pas de champs SMTP dans un mailer Resend) :

```yaml
mailers:
  default: system
  system:
    provider: resend
    apiKey: replace-with-resend-api-key
    from: "Studio <notifications@example.com>"
```

Les e-mails d'invitation et de réinitialisation de mot de passe utilisent par défaut `mailers.default`. Pour les acheminer via des mailers distincts, définissez `users.invitations.mailer` et `auth.passwordReset.mailer` dans `config.yml`.

### Appliquer et vérifier l'envoi d'e-mails

Enregistrez `config.yml`, vérifiez que l'utilisateur du conteneur dispose bien des droits de lecture dessus, puis recréez le conteneur Studio :

```bash
docker compose up -d --force-recreate studio
```

Testez les deux parcours d'envoi :

1. Ouvrez **Settings › Members & permissions › Members** et envoyez une invitation vers une boîte de test. Vérifiez que l'e-mail arrive et que son lien pointe vers la bonne URL Studio.
2. Déconnectez-vous, cliquez sur **Forgot password** sur la page de connexion, puis vérifiez que vous recevez l'e-mail de réinitialisation et pouvez définir un nouveau mot de passe.

> [!NOTE]
> Une confirmation **Submitted** dans l'interface signifie uniquement que Studio a accepté la demande — pas que le message a atteint la boîte de réception. Si aucun e-mail n'arrive, vérifiez l'autorisation de l'expéditeur, les dossiers indésirables et les journaux serveur, sans jamais partager publiquement d'extraits de journaux contenant des mots de passe ou des liens de réinitialisation.

## Configuration Web Push

Le Web Push repose sur le protocole standard VAPID afin que les membres reçoivent les rappels d'actions attendues même lorsque leur onglet de navigateur est fermé ou leur téléphone verrouillé. Deux prérequis sont indispensables :

1. **Servir Studio en HTTPS** : `app.publicOrigin` doit être une origine `https://` joignable de l'extérieur. Une adresse locale `http://` sur réseau local ne peut pas enregistrer d'abonnement push (`localhost` fonctionne uniquement pour le développement local).
2. **Configurer une clé privée VAPID persistante et une adresse de contact** : générez une clé privée P-256 de 32 octets (encodée en base64url ou sur 64 caractères hexadécimaux), définissez `push.privateKey` dans `config.yml` (ou passez `WEB_PUSH_PRIVATE_KEY`), et renseignez `push.contact` avec un e-mail d'exploitation (`mailto:`) ou une URL HTTPS.

```yaml
push:
  privateKey: replace-with-32-byte-p256-private-key
  contact: mailto:admin@example.com
  # Proxy optionnel si votre serveur en nécessite un pour joindre les passerelles push des navigateurs :
  # proxyUrl: socks5://proxy.example.com:1080
```

Sans `push.privateKey`, les membres ne peuvent pas abonner d'appareils dans leurs préférences de notification. Une fois le service activé, les navigateurs mobiles et de bureau prenant en charge l'installation sur l'écran d'accueil (PWA) affichent également le compteur d'éléments en attente sur l'icône de l'application. Chaque membre peut envoyer une notification de test depuis **Account settings › Notifications** pour valider la connectivité avec la passerelle.

> [!WARNING] Conservez votre clé privée push
> Modifier `push.privateKey` invalide tous les abonnements d'appareils existants et oblige l'ensemble des membres à se réabonner. Sauvegardez cette clé avec `secrets.keys` et ne la validez jamais dans un dépôt Git.

## Bots de groupe et autres canaux

En plus du canal intégré (`type: in-app`) et du canal e-mail (`type: email`), la section `notification.channels` de `config.yml` prend en charge les webhooks de bots de groupe Feishu (`feishu-webhook`) et DingTalk (`dingtalk-webhook`) :

```yaml
notification:
  channels:
    inbox:
      type: in-app
    # Configurer mailers ne crée pas automatiquement un canal de notification e-mail ; déclarez-le explicitement si nécessaire :
    # system-email:
    #   type: email
    #   mailer: system
    # ops-feishu:
    #   type: feishu-webhook
    #   webhookUrl: https://open.feishu.cn/open-apis/bot/v2/hook/replace-with-token
    # ops-dingtalk:
    #   type: dingtalk-webhook
    #   webhookUrl: https://oapi.dingtalk.com/robot/send?access_token=replace-with-token
```

Les alertes collaboratives intégrées de Studio s'appuient par défaut sur les rappels intégrés, l'e-mail et le Web Push. Consultez la [référence de configuration](../reference/config.md) pour le schéma complet lors de l'ajout de canaux personnalisés ou étendus.
