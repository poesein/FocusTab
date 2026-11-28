# 权限与数据声明 / Permissions and Data Declarations

适用版本：0.1.10。以下是审核填写建议，需与实际上传包和后台字段逐项核对。不要因为没有 history 权限，就把网页标题、网址与文字外发申报为“不处理任何数据”。

## 单一用途 / Single purpose

中文：通过专注新标签页、任务提醒、网址规则与可选本地 AI 判断，帮助用户按自己的目标减少分心浏览。

English: Help users reduce distracting browsing in accordance with their own goals through a focus-oriented new-tab page, task reminders, URL rules, and optional local AI classification.

## 权限理由 / Permission justifications

| Manifest 权限 | 中文理由 | English justification |
| --- | --- | --- |
| tabs | 读取当前标签页标题和网址以显示状态、检查分析资格，并将明确被拦截的页面跳转到本地说明页。全局临时放行到期时检查普通网页标签页以恢复规则。 | Read the current tab title and URL to show status and check analysis eligibility, redirect blocked pages to a local explanation page, and check ordinary web tabs when a global pass expires. |
| webNavigation | 识别单页导航、从资讯入口打开的文章和重定向，使已打开页面与新标签页执行同一额度。 | Recognize in-page navigation, outbound articles opened from listed news entries and redirects, so limits apply across tabs. |
| storage | 在浏览器本地保存设置、任务、明确反馈、放行聚合额度以及从资讯入口打开的文章路径。在会话存储中保存临时页面状态、调用预算与判断缓存。 | Store preferences, tasks, explicit feedback, aggregate pass quotas, and linked article paths locally. Use session storage for temporary page state, request budgets, and decision caches. |
| alarms | 调度限频检查、任务提醒和临时放行到期恢复；为后台工作进程休眠提供调度兜底。 | Schedule rate-limited checks, task reminders, and temporary-pass expiry, including wake-up scheduling for a suspended service worker. |
| idle | 在设备闲置或锁定时暂停内容分析；不记录按键或鼠标输入。 | Pause content analysis when the device is idle or locked, without recording keyboard or mouse input. |
| scripting | 在符合条件的正文分析中注入随包文字提取器，并向从资讯入口打开的受限文章注入到期检查脚本。 | Inject the bundled text extractor for eligible excerpt analysis and the bundled expiry guard on linked news articles. |
| notifications | 显示研究计时到期和页面可能偏离目标的提醒。 | Display task-expiry and potentially distracting-page notifications. |
| declarativeNetRequest | 使用原生规则拦截受限页面、第三方内嵌和部分视频媒体请求。在额度和模型核验有效时开放受限主页面。 | Enforce URL rules on top-level pages, protected third-party embeds and selected video media. Allow protected top-level visits during verified, budgeted passes. |
| http://*/* and https://*/* | 支持用户自定义任意公共网站规则、按条件提取页面文字，以及连接用户选择的本机或局域网 AI 地址；实际分析仍受站点名单、已知私密路径排除和活动状态限制。 | Support user-defined public website rules, conditional page-text extraction, and user-configured local/LAN AI endpoints. Actual analysis remains restricted by selected sites, known private-path exclusions, and activity checks. |

## 远程代码 / Remote code

填写：No, I am not using remote code。

全部可执行代码与依赖随扩展打包。Ollama API 返回 JSON 判断数据，不作为 JavaScript 执行；不使用远程脚本、CDN、动态 eval 或远程模块。AI 服务器是数据处理端点，不是扩展代码更新来源。该声明应以最终产物扫描结果为准。

## 用户数据 / User data

后台实际分类名称可能不同，按其说明选择。至少如实申报：

- **浏览活动/浏览历史类网址信息 / Browsing activity or web-history URL information**：当前网页标题、网址、导航状态以及在本机识别的资讯外链文章地址。不是读取浏览器历史 API 或保存连续全量历史。
- **网站内容 / Website content**：页面标题、清洗网址、可选的限长文字摘录，以及用户输入的研究目标。即使正文模式关闭，标题和网址仍属于处理数据。

上述数据用于扩展的专注功能。在启用 AI 后，部分发送至用户选择的本机或局域网 Ollama。开发者不接收、出售或用于广告画像。不能因接收方是用户自己的服务器，便把“外发/传输”回答为完全没有。

任务、标题、网址路径或正文可能间接包含个人或敏感信息；清洗和邮箱遮盖不等于保证匿名。不要在描述中承诺“永远无个人信息”。扩展不专门请求姓名、邮箱、健康、财务、认证信息、位置或通讯录，不记录键盘输入或页面表单填写值。若后台按可能处理的内容要求更细类别，需按实际问法如实填报，不机械照抄上面的两项。

## 使用范围认证 / Limited-use certifications

在确认最终上传包和真实运营均符合后，发布者可核对后台声明：

- 数据只用于用户可见的专注功能，不出售给第三方。
- 不用于与专注功能无关的广告、信用或贷款评估。
- 不使用开发者分析追踪服务。
- 用户可选择是否启用 AI、选择检测站点及输入模式，并撤销或清除本地反馈。
- 反馈不会上传用于模型训练或修改模型权重。

这些是需要如实确认的运营声明，不是可无条件代替发布者接受的条款。

## 隐私政策 / Privacy policy

https://github.com/poesein/FocusTab/blob/master/focus-tab/store/PRIVACY.md

发布前验证该页面在未登录状态可访问，并与上传版本一致。政策披露本地持久与会话存储、反馈有效期及后续实际清理方式、用户配置服务可能独立记录日志，以及普通搜索会导航至第三方网站。
