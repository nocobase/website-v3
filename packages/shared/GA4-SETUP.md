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
| **L1 深度关注** | `video_play` | 官网主视频 | `video_src` | 开始观看品牌/演示主视频 |
| **L1 深度关注** | `video_milestone` | 官网主视频 | `video_src`, `percent` (`50`) | 主视频观看到一半（50%） |
| **L1 深度关注** | `video_complete` | 官网主视频 | `video_src` | 完整看完主视频 |
| **L1 深度关注** | `wechat_official_open` | 中文站页脚公众号图标 | `placement` | 查看微信公众号二维码 |
| **L2 主动评估** | `cta_click` | V3 & V2 关键 CTA | `cta_id` (`github`/`demo`/`pricing`/`contact`/`partner`/`customer_portal`) | 点击核心行动入口 |
| **L2 主动评估** | `quickstart_open` | 官网 Quickstart 弹窗 | `modal_id` | 打开快速开始安装引导 |
| **L2 主动评估** | `wechat_qr_open` | 中文联系页点击模糊二维码 | `consult_code`, `device_mode` | 展开微信商业咨询二维码 |
| **L2 主动评估** | `wechat_code_copy` | 联系页或扫码落地页 | `consult_code`, `placement` | 复制专属咨询码（如 `NB-4829`） |
| **L2 主动评估** | `doc_search` / `doc_search_select` | 文档站搜索 | `search_term`, `result_count`, `zero_results`, `result_url` | 文档检索与内容缺口 |
| **L2 主动评估** | `doc_ask_submit` / `doc_ask_citation_click` | 文档站 AI 助手 | `is_followup`, `has_quote`, `citation_href` | 文档 AI 问答与引用点击 |
| **L2 主动评估** | `doc_ai_action` | 文档页 AI 快捷操作 | `action` (`copy_md`/`copy_md_link`/`open_chatgpt`/`open_claude`) | 用 AI 工具阅读文档 |
| **L3 动手采用** | `install_cmd_copy` | 官网 Quickstart | `target_id` | 复制安装/部署命令 |
| **L3 动手采用** | `doc_code_copy` | 文档站代码块 | `code_lang` | 复制文档代码/命令 |
| **L4 商业转化** | `lead_submit_success` | 官网联系/咨询表单 | `form_lang`, `consult_code`, `milestones_count` | 提交商业咨询线索成功 |
| **L4 商业转化** | `partner_apply_success` | 官网伙伴申请表单 | `form_type`, `form_lang`, `country_code`, `consult_code` | 提交伙伴申请成功 |
| **L4 商业转化** | `wechat_qr_scan` | 手机扫码打开 `/cn/wechat-connect` | `consult_code`, `orig_source`, `orig_medium`, `orig_version`, `orig_landing`, `orig_milestones`, `orig_client_id` | 确认手机真实扫了微信咨询码（精确绑定桌面端来路与 V2/V3 版本） |
| **L4 商业转化** | `customer_signup` / `commercial_order_paid` | Customer Portal（后端回传预留） | `site_version`, `first_version`, `first_source`, `consult_code` | 商业门户注册与付费成单 |
| **异常与摩擦** | `lead_submit_error` / `partner_apply_error` | 表单提交失败 | `form_type`, `form_lang`, `reason` | 商机表单故障监控 |

> 所有事件同时自动附带全局上下文：`site_app`、`site_version`（`v3`/`v2`）、`first_version`（首次进入版本）、`first_source`、`first_medium`、`page_lang`、`site_section`、`client_env`。

---

## 二、GA4 后台必配项 1：关键事件（Key Events）

路径：**GA4 管理（Admin） → 数据显示（Data display） → 关键事件（Key events）**

1. **开启 6 个里程碑事件**（计数方式均选 **Once per session**）：
   - `lead_submit_success`（提交咨询线索）
   - `partner_apply_success`（提交伙伴申请）
   - `wechat_qr_scan`（中文站微信真实扫码进入咨询页）
   - `install_cmd_copy`（复制安装命令）
   - `doc_code_copy`（复制文档代码）
   - `video_complete`（完整看完品牌主视频）
2. **确认关闭所有自动事件**：`page_view`、`session_start`、`first_visit`、`user_engagement`、`scroll`、`click`。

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
| `Consult Code` | `consult_code` | 微信/表单 4 位专属咨询码（如 `NB-4829`） |
| `Orig Source` | `orig_source` | 微信扫码页还原的桌面端首次来源 |
| `Orig Version` | `orig_version` | 微信扫码页还原的桌面端首次版本（`v2`/`v3`） |

### 2. 用户范围（Scope = User）
- `client_env`、`site_version`、`first_version`

---

## 四、Customer Portal（`customer.nocobase.com`）全链路对接契约

因为 `customer.nocobase.com` 与官网/文档站共享根域 `.nocobase.com`，无需任何跨域跳转即可直接读取同一份第一方 Cookie `nb_attr`（URL-encoded JSON）：

```json
{
  "fs": "chatgpt.com",
  "fm": "referral",
  "fc": "",
  "fl": "/cn/blog/...",
  "fv": "v3",
  "ft": "2026-12-27",
  "ls": "google",
  "lm": "organic",
  "vs": ["v2", "v3"],
  "ms": ["er", "vc", "ic", "wo"],
  "cc": "4829"
}
```

建议 Customer Portal 侧后续做 2 件很小的改动即可彻底打通付费成单归因：
1. **账号注册 / 线索提交 / 订单创建时**：读取请求头 `Cookie` 里的 `nb_attr` 和 `_ga`（取后两段作为 `ga_client_id`），保存到客户/订单表的归因字段；销售在微信通过好友后，也可把客户验证信息里的 `NB-4829` 关联到该客户。
2. **商业订单支付成功时**：用保存的 `ga_client_id` 调 GA4 Measurement Protocol 回传 `commercial_order_paid`（参数带 `site_version`、`first_version`、`first_source`、`consult_code`、`value`、`currency`），NocoReach 的「事件」页与 V2/V3 对比会自动将其纳入 L4 商业转化与渠道归因。
