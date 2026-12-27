# GA4 后台配置与分层事件验收清单（`G-237XXSVYHE`）

本文档对应以下三处生产埋点代码，全部共用同一个 GA4 媒体资源（`G-237XXSVYHE`）与跨子域 Cookie（`cookie_domain: 'nocobase.com'`）：

- 官网 V3：`website-v3/packages/shared/src/Analytics.astro` + `homepage/src/scripts/*`
- 文档站 V3：`website-v3/packages/shared/src/Analytics.astro` + `doc/src/scripts/*`
- 旧版 V2 站点：`website/src/components/GoogleAnalytics.astro`

> **重要提醒**：GA4 的 **自定义维度（Custom Dimensions）不回溯历史数据**，只从后台注册生效之后开始记录。建议上线埋点后第一时间完成以下配置，以便 GA4 与 NocoReach 的「事件」页面能够按参数切片分析。

---

## 一、四层递进事件体系（每层满足任意一项即达成，OR 关系）

NocoBase 的访客旅程是渐进式的，因此事件按 **深度关注 → 主动评估 → 动手采用 → 商业转化** 四层追踪（另加异常摩擦监控）。在 NocoReach 漏斗中，每一层按 **GA4 去重会话数（触发该层任意一个事件即计 1 次会话）** 计算转化率，各层互不淹没：

| 层级 | 事件名（`eventName`） | 触发位置 | 携带的关键参数 | 业务含义 |
| --- | --- | --- | --- | --- |
| **L1 深度关注** | `engaged_read` | 官网与文档站通用 | `read_sec`, `max_scroll` | 前台真实停留（官网 ≥30s / 文档 ≥45s）且滚动 ≥50%，每页一次 |
| **L1 深度关注** | `video_play` | 官网主视频 | `video_src` | 开始观看品牌/演示主视频 |
| **L1 深度关注** | `video_milestone` | 官网主视频 | `video_src`, `percent` (`50`) | 主视频观看到一半（50%） |
| **L1 深度关注** | `video_complete` | 官网主视频 | `video_src` | 完整看完主视频 |
| **L2 主动评估** | `cta_click` | 官网与文档站关键 CTA | `cta_id` (`github`/`demo`/`pricing`/`contact`/`partner`/`customer_portal`), `cta_href`, `cta_text` | 点击核心行动入口 |
| **L2 主动评估** | `quickstart_open` | 官网 Quickstart 弹窗 | `modal_id` | 打开快速开始安装引导 |
| **L2 主动评估** | `doc_search` | 文档站搜索 | `search_term`, `result_count`, `zero_results` | 文档检索与内容缺口发现 |
| **L2 主动评估** | `doc_search_select` | 文档站搜索结果 | `result_url` | 点开文档搜索结果 |
| **L2 主动评估** | `doc_ask_submit` | 文档站 AI 助手 | `is_followup`, `has_quote`, `question_len` | 向文档 AI 助手提问 |
| **L2 主动评估** | `doc_ask_citation_click` | 文档站 AI 回答引用 | `citation_href` | 点击 AI 回答附带的文档引用 |
| **L2 主动评估** | `doc_ai_action` | 文档页 AI 快捷操作 | `action` (`copy_md`/`copy_md_link`/`open_chatgpt`/`open_claude`/`open_ai`), `md_url` | 复制 Markdown 或在 ChatGPT/Claude 中打开文档 |
| **L3 动手采用** | `install_cmd_copy` | 官网 Quickstart | `target_id` | 复制安装/部署命令 |
| **L3 动手采用** | `doc_code_copy` | 文档站代码块 | `code_lang` | 复制文档中的示例代码或命令 |
| **L4 商业转化** | `lead_submit_success` | 官网联系/咨询表单 | `form_lang` | 提交商业咨询线索成功 |
| **L4 商业转化** | `partner_apply_success` | 官网伙伴申请表单 | `form_type`, `form_lang`, `country_code` | 提交合作伙伴申请成功 |
| **异常与摩擦** | `lead_submit_error` | 线索表单 | `form_lang` | 线索表单提交出错 |
| **异常与摩擦** | `partner_apply_error` | 伙伴申请表单 | `form_type`, `reason` (`invalid`/`rate_limit`/`fail`) | 伙伴表单校验或提交异常 |

> 所有事件自动附带全局上下文参数：`site_app`（`homepage` / `docs` / `legacy_v2`）、`site_version`（`v3` / `v2`）、`page_lang`、`site_section`、`client_env`（`standard` / `automated`）。

---

## 二、GA4 后台必配项 1：关键事件（Key Events）

路径：**GA4 管理（Admin） → 数据显示（Data display） → 关键事件（Key events）**

### 1. 建议开启为 Key Event 的里程碑事件（共 5 个，计数均选「每次会话一次」）

| 事件名 | 所属层级 | 计数方法（Counting method） | 说明 |
| --- | --- | --- | --- |
| `lead_submit_success` | L4 商业转化 | **Once per session** | 商业咨询线索提交成功 |
| `partner_apply_success` | L4 商业转化 | **Once per session** | 合作伙伴申请成功 |
| `install_cmd_copy` | L3 动手采用 | **Once per session** | 复制安装命令（防连点虚增） |
| `doc_code_copy` | L3 动手采用 | **Once per session** | 复制文档代码开始实践 |
| `video_complete` | L1 深度关注 | **Once per session** | 完整看完品牌主视频 |

> **为什么不把 `engaged_read` / `video_play` / `cta_click` 也勾进 GA4 原生 Key Events？**  
> 因为 GA4 的 `keyEvents` 指标只是把所有勾选事件做简单求和，高频事件会把低频的商机/采用结果淹没。在 NocoReach 的 **网站与产品 → 事件** 里，L1（深度阅读 + 视频）到 L4（商业转化）每一层都是独立卡片与独立去重漏斗，既能完整追踪各层进度，又保持 GA4 原生关键事件口径干净。

### 2. 务必检查并关闭误标的自动事件

确认以下 GA4 自动事件的 Key Event 开关 **全部关闭**：
- `page_view`、`session_start`、`first_visit`、`user_engagement`、`scroll`、`click`

---

## 三、GA4 后台必配项 2：自定义维度（Custom Dimensions）

路径：**GA4 管理（Admin） → 数据显示（Data display） → 自定义定义（Custom definitions） → 创建自定义维度（Create custom dimension）**

### 1. 事件范围自定义维度（Scope = Event）

**P0（建议立刻创建，直接驱动 NocoReach 参数拆解与切片）：**

| 维度名称（Display name） | 范围（Scope） | 事件参数（Event parameter） | 用途 |
| --- | --- | --- | --- |
| `CTA ID` | 事件（Event） | `cta_id` | 拆解 `cta_click`（`demo` / `github` / `pricing` / `contact` / `partner` / `customer_portal`） |
| `Site App` | 事件（Event） | `site_app` | 区分 `homepage`、`docs`、`legacy_v2` |
| `Site Version` | 事件（Event） | `site_version` | 对比 `v3` 与 `v2` 的各层转化效率 |
| `Site Section` | 事件（Event） | `site_section` | 按栏目（`home`/`pricing`/`blog`/`manual` 等）汇总 |
| `Page Language` | 事件（Event） | `page_lang` | 对比各语言站点的阅读与转化 |
| `Client Env` | 事件（Event） | `client_env` | 辅助识别 `standard` 与 `automated` |
| `Zero Results` | 事件（Event） | `zero_results` | 筛选 `doc_search` 零结果搜索，发现文档缺口 |
| `Doc AI Action` | 事件（Event） | `action` | 拆解 `doc_ai_action`（`copy_md` / `open_chatgpt` / `open_claude` 等） |
| `Error Reason` | 事件（Event） | `reason` | 定位表单报错原因（`invalid` / `rate_limit` / `fail`） |
| `Video Percent` | 事件（Event） | `percent` | 拆解 `video_milestone` 观看节点（如 `50`） |

**P1（按需创建）：**
- `form_type`、`form_lang`、`code_lang`、`target_id`、`modal_id`、`country_code`、`is_followup`、`video_src`

> **提示**：`doc_search` 的 `search_term` 对应 GA4 内置 `searchTerm` 维度，无需额外注册自定义维度。

### 2. 用户范围自定义维度（Scope = User）

| 维度名称（Display name） | 范围（Scope） | 用户属性（User property） | 用途 |
| --- | --- | --- | --- |
| `User Client Env` | 用户（User） | `client_env` | 按用户级过滤自动化流量 |
| `User Site Version` | 用户（User） | `site_version` | 按用户访问版本分组 |

---

## 四、增强型衡量与数据保留检查

路径：**GA4 管理 → 数据流 → 选择 Web 数据流**

1. **关闭自动 `Form interactions`**：避免 GA4 误报非转化表单，和手埋的 `lead_submit_success` / `partner_apply_success` 冲突。
2. **配置网域**：确保包含 `nocobase.com`（覆盖 `www.nocobase.com`、`docs.nocobase.com`、`nocode.nocobase.com`）。
3. **数据保留**：路径 **管理 → 数据收集和修改 → 数据保留**，调整为 **14 个月**。

---

## 五、上线后验收

1. 在生产域名停留页面 ≥30 秒（文档站 ≥45 秒）并滚动过半，确认 GA4 实时报告出现 `engaged_read`。
2. 播放首页主视频至 50% 和结束，确认出现 `video_play`、`video_milestone`、`video_complete`。
3. 打开 NocoReach **网站与产品 → 事件**，核对 **深度关注 → 主动评估 → 动手采用 → 商业转化** 四级去重漏斗与右上角 **GA4 配置状态**。
