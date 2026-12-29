# GA4 后台配置、全链路归因与分层事件验收清单（`G-237XXSVYHE`）

本文档对应以下三处生产埋点代码，共用同一个 GA4 媒体资源（`G-237XXSVYHE`）、同一根域第一方归因 Cookie（`nb_attr`，`domain=.nocobase.com`，90 天有效）与跨子域 GA4 Cookie（`cookie_domain: 'nocobase.com'`）：

- 官网 V3：`website-v3/packages/shared/src/Analytics.astro` + `homepage/src/scripts/*`
- 文档站 V3：`website-v3/packages/shared/src/Analytics.astro` + `doc/src/scripts/*`
- 旧版 V2 站点：`website/src/components/GoogleAnalytics.astro`（已补齐同口径 `nb_attr`、`engaged_read` 与 `cta_click`）

> **重要提醒**：GA4 的 **自定义维度（Custom Dimensions）不回溯历史数据**，只从后台注册生效之后开始记录。建议上线埋点后第一时间完成以下配置。

---

## 一、四层递进事件体系（每层满足任意一项即达成，OR 去重会话）

| 层级 | 事件名（`eventName`） | 触发位置 | 携带的关键参数 | 业务含义 |
| --- | --- | --- | --- | --- |
| **L1 深度关注** | `engaged_read` | V3 官网/文档 & V2 站 | `read_sec`, `max_scroll` | 前台真实停留（官网/V2 ≥30s、文档 ≥45s）且滚动 ≥50%，每页一次 |
| **L1 深度关注** | `video_play` | 官网首页主视频 | `video_src` | 开始观看首页品牌宣传片（主视频） |
| **L1 深度关注** | `video_milestone` | 官网首页主视频 | `video_src`, `percent` (`50`) | 首页主视频观看到一半（50%） |
| **L1 深度关注** | `video_complete` | 官网首页主视频 | `video_src` | 完整看完首页主视频 |
| **L1 深度关注** | `solution_video_play` | Solution 方案详情页视频 | `solution_app`, `video_src` | 开始观看方案介绍视频（CRM/ITAM/Support/Reach），与首页主视频独立 |
| **L1 深度关注** | `solution_video_milestone` | Solution 方案详情页视频 | `solution_app`, `video_src`, `percent` (`50`) | 方案介绍视频观看到一半（50%） |
| **L1 深度关注** | `solution_video_complete` | Solution 方案详情页视频 | `solution_app`, `video_src` | 完整看完方案介绍视频 |
| **L1 深度关注** | `wechat_official_open` | 中文站页脚公众号图标 | `placement` | 查看微信公众号二维码 |
| **L2 主动评估** | `cta_click` | V3 & V2 关键 CTA | `cta_id` (`github`/`demo`/`pricing`/`contact`/`partner`/`customer_portal`) | 点击核心行动入口 |
| **L2 主动评估** | `quickstart_open` | 官网 Quickstart 弹窗 | `modal_id` | 打开快速开始安装引导 |
| **L2 主动评估** | `wechat_qr_open` | 中文联系页点击模糊二维码 | `consult_code`, `device_mode` | 展开微信商业咨询二维码 |
| **L2 主动评估** | `wechat_code_copy` | 扫码落地页 | `consult_code`, `placement` | 复制 6 位数字专属咨询码（如 `482913`） |
| **L2 主动评估** | `doc_search` / `doc_search_select` | 文档站搜索 | `search_term`, `result_count`, `zero_results`, `result_url` | 文档检索与内容缺口 |
| **L2 主动评估** | `doc_ask_submit` / `doc_ask_citation_click` | 文档站 AI 助手 | `is_followup`, `has_quote`, `citation_href` | 文档 AI 问答与引用点击 |
| **L2 主动评估** | `doc_ai_action` | 文档页 AI 快捷操作 | `action` (`copy_md`/`copy_md_link`/`open_chatgpt`/`open_claude`) | 用 AI 工具阅读文档 |
| **L3 动手采用** | `solution_demo_try` | Solution 方案页 `Try It Online` | `solution_app`, `demo_url`, `demo_label` | 在方案详情页点击在线体验（滚动加载内嵌 Demo 或移动端打开） |
| **L3 动手采用** | `solution_demo_open` | `solutions*.nocobase.com` 链接 | `solution_app`, `demo_url`, `demo_label` | 新窗口打开 V3 方案在线 Demo（方案页、总览页、文档、博客） |
| **L3 动手采用** | `demo_launch` | V2 在线 Demo 入口（`demo*.nocobase.com`） | `demo_url`, `demo_label` | 启动 V2 在线 Demo 体验 |
| **L3 动手采用** | `install_cmd_copy` | 官网 Quickstart | `target_id` | 复制安装/部署命令 |
| **L3 动手采用** | `doc_code_copy` | 文档站代码块 | `code_lang` | 复制文档代码/命令 |
| **L4 商业转化** | `lead_submit_success` | 官网联系/咨询表单 | `form_lang`, `consult_code`, `milestones_count` | 提交商业咨询线索成功 |
| **L4 商业转化** | `partner_apply_success` | 官网伙伴申请表单 | `form_type`, `form_lang`, `country_code`, `consult_code` | 提交伙伴申请成功 |
| **L4 商业转化** | `wechat_qr_scan` | 手机扫码打开 `/zh-CN/wechat-connect/` | `consult_code`, `orig_source`, `orig_medium`, `orig_version`, `orig_landing`, `orig_milestones`, `orig_client_id` | 确认手机真实扫了微信咨询码（精确绑定桌面端来路与 V2/V3 版本，并同步上报归因快照到 Customer Portal） |
| **L4 商业转化** | `email_contact_click` | 联系页/伙伴页点击 `mailto:` 商业邮箱 | `consult_code`, `email_to` | 点击商业邮箱发信（无感预填邮件主题 `[6位码]`，并同步上报归因快照到 Customer Portal） |
| **L4 商业转化** | `customer_signup` / `commercial_order_paid` | Customer Portal（后端回传预留） | `site_version`, `first_version`, `first_source`, `consult_code` | 商业门户注册与付费成单 |
| **异常与摩擦** | `lead_submit_error` / `partner_apply_error` | 表单提交失败 | `form_type`, `form_lang`, `reason` | 商机表单故障监控 |

> 所有事件同时自动附带全局上下文：`site_app`、`site_version`（`v3`/`v2`）、`first_version`（首次进入版本）、`first_source`、`first_medium`、`page_lang`、`site_section`、`client_env`。

---

## 二、GA4 后台必配项 1：关键事件（Key Events）

路径：**GA4 管理（Admin） → 数据显示（Data display） → 事件（Events）**

1. **已上报的事件（在 `Recent events` 页签直接点亮左侧 ☆ 星标）**：
   - `install_cmd_copy`（复制安装命令）
   - `doc_code_copy`（复制文档代码）
   - `video_complete`（完整看完品牌主视频）
   - 点亮星标后，点击该行右侧 `⋮` → **Change counting method（更改计数方式）** → 选 **Once per session（每次会话一次）**。
2. **尚未触发的新事件（切换到 `Key events` 页签 → 点右上角 `New key event` 提前建好）**：
   - `lead_submit_success`（提交咨询线索）
   - `partner_apply_success`（提交伙伴申请）
   - `wechat_qr_scan`（中文站微信真实扫码进入咨询页）
   - `email_contact_click`（联系/伙伴页点击商业咨询邮箱）
   - `demo_launch`（启动 V2/V3 在线 Demo）
   - `customer_signup`（Customer Portal 新注册商业客户）
   - `commercial_order_paid`（Customer Portal 商业订单完成支付）
   - 同样将计数方式全部设为 **Once per session**。
3. **确认关闭所有自动/噪音事件**：
   - 检查 `Key events` 页签，确认没有点亮 `page_view`、`session_start`、`first_visit`、`user_engagement`、`scroll`、`click` 以及 **`ads_conversion_PAGE_VIEW_1`**（避免广告页浏览稀释真实转化率）。

---

## 三、GA4 后台必配项 2：自定义维度（Custom Dimensions）

路径：**GA4 管理 → 数据显示 → 自定义定义 → 创建自定义维度**

### 1. 事件范围（Scope = Event）

| 维度名称 | 事件参数（Event parameter） | 用途 |
| --- | --- | --- |
| `CTA ID` | `cta_id` | 拆解 `cta_click`（`demo`/`github`/`pricing`/`contact`/`partner`/`customer_portal`） |
| `Site App` | `site_app` | 区分 `homepage`、`docs`、`legacy_v2` |
| `Site Version` | `site_version` | 当前触发版本（`v3` / `v2`） |
| `First Version` | `first_version` | 访客首次触达的版本（识别 V2→V3 跨版本转化） |
| `First Source` | `first_source` | 访客首次来源（跨多天/多跳转不丢失） |
| `Site Section` | `site_section` | 站点栏目 |
| `Page Language` | `page_lang` | 页面语言 |
| `Client Env` | `client_env` | `standard` / `automated` |
| `Zero Results` | `zero_results` | 文档零结果搜索 |
| `Doc AI Action` | `action` | 文档 AI 快捷动作 |
| `Error Reason` | `reason` | 表单失败原因 |
| `Video Percent` | `percent` | 主视频观看节点（`50`） |
| `Consult Code` | `consult_code` | 微信/邮件/表单 6 位数字专属咨询码（如 `482913`） |
| `Email To` | `email_to` | 邮件咨询点击的目标邮箱（`hello@nocobase.com` / `partner@nocobase.com`） |
| `Orig Source` | `orig_source` | 微信扫码页还原的桌面端首次来源 |
| `Orig Version` | `orig_version` | 微信扫码页还原的桌面端首次版本（`v2`/`v3`） |

### 2. 用户范围（Scope = User）
- `client_env`、`site_version`、`first_version`

---

## 四、Customer Portal（`customer.nocobase.com`）全链路对接

Customer Portal 已完成表单/注册/订单基础归因与 GA4 Measurement Protocol 回传，详见完整对接规范 [CUSTOMER-PORTAL-ATTRIBUTION.md](./CUSTOMER-PORTAL-ATTRIBUTION.md)：

1. **官网线索 / 伙伴申请 / 找伙伴表单（`POST /api/leads/submissions`）**：前端自动附带 `attribution: window.nbAttr()`（现已包含带时间戳的 20 步站内路径 `journey`），后端落库到 `leads`、`partnerApplications`、`partnerServiceRequests`；`leads.consultCode` 建了索引并接入销售线索搜索（可直接搜 `482913` 找到微信加好友前的完整官网来路）。
2. **微信扫码 / 邮件点击快照（`POST /api/attribution/consult-codes`，官网已上报，待 Portal 落库）**：未提交 Contact 表单但扫码加微信或点击 `mailto:` 发邮件的访客，官网已自动按 6 位 `consult_code` 上报完整归因快照；运营在 Portal 人工录入线索时填 6 位码即可自动回填完整来路与 `journey`。
3. **客户注册（`POST /api/auth/sign-up/email`）**：自动读取同根域 `.nocobase.com` 的 `nb_attr`（现含 `tr` 紧凑路径）和 `_ga` Cookie 写入 `accountProfiles`，并通过 GA4 Measurement Protocol 回传 `customer_signup`。
4. **商业订单支付成功（`onOrderPaid`）**：自动关联该组织的线索或管理员注册归因，按首次支付事件幂等（退款/冲正重付不重复统计），通过 GA4 Measurement Protocol 回传 `commercial_order_paid`（含 `transaction_id`、`value`、`currency`、`first_version`、`first_source`、`consult_code` 与原始 `_ga` `client_id`）。

### 生产环境上线前需配置 1 个环境变量

在 GA4 后台：**管理（Admin） → 数据流（Data streams） → 点击 `website` 数据流 → Measurement Protocol API secrets → Create**，复制生成的 Secret，在 Customer Portal 生产环境配置：

```bash
GA4_API_SECRET=<刚创建的 secret>
# GA4_MEASUREMENT_ID 默认已是 G-237XXSVYHE，无需重复配置
```
