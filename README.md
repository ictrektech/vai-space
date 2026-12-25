# VAI Space

VOS 工作台，只发现当前用户可见的应用页面。无应用依赖，无 GPU、主机端口或共享业务存储。工作台由 VOS 静态托管，应用抽屉入口提供本地使用说明。

### VAI build notifications

GitHub Actions reports new VAI product builds to the VAI Feishu group using repository secrets `FEISHU_APP_ID`, `FEISHU_APP_SECRET` and `VAI_FEISHU_CHAT_ID`. Failures include job and step details when available, plus a link to the run. VOS store publication is reported separately by vos-publisher.

For image builds, sync `.github/vai_notify.py` with the source and install Python 3. The build host uses `~/.feishu.json` and resolves the unique VAI group unless `VAI_FEISHU_CHAT_ID` is set. Notification failures preserve the build exit code. Covered scripts: `build_image.sh`.

## Installation and behavior

Install the stable pull package on a space-aware VOS device. Select the CPU profile matching the host. Choose **VAI Space** from the space switcher, or use the drawer guide. The module is served under the host space runtime. Its only container serves a static bilingual launch page with a memory cap and no published ports. No app dependencies, model downloads, external fonts, telemetry or database.

[中文指南](ictrek.app/src/README.zh-CN.md) · [English guide](ictrek.app/src/README.en.md)

## AI 工作台

从「工作台」发起对话，或在任意应用上方打开「AI 助手」。进入「任务中心」可读取转写稿并经「传递」加入草稿，回答可另存到 V-Office。项目按浏览器与账号保存引用、笔记和分屏入口。未安装的服务不会被自动添加。参见中英文指南中的授权、范围与费用说明。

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
