// Copy and illustration plan for features/authentication. See ./README.md for the shape.
export default {
  lead: [
    '完整的用户认证与账号安全体系，覆盖密码、企业 SSO、LDAP、通行密钥和 API 密钥。',
    'Complete user authentication for business software, from passwords and enterprise SSO to LDAP, passkeys, and API keys.',
  ],
  hero: ['authmethods'],
  specs: [
    ['user-plus', ['用户与邀请', 'Users and invitations'], ['按邮箱批量邀请成员，统一管理账号与会话。', 'Invite members in batches by email and manage accounts and sessions.']],
    ['key-round', ['账号密码', 'Password sign-in'], ['内置密码规则、自助注册与邮件找回。', 'Configurable password rules, self-registration, and email recovery.']],
    ['building-2', ['企业 SSO 与社交登录', 'SSO and social login'], ['支持 OIDC，内置飞书、钉钉、企业微信等预设。', 'OIDC support with presets for Google, GitHub, Microsoft, and enterprise IdPs.']],
    ['network', ['LDAP / Active Directory', 'LDAP / Active Directory'], ['对接企业目录并映射角色，支持后台实测连接。', 'Connect your corporate directory, map groups to roles, and test inline.']],
    ['smartphone', ['两步验证', 'Two-factor auth'], ['支持主流验证器应用，提供一次性备用码。', 'TOTP authenticator apps with one-time backup codes.']],
    ['fingerprint', ['通行密钥', 'Passkeys'], ['支持指纹、面容和硬件安全密钥登录。', 'WebAuthn sign-in with fingerprint, face ID, or security keys.']],
    ['terminal', ['CLI 设备登录', 'CLI device login'], ['终端发起授权，在浏览器中确认登录。', 'OAuth device flow for terminals, approved in the browser.']],
    ['key', ['系统与个人 API 密钥', 'System and personal API keys'], ['个人密钥不越过本人权限，系统密钥用于长期集成。', 'Personal keys stay within user rights; system keys run durable integrations.']],
    ['shield-check', ['敏感操作二次验证', 'Step-up verification'], ['导出、停用等高危操作前要求再次验证。', 'Require fresh verification before exports, deletions, or risky actions.']],
  ],
  sections: [
    {
      heading: ['直接对接公司现有账号', 'Connect your existing company directory'],
      body: [
        '按向导接入飞书、钉钉、企业微信或任意 OIDC 服务商，也可以对接 LDAP / Active Directory，将目录组直接映射为系统角色。',
        'Connect Okta, Microsoft Entra ID, or any OIDC provider through a guided setup, or sync Active Directory over LDAP with groups mapped directly to roles.',
      ],
      views: ['authsso', 'authldap'],
    },
    {
      heading: ['账号与会话管理', 'User and session management'],
      body: [
        '管理员可以随时停用离职账号、强制撤销会话；成员也能在个人设置里查看已登录设备，远程退出丢失的手机或电脑。',
        'Admins can disable accounts and revoke active sessions immediately. Members can also view their signed-in devices and sign out a lost laptop or phone themselves.',
      ],
      views: ['authusers', 'authdevices'],
    },
    {
      heading: ['API 密钥与命令行登录', 'API keys and CLI sign-in'],
      body: [
        '个人密钥只能从本人已有权限中勾选，不会越权；ERP 同步等长期集成使用独立的系统密钥，人员离职也不中断。命令行工具支持浏览器确认的设备登录。',
        'Personal keys only grant a subset of what the user already holds. Long-running integrations like ERP sync use system keys that keep working if someone leaves, and CLI tools sign in via browser-approved device flow.',
      ],
      views: ['authkeys', 'authcli'],
    },
    {
      heading: ['敏感操作二次验证', 'Step-up verification for sensitive actions'],
      body: [
        '导出客户名单、停用租户等高危操作，可要求先通过短信验证码或通行密钥确认。每次验证仅对当前这一次操作生效。',
        'Require an SMS code or passkey check before sensitive actions like exporting customer data or disabling a tenant. Each check applies to that single action only.',
      ],
      views: ['authverify'],
    },
  ],
  agent: {
    body: [
      'Coding Agent 读取认证插件的 Skill，按标准方式接入登录和二次验证，所有密钥都通过环境变量管理。',
      'Your coding agent reads the authentication skills to wire up sign-in and step-up checks the standard way, keeping all secrets in environment variables.',
    ],
    prompt: [
      '让大家用公司的 AD 账号登录，Sales-East 组的人自动分配销售代表角色。导出客户名单前需要短信二次验证。',
      'Let everyone sign in with Active Directory and assign the Sales-East group to the Sales Rep role. Require an SMS code before anyone exports the customer list.',
    ],
    lines: [
      ['skill', 'nocobase-app-plugin-auth-ldap'],
      ['run', 'pnpm nocobase plugin register auth-ldap'],
      ['edit', 'server/config/auth.ts  ldap(runtime)'],
      ['edit', 'server/config/index.ts  defineLdapConfig()'],
      ['skill', 'nocobase-app-plugin-verification'],
      ['edit', 'server/customers.ts  registerStepUpPurpose(\'customers.export\')'],
      ['ok', ['config check 通过；LDAP 测试连接 7 步全部通过', 'config check passed; all 7 LDAP connection steps passed']],
    ],
  },
  related: ['permissions', 'organization', 'multi-app'],
  manual: [
    ['foundation/authentication', '身份认证', 'Authentication'],
    ['foundation/users', '用户', 'Users'],
    ['foundation/api-keys', 'API 密钥', 'API keys'],
  ],
};
