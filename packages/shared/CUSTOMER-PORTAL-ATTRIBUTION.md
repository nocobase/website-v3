# Customer Portal 全链路归因、人工线索回填与完整路径查看对接规范

本文档定义官网（`website-v3`）与 Customer Portal（`customer.nocobase.com`）之间的归因快照契约、人工录入线索自动回填逻辑，以及在 Customer Portal 内统一查看客户完整路径的后端聚合与前端展示设计。

官网侧代码已按本规范实现：
- 第一方归因与带时间戳浏览轨迹：`packages/shared/src/Analytics.astro`（`nb_attr` Cookie + `window.nbAttr()`）
- 微信扫码快照上报：`homepage/src/scripts/wechat-qr.js`
- 联系/伙伴页邮件点击无感注入咨询码与快照上报：`homepage/src/scripts/contact-email.js`
- 公共快照发送器：`homepage/src/scripts/consult-snapshot.js`

---

## 一、端到端闭环架构

```
访客浏览官网 / 文档（nb_attr Cookie 跨 .nocobase.com 共享，记录来源 + 里程碑 + 最近 20 步带时间戳 journey）
  ├─ 路径 A：提交联系/伙伴表单 ──► POST /api/leads/submissions（自动带 attribution 含 journey）
  ├─ 路径 B：微信扫码（未填表单）
  │    ├─ 桌面联系页展示动态码 ──► POST /api/attribution/consult-codes (stage=qr_shown，含完整 desktop journey)
  │    └─ 手机打开 /zh-CN/wechat-connect/ ──► POST /api/attribution/consult-codes (stage=qr_scanned，标记真实扫码)
  ├─ 路径 C：点击邮箱发邮件（未填表单）
  │    └─ mailto: 自动预填主题 [... [482913]] ──► POST /api/attribution/consult-codes (stage=email_clicked)
  └─ 路径 D：直接注册 / 下单
       └─ POST /api/auth/sign-up/email 自动读取 .nocobase.com 根域 nb_attr（含 tr 轨迹）与 _ga

运营人工录入线索（填 6 位 consultCode，如 482913）
  └──► 查 attribution_consult_codes 自动回填全部官网归因 + journey + ga_client_id
       └──► 后续注册、下单付款通过 consultCode / ga_client_id / email / organizationId 自动串联
            └──► 线索 / 账号 / 组织 / 订单详情页复用同一「客户旅程时间线」视图
```

---

## 二、官网侧上报的数据格式（已上线契约）

### 1. `nb_attr` Cookie 与 `window.nbAttr()` 新增字段

除原有字段（`first_source`、`first_medium`、`first_campaign`、`first_landing`、`first_version`、`first_seen`、`last_source`、`last_medium`、`visited_versions`、`milestones`、`consult_code`、`ga_client_id`）外：

- **Cookie 内新增 `tr` 字段**：紧凑数组 `[[ts, path], [ts, path, code], ...]`（最多 20 条，URL 编码超过 2800 字节时自动裁掉最旧条目，永不超 4KB Cookie 上限）。
  - `ts`：Unix 秒级时间戳（整数）。
  - `path`：规范化路径；官网为 `/zh-CN/solutions/crm`，文档站带前缀 `docs:/studio/setup/install`，V2 站带前缀 `v2:/...`。
  - `code`：省略时表示 `page_view`；高信号里程碑用两位缩写（映射见文末附录）。
- **`window.nbJourney()` 返回可读路径数组**（为兼容上线顺序与 `POST /api/leads/submissions` 既有严格校验，`window.nbAttr()` 保持原有 12 个字段不变，路径通过 `window.nbJourney()` 随 `POST /api/attribution/consult-codes` 顶层 `journey` 字段上报，并在 Cookie `nb_attr.tr` 中跨子域共享）：
  ```json
  [
    { "ts": 1798502400, "path": "/zh-CN/solutions/crm", "event": "page_view" },
    { "ts": 1798502480, "path": "/zh-CN/solutions/crm", "event": "solution_demo_open" },
    { "ts": 1798502620, "path": "/zh-CN/pricing", "event": "page_view" },
    { "ts": 1798502700, "path": "/zh-CN/contact", "event": "email_contact_click" }
  ]
  ```
- **注册接口兼容**：`POST /api/auth/sign-up/email` 读取 `nb_attr` Cookie 时，若解析到 `tr` 数组，按文末映射表还原为上述 `journey` 结构一并存入 `accountProfiles`。

### 2. 新增公开接口：`POST /api/attribution/consult-codes`

官网微信与邮件点击均使用 `fetch(..., { method: 'POST', credentials: 'omit', keepalive: true, headers: { 'Content-Type': 'application/json' } })` 上报。

- **CORS 允许来源**：`https://www.nocobase.com`、`https://nocobase.com`、`https://docs.nocobase.com`、`https://nocode.nocobase.com`、`https://nocobase.ru`（与 `POST /api/leads/submissions` 一致）。
- **请求体示例 1（桌面联系页展示微信二维码）**：
  ```json
  {
    "consult_code": "482913",
    "channel": "wechat",
    "stage": "qr_shown",
    "page_url": "https://www.nocobase.com/zh-CN/contact/",
    "attribution": { "...window.nbAttr()..." }
  }
  ```
- **请求体示例 2（手机扫码打开 `/zh-CN/wechat-connect/`）**：
  ```json
  {
    "consult_code": "482913",
    "channel": "wechat",
    "stage": "qr_scanned",
    "device_mode": "mobile_btn",
    "page_url": "https://www.nocobase.com/zh-CN/wechat-connect/?c=482913&...",
    "attribution": {
      "first_source": "google",
      "first_medium": "organic",
      "first_version": "v3",
      "first_landing": "/zh-CN/pricing/",
      "milestones": ["er", "so", "ws"],
      "consult_code": "482913",
      "ga_client_id": "123456789.987654321"
    }
  }
  ```
  > 注意：跨设备（桌面展示码 → 手机扫码）时，`qr_scanned` 刻意**不传** `journey`、`first_campaign`、`first_seen`、`visited_versions`，避免覆盖桌面端 `qr_shown` 已写入的完整路径；同设备（手机点击「添加顾问微信」）则会携带完整字段。
- **请求体示例 3（联系页 / 伙伴页点击 `mailto:`）**：
  ```json
  {
    "consult_code": "482913",
    "channel": "email",
    "stage": "email_clicked",
    "email_to": "hello@nocobase.com",
    "page_url": "https://www.nocobase.com/contact/",
    "attribution": { "...window.nbAttr()..." }
  }
  ```
  此时用户邮件客户端的主题已被无感预填为 `NocoBase Inquiry [482913]`（中文页为 `NocoBase 商业咨询 [482913]`，伙伴页为 `NocoBase Partner Inquiry [482913]`），用户无需手动复制任何验证码。
- **响应与限流**：
  - 校验 `consult_code` 为 6 位纯数字（`/^\d{6}$/`，兼容历史 `NB-\d{4}`），`channel` ∈ `['wechat', 'email', 'form']`，`stage` ∈ `['qr_shown', 'qr_scanned', 'email_clicked', 'form_submitted']`。
  - 成功返回 `204 No Content`（或 `200 { ok: true }`）；按 IP 做温和限流（如 60 次/分钟）。

---

## 三、Customer Portal 数据表与 Upsert 合并规则

### 1. 新增表 `attribution_consult_codes`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | UUID / BigInt PK | 主键 |
| `consult_code` | `varchar(6)` UNIQUE | 6 位数字咨询码，唯一索引 |
| `channel` | `varchar(16)` | 首次触发渠道（`wechat` / `email`） |
| `stages` | `jsonb` (`string[]`) | 已到达阶段集合（如 `["qr_shown", "qr_scanned"]`） |
| `email_to` | `varchar(120)` NULL | 点击的目标邮箱（`hello@nocobase.com` / `partner@nocobase.com`） |
| `device_mode` | `varchar(32)` NULL | 如 `mobile_btn` |
| `page_url` | `text` NULL | 触发页 URL |
| `first_source` | `varchar(64)` | 首次来源 |
| `first_medium` | `varchar(48)` | 首次媒介 |
| `first_campaign` | `varchar(64)` NULL | 首次活动 |
| `first_landing` | `varchar(120)` | 首次着陆页 |
| `first_version` | `varchar(16)` | 首次版本（`v2` / `v3`） |
| `first_seen` | `varchar(16)` NULL | 首次到访日期（`YYYY-MM-DD`） |
| `last_source` | `varchar(64)` NULL | 最近来源 |
| `last_medium` | `varchar(48)` NULL | 最近媒介 |
| `visited_versions` | `jsonb` (`string[]`) | 访问过的站点版本 |
| `milestones` | `jsonb` (`string[]`) | 里程碑缩写去重集合 |
| `journey` | `jsonb` (`Array<{ts,path,event}>`) | 站内带时间戳路径（最多 20 条） |
| `ga_client_id` | `varchar(64)` NULL | 原始桌面/浏览器 `_ga` Client ID（建索引） |
| `qr_shown_at` | `timestamptz` NULL | 桌面展示二维码时间 |
| `scanned_at` | `timestamptz` NULL | 微信实际扫码落地时间 |
| `email_clicked_at` | `timestamptz` NULL | 点击邮箱发信时间 |
| `linked_lead_id` | UUID NULL | 已关联的线索 ID（建索引） |
| `created_at` / `updated_at` | `timestamptz` | 记录时间 |

### 2. Upsert 合并规则（按 `consult_code`）

收到同一 `consult_code` 的多次上报时，执行**非空增量合并**：
1. `stages`：数组去重并集；按 `stage` 写入对应时间戳（`qr_shown_at` / `scanned_at` / `email_clicked_at`，首次写入后不覆盖）。
2. `first_source` / `first_medium` / `first_landing` / `first_version` / `first_campaign` / `first_seen` / `ga_client_id`：已有非空有效值（非空串且非 `(direct)`/`(none)`）时保留原值，缺失时用新值补齐。
3. `milestones`、`visited_versions`：数组去重并集。
4. `journey`：若新请求携带非空 `journey`，则按 `(ts, path, event)` 去重合并并按 `ts` 升序保留最近 20 条；若新请求未传 `journey`（如跨设备手机扫码），**严禁清空库里已有的桌面端 `journey`**。
5. **数据清理定时任务**：
   - `linked_lead_id IS NULL` 且仅含 `qr_shown`（未扫码未点邮件）的记录：保留 **30 天** 后清理。
   - `linked_lead_id IS NULL` 且含 `qr_scanned` 或 `email_clicked` 的记录：保留 **180 天** 后清理。
   - 已绑定线索（`linked_lead_id IS NOT NULL`）的记录永久保留。

### 3. 现有表增量字段

在 `leads`、`partnerApplications`、`partnerServiceRequests`、`accountProfiles` 中补充 `journey`（`jsonb`，默认 `[]`），保存表单/快照/注册 Cookie 中的 `journey` 数组；并在 `leads` 上确保 `consult_code` 与 `ga_client_id` 均有索引。

---

## 四、人工录入线索与邮箱注册兜底逻辑

### 1. 人工录入 / 编辑线索绑定咨询码

- **预览接口**：`GET /api/admin/attribution/consult-codes/:code`
  - 运营在「新建/编辑线索」表单输入 6 位 `consultCode` 后失焦查询，即时回显匹配到的来源摘要（如 `Google / organic · /zh-CN/solutions/crm · 微信扫码`），减少输错。
- **保存回填**：
  - 线索保存时若 `consultCode` 非空，自动查 `attribution_consult_codes`：
    1. 将快照中的 `first_source`、`first_medium`、`first_campaign`、`first_landing`、`first_version`、`first_seen`、`last_source`、`last_medium`、`visited_versions`、`milestones`、`journey`、`ga_client_id` 回填到该 `lead`（不覆盖人工已显式填写的业务字段）。
    2. 将快照表的 `linked_lead_id` 更新为该 `lead.id`。
    3. （可选）通过 GA4 Measurement Protocol 补发一条 `lead_confirmed` 事件（携带 `consult_code`、`lead_channel` 和还原出的 `ga_client_id`），把线下微信/邮件确认线索同步闭环回 GA4。

### 2. 直接手抄邮箱发信（无咨询码）的自动兜底

如果客户手动复制 `hello@nocobase.com` 发邮件且未带 `[482913]`，运营人工录入线索时只需正常填客户 `email`：
- 当该客户后续使用**同一邮箱**在 `customer.nocobase.com` 注册账号（`POST /api/auth/sign-up/email`）时，后端从 `.nocobase.com` Cookie 读到 `nb_attr`（含 `tr` 轨迹）和 `_ga` 写入 `accountProfiles`；
- 同时按 `lower(email)` 查找是否已有尚无归因的人工 `lead`，若命中则自动把 `accountProfile` 的归因关联/反哺到该线索，打通后续 `onOrderPaid` 的成单归因。

---

## 五、Customer Portal 查看「完整路径」统一方案

### 1. 后端统一聚合接口

新增只读管理接口，供**线索详情、客户/账号详情、组织详情、订单详情** 4 个页面复用：

```
GET /api/admin/attribution/journey?leadId=... | accountId=... | organizationId=... | orderId=...
```

**身份串联顺序（Identity Stitching）**：
1. 根据入口参数定位主体，收集其已有的 `consult_code`、`ga_client_id`、`email`、`phone`、`organizationId`、`accountId`。
2. 跨表拉取所有关联实体：
   - `attribution_consult_codes`（按 `consult_code` 或 `linked_lead_id` 或 `ga_client_id`）
   - `leads` / `partnerApplications` / `partnerServiceRequests`（按 `id` / `consult_code` / `email` / `organizationId`）
   - `accountProfiles`（按 `userId` / `email` / `organizationId` / `ga_client_id`）
   - `orders`（按 `organizationId`，取下单与首次支付记录）
3. 合并生成统一响应：
   ```json
   {
     "summary": {
       "first_source": "google",
       "first_medium": "organic",
       "first_campaign": "",
       "first_landing": "/zh-CN/solutions/crm",
       "first_version": "v3",
       "first_seen": "2026-12-20",
       "last_source": "google",
       "last_medium": "organic",
       "visited_versions": ["v2", "v3"],
       "milestones": ["er", "vc", "so", "ws"],
       "consult_code": "482913",
       "ga_client_id": "123456789.987654321",
       "conversion_days": 8,
       "paid_amount": 1600,
       "paid_currency": "USD"
     },
     "timeline": [
       { "ts": 1797732120, "source": "website", "type": "page_view", "label": "访问页面", "detail": "/zh-CN/solutions/crm" },
       { "ts": 1797732480, "source": "website", "type": "solution_demo_open", "label": "打开方案在线 Demo", "detail": "/zh-CN/solutions/crm" },
       { "ts": 1797914040, "source": "snapshot", "type": "qr_scanned", "label": "微信扫码获取咨询码", "detail": "咨询码 482913" },
       { "ts": 1797915000, "source": "portal", "type": "lead_created", "label": "运营手动录入线索（微信）", "detail": "Lead #1024" },
       { "ts": 1798162800, "source": "portal", "type": "account_signup", "label": "注册 Customer Portal", "detail": "alice@example.com" },
       { "ts": 1798446000, "source": "portal", "type": "order_paid", "label": "完成商业订单支付", "detail": "ORD-20261228-01 ($1,600)" }
     ]
   }
   ```

### 2. 前端统一「来源与完整路径」组件

在线索详情、账号详情、组织详情、订单详情中挂载同一个 `<CustomerJourneyCard />` 组件：
- **顶部归因摘要卡**：首次来源/媒介/着陆页、首次到访日期、跨版本标签（如 `V2 → V3`）、成交周期（天）、已达成里程碑标签、`consult_code` 与 `ga_client_id`（均附一键复制）。
- **中部端到端时间线**：按时间升序展示「官网关键路径（第一方 `journey`，0 延迟）→ 微信扫码 / 邮件点击 → 线索提交或人工录入 → 注册账号 → 订单支付」。
- **底部 GA4 深度下钻入口（按需）**：
  - 短期：提供「复制咨询码 / Client ID + 打开 GA4 Explore」外链，方便查单人文档搜索词（`doc_search`）或全部原始页面流。
  - 进阶（可选）：在 GA4 开启 **BigQuery Export** 后，后端新增 `GET /api/admin/attribution/ga4-events?clientId=...&consultCode=...` 按 `user_pseudo_id` / `consult_code` 查 BigQuery，前端点击「展开 GA4 原始事件流」按需加载。

---

## 附录：事件与里程碑代码映射表

| 代码 | 规范事件名 | 建议中文展示文案 | 记入 `milestones` | 记入 `journey` |
| --- | --- | --- | :---: | :---: |
| *(省略)* | `page_view` | 访问页面 | - | ✓ |
| `er` | `engaged_read` | 深度阅读 | ✓ | - |
| `vp` | `video_play` | 播放首页主视频 | ✓ | - |
| `vm` | `video_milestone` | 观看主视频过半 | ✓ | - |
| `vc` | `video_complete` | 看完首页主视频 | ✓ | ✓ |
| `sp` | `solution_video_play` | 播放方案视频 | ✓ | - |
| `sm` | `solution_video_milestone` | 观看方案视频过半 | ✓ | - |
| `sc` | `solution_video_complete` | 看完方案视频 | ✓ | ✓ |
| `ct` | `cta_click` | 点击核心 CTA | ✓ | - |
| `dm` | `demo_launch` | 启动 V2 在线 Demo | ✓ | ✓ |
| `st` | `solution_demo_try` | 方案页点击在线体验 | ✓ | ✓ |
| `so` | `solution_demo_open` | 打开 V3 方案在线 Demo | ✓ | ✓ |
| `qs` | `quickstart_open` | 打开快速安装弹窗 | ✓ | ✓ |
| `ic` | `install_cmd_copy` | 复制安装命令 | ✓ | ✓ |
| `dc` | `doc_code_copy` | 复制文档代码 | ✓ | ✓ |
| `da` | `doc_ask_submit` | 使用文档 AI 提问 | ✓ | ✓ |
| `wo` | `wechat_qr_open` | 展开微信咨询码 | ✓ | ✓ |
| `ws` | `wechat_qr_scan` | 微信扫码进入咨询页 | ✓ | ✓ |
| `ec` | `email_contact_click` | 点击商业咨询邮箱 | ✓ | ✓ |
| `ld` | `lead_submit_success` | 提交官网咨询表单 | ✓ | ✓ |
| `pa` | `partner_apply_success` | 提交伙伴申请表单 | ✓ | ✓ |
