# FocusTab · 专注 隐私政策 / Privacy Policy

适用版本 / Applies to: 0.1.10

最后更新 / Last updated: 2026-11-28

项目 / Project: [poesein/FocusTab](https://github.com/poesein/FocusTab)

联系与支持 / Contact and support: [GitHub Issues](https://github.com/poesein/FocusTab/issues)

## 中文

### 功能与适用范围

FocusTab 提供专注新标签页、研究任务计时、网址规则拦截，以及可选的页面内容判断。本政策说明扩展自身的数据处理；你打开的搜索网站、其他网页、浏览器商店，以及你配置的 AI 服务各自也有其隐私政策。

首次安装商店版时，AI 内容判断默认关闭。你可以配置已经运行的本机或局域网 Ollama 服务，了解发送内容后主动启用并保存。升级会保留已保存的设置。网址规则、新标签页和任务计时不要求启用 AI。

### 处理的数据

- **页面与浏览活动信息**：为了显示当前页面、判断是否符合分析条件并执行规则，扩展会读取当前或最近普通浏览器标签页的标题、网址及页面导航状态。临时放行到期时，也会检查普通网页标签页以恢复规则。扩展不调用浏览器历史记录接口，也不建立连续的全量浏览历史日志。
- **网站内容**：启用 AI 后，扩展按所选模式使用页面标题、清洗后的网址及可选文字摘录。正文模式的默认摘录上限为 1,800 字符，可设置为 300–4,000 字符。视频页通常只取文字标题、简介和标签，不读取视频画面或音轨。
- **任务与设置**：你填写的研究目标、计时、外观、快捷入口、检测网站、拦截规则和 AI 连接设置。
- **明确提交的反馈**：你主动提交的分心标记，以及是否在以后沿用。升级时，原先用于放行或跳过判断的反馈会被排除。用于匹配反馈的本地记录可包含任务文字、清洗网址、页面标题及原网址的摘要哈希。摘要哈希不是加密或匿名化。
- **运行与额度信息**：请求时间和限额、临时判断缓存、错误提示、当前放行截止时间，以及每日已批准分钟数。每日累计额度记录不含网址历史。

- **资讯文章来源**。当你从已知资讯入口打开外站链接时，扩展在本机识别其目标。为使同一篇文章在新标签页也受共享额度约束，本地保存协议、域名、端口（如有）和路径，省略查询参数及片段。浏览器会话内使用临时标签页编号识别跳转关系。

### 可选 AI 发送的数据及接收者

启用 AI 后，只有满足前台、非无痕、非空闲、站点名单及路径筛选等条件的页面才进入判断。发送内容包括：判断模式、可选研究目标、页面标题、清洗后的网址；选择正文模式时再包含有长度上限的文字摘录。AI 请求只发往你配置的本机或局域网 Ollama 地址。扩展不支持把 AI 地址设置为普通公网服务，不自动下载模型，不上传反馈来训练或微调模型。

扩展会从发送的网址去掉账号部分、一般查询参数及片段；区分 YouTube 视频所需的视频 ID 或 B 站分 P 参数可能保留。已知搜索结果、账号、私信、支付等页面路径会被排除。文字提取会移除表单、可编辑内容和部分隐藏元素，并遮盖摘录中的邮箱。**这些措施不是完整匿名化或私人内容识别保证；标题、网址路径、任务及正文仍可能含个人或敏感信息。请勿将不愿发送给该服务的网站加入检测名单。**

申请受限站点放行和维持较长放行时，扩展还会向所选模型发送固定的示例标题，核验模型能否生成有效响应。核验使用现有请求限额，输入中没有实际页面、文章路径、正文和研究目标。模型停用或核验失败时，受限站点保持拦截。

开发者不接收上述 AI 请求或反馈。你配置的 Ollama 服务及其管理者可能独立记录请求；其访问权限、日志与保留方式由该服务管理。局域网 HTTP 连接不提供传输加密，可用时应选择可信网络和 HTTPS。

### 本地存储与保留

- 浏览器本地存储保存设置、当前研究任务、明确提交的反馈，以及每日放行聚合额度和最后截止时间。设置会保留到你修改、删除或卸载扩展；结束当前研究任务会删除相应任务记录。
- 资讯文章地址按本机自然日管理。跨日后在下一次扩展启动或定时检查时，仅保留当时仍有普通标签页或拦截页对应的文章。仅因来源关联而记录的文章地址不发送给开发者或 AI。
- 反馈最多保留最近 200 条。默认 90 天、可设置 1–365 天的期限控制记录是否继续用于判断。过期记录先从可用反馈中排除；实际本地存储清理在后续反馈保存或主动清除时完成，因此期限不是按时物理删除的承诺。撤销反馈会令其不再生效；“清除全部反馈”会删除持久反馈记录。
- 浏览器会话存储保存当前页面状态、最多 50 条临时判断缓存、请求预算、临时放行等运行信息。缓存可包含页面标题、网址、判断理由与时间，不保存完整正文摘录。其生命周期由浏览器管理，浏览器关闭后通常清除；后台工作进程休眠不等于清除。
- 不使用浏览器云同步存储。导出设置只包含配置，不包含研究目标、正文或反馈；导出文件可能包含你配置的内网 AI 地址，请自行保管。卸载或清除浏览器扩展数据可能删除本地信息；浏览器同步、备份或管理员系统的处理由相应服务负责。

### 搜索、网络连接和权限

当你在新标签页提交搜索或点击快捷入口时，浏览器会导航到 Google、谷歌学术或你选择的目标网站，搜索词会正常传给该网站。这不是 AI 判断请求。开发者不提供搜索代理，也不接收这些搜索请求。

扩展需要 HTTP/HTTPS 站点权限来支持用户自定义网站规则、按条件提取内容，以及连接本机或局域网 AI。实际分析仍受设置和筛选限制。全部可执行代码与依赖随扩展打包，不加载远程脚本；AI 返回内容作为数据解析，不执行。

为了浏览器规则跳转，拦截说明页和相关静态资源可由网页访问。网站可能通过请求这些资源推测扩展已安装；这些静态资源不提供网站调用扩展特权功能的接口。

扩展不提供广告或开发者分析追踪，不出售数据，不将数据用于广告、信用或贷款评估。不读取 Cookie、表单填写值、密码或桌面应用记录，不录屏、截图、录音或下载视频。空闲检测用于暂停判断，不记录你的按键或鼠标输入。

### 你的选择与联系

你可以随时关闭 AI、选择仅页面信息模式、修改检测网站、减少摘录长度、结束任务、撤销或清除反馈。普通安装可以在浏览器中停用或卸载；管理员强制安装时，停用和卸载由组织策略控制，扩展本身不能保证不可关闭。

隐私问题请通过 [GitHub Issues](https://github.com/poesein/FocusTab/issues) 联系维护者。该渠道公开可见，请勿提交密码、完整浏览记录、内网地址或其他敏感信息。后续政策变更会发布在本页，并更新日期。

## English

### Purpose and scope

FocusTab provides a focus-oriented new-tab page, task timers, URL-rule blocking, and optional page-content classification. This policy covers the extension itself. Search providers, websites you visit, the browser store, and the AI service you configure have their own privacy practices.

AI classification is off by default on a fresh store installation. You can configure an already running local or LAN Ollama service, review what is sent, and explicitly enable and save the feature. Upgrades preserve saved preferences. URL rules, the new-tab page, and timers do not require AI.

### Data processed

- **Page and browsing-activity information:** The extension reads the title, URL, and navigation state of the current or most recent ordinary browser tab to display the current page, determine eligibility, and apply rules. At temporary-pass expiry it also checks ordinary web tabs to restore blocking. It does not call the browser-history API or create a continuous, comprehensive browsing-history log.
- **Website content:** When AI is enabled, classification uses the page title, sanitized URL, and an optional text excerpt. The default excerpt limit is 1,800 characters and can be set to 300–4,000. Video pages normally use text titles, descriptions, and tags, without processing video frames or audio.
- **Tasks and preferences:** Research goals you enter, timers, appearance, shortcuts, selected websites, blocking rules, and AI connection settings.
- **Explicit feedback:** Distraction labels you submit and whether to remember them. Earlier feedback that allowed a page or skipped judgment is excluded on upgrade. Local matching records can contain task text, a sanitized URL, a page title, and a digest of the original URL. A digest is not encryption or anonymization.
- **Runtime and quota information:** Request timestamps and limits, temporary decision caches, errors, temporary-pass expiry, and daily approved minutes. Daily aggregate quota records do not contain URL history.

- **News article destinations.** When you follow an outbound link from a listed news entry, FocusTab identifies the destination locally. It stores the scheme, host, port if present, and path to recognize the same article across tabs. Query strings and fragments are discarded. Temporary tab identifiers associate navigations within the browser session.

### Optional AI transfers and recipients

After you enable AI, only pages satisfying foreground, non-InPrivate, activity, selected-site, and path-filtering checks enter classification. Requests contain the analysis mode, optional task, page title, and sanitized URL. Excerpt mode additionally sends a length-limited text excerpt. AI requests go only to the local or LAN Ollama endpoint you configure. Ordinary public-internet AI endpoints are not supported. The extension does not download models or upload feedback for model training or fine-tuning.

Account components, general query parameters, and URL fragments are removed before sending a URL. A YouTube video ID or Bilibili part parameter needed to identify content may remain. Known search-result, account, messaging, payment, and similar paths are excluded. Text extraction removes forms, editable areas, and some hidden elements, and masks email addresses in excerpts. **These measures do not guarantee anonymization or detection of all private content. Titles, URL paths, tasks, and page text can still contain personal or sensitive information. Do not add sites whose content you do not want to send to that service.**

When you request access to a protected site, and periodically during a longer pass, FocusTab sends a fixed sample title to verify that your selected model can generate a valid reply. This shares the existing request limit. The verification input contains no actual page, article address, excerpt, or task. Protected sites remain blocked when AI is turned off or verification fails.

The developer does not receive these AI requests or feedback. Your configured Ollama service and its administrators may independently log requests; access controls, logs, and retention are managed by that service. HTTP LAN connections do not provide transport encryption. Use a trusted network and HTTPS when available.

### Local storage and retention

- Browser local storage holds preferences, the current task, explicit feedback, and aggregate pass usage and expiry. Preferences remain until changed, removed, or the extension is uninstalled. Ending a task removes its task record.
- Linked article addresses are kept for the local calendar day. At the first startup or scheduled check after the day changes, only articles that still have an open tab or corresponding blocking page are kept. Tracking a link for this purpose does not transmit it to the developer or AI service.
- Feedback is limited to the latest 200 records. The default validity period is 90 days, configurable from 1–365 days. Expired records are excluded from decisions first; removal from persistent storage occurs on a later feedback save or explicit clearing. The validity period is therefore not a promise of scheduled physical deletion. Undo deactivates feedback; Clear all feedback removes persistent feedback records.
- Browser session storage holds current-page state, up to 50 cached decisions, request budgets, and temporary-pass runtime data. Cached data can include titles, URLs, reasons, and timestamps, but not complete page excerpts. The browser controls this storage lifetime; it is normally cleared after browser shutdown. Service-worker suspension does not clear it.
- The extension does not use browser cloud-sync storage. Settings exports contain configuration but exclude task text, excerpts, and feedback. Exports may contain your configured LAN endpoint; keep them private. Uninstalling the extension or clearing extension data can remove local information. Browser backups, synchronization, and administrator systems are governed by their respective services.

### Search, network access, and permissions

Submitting a new-tab search or opening a shortcut navigates to Google, Google Scholar, or the selected destination. Search terms are sent to that website as part of ordinary navigation, separately from AI classification. The developer does not operate a search proxy or receive those search requests.

HTTP/HTTPS host access supports user-defined website rules, conditional content extraction, and local/LAN AI connections. Actual analysis remains limited by settings and eligibility checks. All executable code and dependencies are bundled. No remote scripts are loaded; AI output is parsed as data and never executed.

The blocking explanation page and related static resources are web-accessible to support browser-rule redirects. A website may infer installation by requesting these resources. These static resources do not grant websites access to privileged extension operations.

The extension has no advertising or developer analytics, does not sell data, and does not use it for advertising, credit, or lending decisions. It does not read cookies, form input values, passwords, or desktop-app records, capture screens or audio, or download videos. Idle detection pauses classification without recording keystrokes or mouse input.

### Controls and contact

You can disable AI, select metadata-only mode, change selected websites, reduce excerpt length, end tasks, and undo or clear feedback. An ordinary installation can be disabled or removed in the browser. In an administrator-force-installed deployment, organization policy controls disabling and removal; the extension alone cannot guarantee that it cannot be turned off.

For privacy questions, contact the maintainer through [GitHub Issues](https://github.com/poesein/FocusTab/issues). Issues are public: do not include passwords, full browsing records, private network addresses, or other sensitive information. Policy updates will appear on this page with an updated date.
