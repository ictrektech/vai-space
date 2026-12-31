# VAI Space

On a VOS device with spaces, choose VAI Space in the top space menu. Alternatively, open VAI Space in the app drawer and click Open workspace. OpenChamber and ViviBot are required.

## App library

The library shows installed apps with same-origin embedded pages available to the current account. Search apps and pages and press Enter to open the first result. Star a favorite or use the page count to select another entry. After changes, use Refresh or wait for the library to refresh automatically. If empty, check that apps are enabled, licensed and offer embedded pages. Manage installations in System space.

## Windows

Return to Library to open a second page. Switch windows in the sidebar or choose Split and another window. Narrow screens stack the panes vertically. Single view keeps the other window available. Recent entries reopen pages, not unsaved edits. Save before closing, reloading or switching spaces.

## Privacy and permissions

Apps request their own authorization. After declining, close and reopen the window to retry. Favorites and recent entries stay in this browser per VOS account. Closing a window does not call a stop service endpoint. The workspace uses authorized app APIs and exposes no business API. Open Quick guide for instructions.

Review the app and permissions in the workspace. Confirm to continue. Choose the 90-day option to remember consent for this account, app and scope in this browser. Reload the window to retry after cancellation.

## Start a conversation

Choose a model below the Workspace input. Review VOS permissions on first use and optionally remember consent for 90 days. Search by model or provider and select a result. Type a task and press Enter. Tool progress and streamed answers appear above the same input. Type a follow-up to continue. Select the model name to switch. Confirm to start a new session with the previous one saved in OpenChamber. Review requests in Full session and choose Back to chat to return.

Try “Open V-Office and then count my accessible documents”. The workspace matches pages against your own catalog. A named app can add a service hint to the prompt. Work depends on the tools and permissions available to the agent. If a tool is missing, use the app directly. Type “Open app name” for direct navigation or join two names with “and” for split view. Check the full session before retrying an uncertain submission.

For Scheduler chat, enter a question, choose an authorized chat model and press Enter to send. Shift + Enter adds a line. Use + to attach TXT, Markdown or CSV within the 12,000-character draft limit. Open Assistant at the top right or press Ctrl / ⌘ + Shift + K with workspace focus. Only the draft and last ten messages are sent. The assistant cannot see other windows. Non-local upstreams require confirmation and may incur charges. Stopping the wait may leave inference running.

The assistant uses your authorized same-origin OpenChamber session. Model listing, session creation, prompts, events, history and interrupts use GET model, POST openchamber/sessions, POST session/{id}/prompt, GET event, GET session/{id}/message and POST session/{id}/interrupt under the app runtime API. Stream disconnects fall back to session history without resubmission. The space exposes no new external API.

If no chat model is available, open Models & compute for V-Scheduler node samples and the model catalog. Choose Use in chat or check deployment and permissions in the source app. Shortcuts such as Transcribe & index open two available apps side by side. You choose what to transfer.

## Find tasks and results

In Tasks, filter by source, state, title or ID. Visible workspace views refresh about every 45 seconds outside app windows. Coverage includes the latest Scheduler page, Image Studio jobs, V-Voice transcripts, up to twenty entries per library for the first five HybRAG document libraries and connected meetings. Select a task to see its source status, preview an image, read a transcript or open the app. Expand source errors and check permissions and full history in the original app.

Optionally choose Connect Meeting and enter a read-only key created in Meeting settings. Listing needs meeting.read and minutes also need minutes.read. The key stays in page memory. Disconnect via Manage Meeting or leave the space to clear it.

## Transfer material between apps

In Files, choose or drop one file, or read a transcript in task details and select Send. Choose Chat draft and review before sending. Below a reply choose Send answer to save a Markdown copy to V-Office. Limit each transfer to 20 MiB. PNG, JPEG and WebP can become Image Studio inputs. A HybRAG import may expose content to library members and incur indexing charges. Review the destination before confirming. After a timeout check the destination before retrying.

## Save a project and its windows

Open Projects, enter a name and create the project. Add notes and choose Add to project in task details or beside a file. Open apps in split view, return to Projects and select Save open windows. Restore windows skips missing pages. Notes, references, model choice and page links are local to this account and browser. Projects do not store file copies, chats or unsaved edits. Save drafts before switching. Removing a project leaves source tasks and files intact.

## History and app updates

History opens without waiting for the model list. Select a conversation to read saved messages while the original model loads. If the service is unavailable, select Load models to retry without losing your draft. You can read the transcript even if the model is unavailable. Switching models starts a new chat. APIs and account permissions are unchanged.

On the workspace, choose History and search by title to resume a chat. VAI Space reuses the registered ~/workspace/VAI Space project. Only missing projects require directory creation and registration. New chats share this folder. Earlier VAI chats stay in their original directories. History filters the latest 500 sessions and shows up to 200 records per chat. If a model is unavailable, open the full session or start a new chat with another model. Tables, lists, links and code blocks render as Markdown. Send answer preserves the source.

In the app library, select Updates to see compatible updates visible to your account. Hover over the target version for the version change and click it for store details. Upgrades require separate confirmation. A green dot indicates an open window. If checks fail, verify store permissions and refresh the list. Both pinned and drawer entries support authorization. Use the top space menu if an old bookmark fails.

API reference · Read-only VOS Bearer requests under /v1000 use GET app/routes (pinned), app/list (page starts at 0) and app-store/catalog/list_apps (page starts at 1). Pages hold 100 records. Manual refresh adds force_refresh=true to the first catalog request. Matches require an installed app with upgradable and caps_compatible both true. In the authorized same-origin OpenChamber runtime under /api, GET fs/home returns the home directory. Only when missing, POST fs/mkdir?directory= (URL-encoded absolute workspace path) accepts a JSON path field with the absolute directory. GET config/settings reads projects. PUT config/settings adds the missing project with projectAdditions. GET session?limit=500, GET session/{id} and GET session/{id}/message?limit=200&order=desc restore history for the current account. Check consent and directory permissions before reconnecting. Do not resubmit a task after a load error.

Keep typing during a reply. Enter queues a follow-up, Ctrl / ⌘ + Enter steers the current task, and Shift + Enter adds a line. POST session/{id}/prompt uses the same account and session with JSON text and delivery set to steer or queue. Check unconfirmed submissions in the full session before retrying. Type “Open app name” to launch an installed, accessible app in this space. Choose an entry if ambiguous and check Open windows in the sidebar.

## Workspace language

Change the language in the VOS header. The workspace switches immediately and keeps your draft, conversation and open windows. Embedded apps control their own language. Supported languages are Simplified Chinese, Traditional Chinese, English, Japanese, Korean, Russian and French. The workspace reads the initial VOS locale and listens for `locale-change`, with English as the fallback. No new API or permissions are required.

In a multi-page app, select the window title to choose a page. Other open pages stay available. Review VOS consent when opening V-Scheduler for the first time. If you cancel, retry the connection.

## VAI Space · ViviBot

VAI Space requires OpenChamber and ViviBot. The store installs them or reuses compatible installations. V-Scheduler is optional. Once authorized, choose an available model under Models and compute.

Click the seal to open ViviBot alongside your work. Drag it to reposition it. Drop a task, selected text or text files on it and review the draft before sending. Task cards retain the source and full ID. Sending looks up the task with your account permissions. Click × to remove the reference. Quote project adds the project name, notes and reference titles. The attachment button also accepts files. Non-text attachments use OpenChamber, up to eight files totaling 8 MiB. Click × to remove one. File support depends on the model and tools. Use file transfer for unsupported items. Hiding the panel keeps the draft on this page. Save your work before switching accounts or projects.

Click Send to VAI Space below an answer, edit it and append it to the current project notes (4,000 characters total) or transfer a Markdown file. OpenChamber and V-Scheduler render Markdown and display partial replies when available. Otherwise the final reply appears on completion. The workspace adds no public API.


### ViviBot · VAI Space

In Tasks or File transfer, drag the ⠿ handle to the seal, anywhere in the assistant panel or the bottom drop area. Dropping adds a draft with task details, file text or attachments. Alternatively click ViviBot in a file row or Quote task in task details. Review the draft before sending. The API is unchanged.


Search Host apps → Discover actions for an app and its required parameters. Ask “List Image Studio templates” or specify an operation with name=value arguments. Check the target, path and contents before approving a change. Cancel to skip it. Check the source app if no compatible API is visible or access is denied. In VAI Space, drop a task on the seal or panel. Check the reference above the composer or remove it with ×. Send “What is this?” to look up the exact task and its visible outputs. Open ViviBot → Chats → Chat history on VOS or in VAI Space. Saved turns are shared on the same host, account and service. Select a chat to restore its model and project. If either is unavailable, the chat is read-only. OpenChamber also lists retained older sessions titled ViviBot · … . Old in-memory chats that no service retained cannot be recovered.

Tasks groups each image job with its scheduler records. Open details for both IDs. Search by a V-Scheduler task ID or filter by V-Scheduler to drag and quote the corresponding scheduler record. This uses the existing task list APIs.

Over a slow connection, Space waits up to 45 seconds per route for the VOS authorization page. If it cannot connect, check your sign-in and click Retry in the panel.

In Files, type a file name even while the list is loading. Results automatically use your current search when they arrive. Background refreshes keep the item in place while you drag a task or file. The drop zone follows language changes immediately. File and task APIs and account permissions are unchanged.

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
