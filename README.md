# VAI Space

VOS 工作台，只发现当前用户可见的应用页面。商店随附 OpenChamber 和 ViviBot，无 GPU、主机端口或共享业务存储。工作台由 VOS 静态托管，应用抽屉入口提供本地使用说明。

### VAI build notifications

GitHub Actions reports new VAI product builds to the VAI Feishu group using repository secrets `FEISHU_APP_ID`, `FEISHU_APP_SECRET` and `VAI_FEISHU_CHAT_ID`. Failures include job and step details when available, plus a link to the run. VOS store publication is reported separately by vos-publisher.

For image builds, sync `.github/vai_notify.py` with the source and install Python 3. The build host uses `~/.feishu.json` and resolves the unique VAI group unless `VAI_FEISHU_CHAT_ID` is set. Notification failures preserve the build exit code. Covered scripts: `build_image.sh`.

## Installation and behavior

Install the stable pull package on a space-aware VOS device. Select the CPU profile matching the host. Choose **VAI Space** from the space switcher, or use the drawer guide. The module is served under the host space runtime. Its only container serves a static bilingual launch page with a memory cap and no published ports. No automatic model downloads, external fonts, telemetry or database.

[中文指南](ictrek.app/src/README.zh-CN.md) · [English guide](ictrek.app/src/README.en.md)

## AI 工作台

从「工作台」发起对话，或在任意应用上方打开「AI 助手」。进入「任务中心」可读取转写稿并经「传递」加入草稿，回答可另存到 V-Office。项目按浏览器与账号保存引用、笔记和分屏入口。安装时需要 OpenChamber 和 ViviBot。参见中英文指南中的授权、范围与费用说明。

在工作台输入框下方点「选择模型」。首次使用时在 VOS 核对权限，可勾选 90 天内不再询问。授权后按模型名或供应商搜索，点选模型。输入任务并按回车，工具进度和流式回答直接显示在输入框上方。继续输入即可追问。点击当前模型名可换模型，已有会话时确认后新建。原会话保存在 OpenChamber。点「完整会话」可处理工具请求，点「返回助手」继续。

例如输入「打开 V-Office 并列出我能看到的文档数量」。空间按当前账号的应用目录打开匹配的页面。涉及应用的请求可附带服务名，由智能体按已接入的工具和权限处理。工具不可用时请到对应应用操作。单独输入「打开 应用名」可直接打开，两个名称用「和」连接可分屏。提交结果不确定时先检查完整会话，避免重复执行。

Choose a model below the Workspace input. Review VOS permissions on first use and optionally remember consent for 90 days. Search by model or provider and select a result. Type a task and press Enter. Tool progress and streamed answers appear above the same input. Type a follow-up to continue. Select the model name to switch. Confirm to start a new session with the previous one saved in OpenChamber. Review requests in Full session and choose Back to chat to return.

Try “Open V-Office and then count my accessible documents”. The workspace matches pages against your own catalog. A named app can add a service hint to the prompt. Work depends on the tools and permissions available to the agent. If a tool is missing, use the app directly. Type “Open app name” for direct navigation or join two names with “and” for split view. Check the full session before retrying an uncertain submission.

The assistant uses your authorized same-origin OpenChamber session. Model listing, session creation, prompts, events, history and interrupts use GET model, POST openchamber/sessions, POST session/{id}/prompt, GET event, GET session/{id}/message and POST session/{id}/interrupt under the app runtime API. Stream disconnects fall back to session history without resubmission. The space exposes no new external API.

## Integration

The host supplies an account-filtered catalog via `ctx.platform.apps.list()`. Only same-origin embedded pages are eligible. User favorites and up to 24 page references are stored per account in the space storage. The host handles the iframe bridge. The workspace has no public business API and sends the VOS bearer only to fixed same-origin application API paths. Meeting uses its own in-memory read key. Deep links use `#/space/com.ictrek.vai.workspace/app/<appId>/<pageId>`. Unavailable pages return to the library.

## Development

On a synchronized build host with Node, Playwright and Chromium run `node tests/workspace.cjs` (optional CHROMIUM executable path). The launcher needs Go with embed support, Docker Buildx, Python 3, registry login and the approved Feishu build configuration. Publish only changed launcher images on native hosts:

- AMD64 / amd-cpu — `bash build_image.sh --sheet AMD_with_cuda --images vai-space`
- ARM64 / arm-cpu — `bash build_image.sh --sheet ARM_without_cuda --images vai-space`

Run `bash ictrek.app/scripts/update_version.sh X.Y.Z` on clean main after both images are verified. CI packages the static space, sets the entry digest, verifies the pull archive and requests stable distribution. Do not replace historical tags or packages.

首次授权时，在工作台核对应用和权限，点击「确认授权」。勾选「近期不再提示」可让 VOS 在同一浏览器为当前账号、应用及相同权限记住 90 天。取消后可刷新当前窗口重试。

### Native consent

The current VOS web shell mounts its authorization renderer only in the system layout. On first launch the workspace creates one same-origin frame on its own drawer page and uses that document’s public `vosPlatform.apps.list()` and `apps.attachIframe()` after matching the account. The native VOS dialog owns confirmation, denial and the optional 90-day record. Closing the last window or changing accounts disposes the frame. This compatibility layer depends on the VOS drawer route and dialog markup. Recheck it on host upgrades. If the app has already timed out, reload just that window after approval. Leaving the remember option unchecked can produce another request when the app reconnects.

### 空间图标

侧栏使用空间目录下的 `prism.png`。更换水晶 V 时，在构建机运行 `python3 ictrek.app/scripts/icon.py`（需 Pillow），将 `~/dev/build/vai-space/icon.png` 同步到 `ictrek.app/src/icon.png` 和 `ictrek.app/src/spaces/com.ictrek.vai.workspace/icon.png`，分别供应用商店和 VOS 顶栏使用。打包时校验两份图标一致。此变更不涉及 API。

VOS 固定或取消固定应用后会切换系统入口地址。空间用当前账号只读查询 `GET /v1000/app/routes` 的 `data.apps[].pinned` 来连接授权页。旧书签出现 404 时，请使用稳定入口 `/#/space/com.ictrek.vai.workspace`。旧安装的 v-harness 在空间显示为 ViviHarness，应用 ID 不变。

## 会话记录与应用更新

打开会话记录无需等待模型列表。选择会话后先显示已保存的内容，再加载原模型。如果模型服务暂不可用，点击「加载模型」重试，草稿会保留。原模型不可用时可阅读历史，换模型会新建会话。接口和账户权限不变。

在工作台点「会话记录」，按标题搜索，选择一条会话即可继续。优先复用当前账户已登记的 ~/workspace/VAI Space，缺少项目时才在该账户工作区创建并登记，新对话共用此目录。旧的 VAI 会话仍在原目录。列表从最近 500 个会话中筛选，打开时显示最近 200 条记录。原模型不可用时，可查看完整会话或换模型新建。回答支持 Markdown 表格、列表、链接和代码块，传递回答会保留原文。

在应用中心点「可更新」筛选当前账号可见的兼容更新。卡片显示目标版本，悬停查看版本变化，点击标记打开商店详情，升级需另行确认。绿点表示窗口已打开。检查失败时核对商店权限，再点「刷新列表」。固定到顶部和收进抽屉都可授权。旧书签失效时从顶栏进入空间。

接口说明 · 当前 VOS 账号以 Bearer 令牌只读访问 /v1000 下的 GET app/routes（pinned）、app/list（page 从 0 开始）和 app-store/catalog/list_apps（page 从 1 开始），每页 100 条，手动刷新时首个商店请求带 force_refresh=true。仅匹配本机已安装、upgradable 和 caps_compatible 均为真的应用。OpenChamber 同源运行时 /api 下，GET fs/home 取得主目录，仅缺少项目时 POST fs/mkdir?directory=（当前账户工作区绝对路径，经 URL 编码）提交 JSON {"path":"目录绝对路径"}，GET config/settings 读取 projects，缺少项目时 PUT config/settings 追加项目和 projectAdditions。GET session?limit=500、GET session/{id} 和 GET session/{id}/message?limit=200&order=desc 用于恢复历史。授权仅对当前账号生效。加载失败请检查授权和目录权限后重连，勿重复提交任务。

回复时可以继续输入。回车排队发送，Ctrl / ⌘ + 回车引导当前任务，Shift + 回车换行。追问沿用当前账号和会话。POST session/{id}/prompt 的 JSON 中 text 为追问正文，delivery 取 steer（引导）或 queue（排队）。如未确认，请先在完整会话里核对。输入「那打开应用名吧」可在本空间打开已安装且有权限的应用，左侧「打开的窗口」显示实际入口，重名时请选定应用。

## 工作台语言

在 VOS 顶栏切换语言，工作台会立即跟随，保留草稿、会话和已打开的窗口。嵌入应用的语言由各应用控制。支持简体中文、繁體中文、英语、日语、韩语、俄语和法语。读取 VOS 初始语言，监听 `locale-change`，未支持的语言回退到英语。无需新增接口或权限。

## Workspace language

Change the language in the VOS header. The workspace switches immediately and keeps your draft, conversation and open windows. Embedded apps control their own language. Supported languages are Simplified Chinese, Traditional Chinese, English, Japanese, Korean, Russian and French. The workspace reads the initial VOS locale and listens for `locale-change`, with English as the fallback. No new API or permissions are required.

打开多页面应用后，点顶部标题选择页面。切换时已打开的页面会保留。V-Scheduler 首次使用需确认 VOS 授权，取消后可重试连接。

In a multi-page app, select the window title to choose a page. Other open pages stay available. Review VOS consent when opening V-Scheduler for the first time. If you cancel, retry the connection.

## ViviBot

安装 VAI 空间时，商店会一并安装 OpenChamber 和 ViviBot，或复用兼容版本。V-Scheduler 可选，安装并授权后可在「模型与算力」选择可用模型。

点海豹在当前页面旁打开 ViviBot，拖动海豹可移位。将任务、选中文字或文本文件拖到海豹上，先核对草稿再发送。任务卡保留来源和完整编号。发送后按当前账号权限查询，点击 × 可移除引用。「引用项目」加入项目名、笔记和引用标题。附件按钮也可选文件，非文本附件使用 OpenChamber，最多 8 个、合计 8 MiB，点 × 可移除。文件解析取决于模型与工具。无法添加时可选择文件传递。收起后本页保留输入，切换项目或账号前请自行保存。

在回答下点「传递到空间」，可编辑后追加到当前项目笔记（合计最多 4000 字符），或作为 Markdown 文件传递。V-Scheduler 和 OpenChamber 支持增量显示及 Markdown 排版，上游未提供增量时显示最终回答。空间交互未新增公共 API。

VAI Space requires OpenChamber and ViviBot. The store installs them or reuses compatible installations. V-Scheduler is optional. Once authorized, choose an available model under Models and compute.

Click the seal to open ViviBot alongside your work. Drag it to reposition it. Drop a task, selected text or text files on it and review the draft before sending. Task cards retain the source and full ID. Sending looks up the task with your account permissions. Click × to remove the reference. Quote project adds the project name, notes and reference titles. The attachment button also accepts files. Non-text attachments use OpenChamber, up to eight files totaling 8 MiB. Click × to remove one. File support depends on the model and tools. Use file transfer for unsupported items. Hiding the panel keeps the draft on this page. Save your work before switching accounts or projects.

Click Send to VAI Space below an answer, edit it and append it to the current project notes (4,000 characters total) or transfer a Markdown file. OpenChamber and V-Scheduler render Markdown and display partial replies when available. Otherwise the final reply appears on completion. The workspace adds no public API.


### ViviBot · VAI Space

在任务中心或文件传递中按住 ⠿，拖到海豹、整个助手面板或底部放置区。松手仅加入草稿。任务带入标题和状态，文件带入文本或附件。也可以点击文件行的 ViviBot 或在任务详情中点击「引用任务」。检查草稿再发送。此操作不改变 API。

In Tasks or File transfer, drag the ⠿ handle to the seal, anywhere in the assistant panel or the bottom drop area. Dropping adds a draft with task details, file text or attachments. Alternatively click ViviBot in a file row or Quote task in task details. Review the draft before sending. The API is unchanged.


从「主机应用 → 发现应用操作」搜索应用，查看操作和必填参数。可以问「Image Studio 有哪些模板」，指明操作时可用 name=value 补充参数。提交写操作前核对主机、路径和内容，取消不会提交。接口不可见、参数类型不兼容或权限不足时请在来源应用检查。VAI 空间里把任务拖到海豹或面板，检查输入框上方的引用，点 × 可移除。发送「这是啥」时按 ID 读取当前账号可见的任务和产物。

Search Host apps → Discover actions for an app and its required parameters. Ask “List Image Studio templates” or specify an operation with name=value arguments. Check the target, path and contents before approving a change. Cancel to skip it. Check the source app if no compatible API is visible or access is denied. In VAI Space, drop a task on the seal or panel. Check the reference above the composer or remove it with ×. Send “What is this?” to look up the exact task and its visible outputs.

同一份图片结果在任务中心默认合并显示。详情中可查看 Image Studio 作业编号及关联的 V-Scheduler 任务编号。搜索调度任务编号或按 V-Scheduler 筛选后，可直接拖动对应调度记录引用它。此功能沿用现有任务列表接口。

Tasks groups each image job with its scheduler records. Open details for both IDs. Search by a V-Scheduler task ID or filter by V-Scheduler to drag and quote the corresponding scheduler record. This uses the existing task list APIs.

远程连接时，空间会等待 VOS 授权页面加载，每个入口最长等待 45 秒。若仍无法连接，请检查登录状态并在面板中点击「重试」。

Over a slow connection, Space waits up to 45 seconds per route for the VOS authorization page. If it cannot connect, check your sign-in and click Retry in the panel.

在「文件传递」中可以先输入文件名。文件列表加载完成后会自动按当前搜索词筛选，无需重新输入。拖动任务或文件时，后台刷新会保留正在拖动的条目。切换语言后，拖放区提示会同步更新。沿用原有文件和任务接口及账户权限。

In Files, type a file name even while the list is loading. Results automatically use your current search when they arrive. Background refreshes keep the item in place while you drag a task or file. The drop zone follows language changes immediately. File and task APIs and account permissions are unchanged.

## 文件传递与访问权限

打开「文件传递」，在个人目录、公共目录或收到的共享目录中选一个目录。点击子目录进入，点击上方路径返回。搜索仅筛选当前列表。选择应用来源可查看该应用的文件。按住 ⠿ 拖到海豹或助手面板，检查草稿后再发送。也可以直接下载或点击「传递」。每次一个文件，最多 20 MiB。

目录由当前账户的授权决定。没有目录时请检查卷分配和共享有效期。单个来源失败时可重试，其他来源仍可用。语音应用没有返回转写记录时按空列表处理。应用必须提供兼容的列表和下载接口才能在此浏览，否则请从原应用打开。

### 文件接口

空间没有新增公共 API。以下是空间以当前 VOS Bearer 身份调用的同源只读接口。POST 使用 JSON，分页从 1 开始，每页 100 条。响应 code 为 0 表示成功，data 为数组或分页对象（data、total、pages）。仅使用有效共享。

- `POST /v1000/nas/users/volumes/list`, `POST /v1000/nas/users/list-public-directories` — `{"user_id":"<sub>","page_num":1,"page_size":100}`
- `POST /v1000/nas/directories/shares/list` — `{"target_user_id":"<sub>","page_num":1,"page_size":100}`
- `GET /v1000/finder_next/index?adapter=v_<uuid>&path=v_<uuid>%3A%2F%2F&filter=`
- `GET /v1000/finder_next/download?adapter=v_<uuid>&path=v_<uuid>%3A%2F%2Fsample.txt`

sub 为当前用户标识。adapter 前缀 v_、p_、s_ 分别表示个人、公共、收到的共享目录。path 为包含相同适配器的完整路径。index 读取 JSON 或 SSE 数据帧中的文件列表，download 返回文件内容。对可见应用按 OpenAPI 3 声明匹配只读 GET 列表和文件下载，不跟随外部链接。每次列表响应最多 8 MiB，接口描述超时 8 秒，其他读取超时 60 秒。401 请重新登录，403 请核对授权，413 请缩小文件或列表。

## Files and access

Open Files and choose a personal, public or shared folder. Open a subfolder or select a path segment to go back. Search filters the current list. Select an app source to browse its files. Drag the ⠿ handle to the seal or assistant panel, review the draft and send it. You can also download a file or choose Send. Transfer one file at a time, up to 20 MiB.

Folders reflect the signed-in account’s grants. If no folders appear, check assigned volumes and share expiration. Retry individual failed sources independently. Missing voice transcript lists count as empty. Apps need compatible list and download operations to appear as file sources. Open other content in the original app.

### File APIs

The space adds no public API. It uses these same-origin read operations with the current VOS bearer token. POST bodies are JSON. Pages start at 1 with 100 items. Success returns code 0 and data as an array or a page object (data, total, pages). Only active shares are included.

- `POST /v1000/nas/users/volumes/list`, `POST /v1000/nas/users/list-public-directories` — `{"user_id":"<sub>","page_num":1,"page_size":100}`
- `POST /v1000/nas/directories/shares/list` — `{"target_user_id":"<sub>","page_num":1,"page_size":100}`
- `GET /v1000/finder_next/index?adapter=v_<uuid>&path=v_<uuid>%3A%2F%2F&filter=`
- `GET /v1000/finder_next/download?adapter=v_<uuid>&path=v_<uuid>%3A%2F%2Fsample.txt`

sub identifies the current user. Adapter prefixes v_, p_ and s_ mean personal, public and shared respectively. The full path starts with the same adapter. Index reads file lists from JSON or SSE data frames. Download returns file bytes. The space matches read-only GET list and file operations in visible apps’ OpenAPI 3 descriptions without following external links. List responses are limited to 8 MiB each. Schema reads time out after 8 seconds and other reads after 60 seconds. For 401 sign in again, for 403 check access, and for 413 reduce the file or list size.
