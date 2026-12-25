# VAI Space

On a VOS device with spaces, choose VAI Space in the top space menu. Alternatively, open VAI Space in the app drawer and click Open workspace. The store can include OpenChamber when installing VAI Space. Compatible installations are reused. Without it, installed apps and V-Scheduler Quick chat remain available.

## App library

The library shows installed apps with same-origin embedded pages available to the current account. Search apps and pages and press Enter to open the first result. Star a favorite or use the page count to select another entry. After changes, use Refresh or wait for the library to refresh automatically. If empty, check that apps are enabled, licensed and offer embedded pages. Manage installations in System space.

## Windows

Return to Library to open a second page. Switch windows in the sidebar or choose Split and another window. Narrow screens stack the panes vertically. Single view keeps the other window available. Recent entries reopen pages, not unsaved edits. Save before closing, reloading or switching spaces.

## Privacy and permissions

Apps request their own authorization. After declining, close and reopen the window to retry. Favorites and recent entries stay in this browser per VOS account. Closing a window does not call a stop service endpoint. The workspace uses authorized app APIs and exposes no business API. Open Quick guide for instructions.

Review the app and permissions in the workspace. Confirm to continue. Choose the 90-day option to remember consent for this account, app and scope in this browser. Reload the window to retry after cancellation.

## Start a conversation

In Workspace, choose ViviChamber · Agent, describe a task and press Enter. Review the VOS permissions and optionally remember consent for 90 days. Canceling keeps the draft. Choose a provider and model, check costs and click Send. Watch the streamed answer and tool names, then ask a follow-up in the same session. Review permissions in Full session and choose Back to chat. Minimizing continues the task. New chat lets you switch models and keeps the previous session in OpenChamber.

Try “Open V-Office and then count my accessible documents”. The workspace matches pages against your own catalog. A named app can add a service hint to the prompt. Work depends on the tools and permissions available to the agent. If a tool is missing, use the app directly. Type “Open app name” for direct navigation or join two names with “and” for split view. Check the full session before retrying an uncertain submission.

In Quick chat, enter a question, choose an authorized chat model and press Enter to send. Shift + Enter adds a line. Use + to attach TXT, Markdown or CSV within the 12,000-character draft limit. Open Assistant at the top right or press Ctrl / ⌘ + Shift + K with workspace focus. Only the draft and last ten messages are sent. The assistant cannot see other windows. Non-local upstreams require confirmation and may incur charges. Stopping the wait may leave inference running.

The assistant uses your authorized same-origin OpenChamber session. Model listing, session creation, prompts, events, history and interrupts use GET model, POST openchamber/sessions, POST session/{id}/prompt, GET event, GET session/{id}/message and POST session/{id}/interrupt under the app runtime API. Stream disconnects fall back to session history without resubmission. The space exposes no new external API.

If no chat model is available, open Models & compute for V-Scheduler node samples and the model catalog. Choose Use in chat or check deployment and permissions in the source app. Shortcuts such as Transcribe & index open two available apps side by side. You choose what to transfer.

## Find tasks and results

In Tasks, filter by source, state, title or ID. Visible workspace views refresh about every 45 seconds outside app windows. Coverage includes the latest Scheduler page, Image Studio jobs, V-Voice transcripts, up to twenty entries per library for the first five HybRAG document libraries and connected meetings. Select a task to see its source status, preview an image, read a transcript or open the app. Expand source errors and check permissions and full history in the original app.

Optionally choose Connect Meeting and enter a read-only key created in Meeting settings. Listing needs meeting.read and minutes also need minutes.read. The key stays in page memory. Disconnect via Manage Meeting or leave the space to clear it.

## Transfer material between apps

In Files, choose or drop one file, or read a transcript in task details and select Send. Choose Chat draft and review before sending. Below a reply choose Send answer to save a Markdown copy to V-Office. Limit each transfer to 20 MiB. PNG, JPEG and WebP can become Image Studio inputs. A HybRAG import may expose content to library members and incur indexing charges. Review the destination before confirming. After a timeout check the destination before retrying.

## Save a project and its windows

Open Projects, enter a name and create the project. Add notes and choose Add to project in task details or beside a file. Open apps in split view, return to Projects and select Save open windows. Restore windows skips missing pages. Notes, references, model choice and page links are local to this account and browser. Projects do not store file copies, chats or unsaved edits. Save drafts before switching. Removing a project leaves source tasks and files intact.
