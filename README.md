# VAI Space

VOS 工作台，只发现当前用户可见的应用页面。无应用依赖，无 GPU、主机端口或共享业务存储。工作台由 VOS 静态托管，应用抽屉入口提供本地使用说明。

### VAI build notifications

GitHub Actions reports new VAI product builds to the VAI Feishu group using repository secrets `FEISHU_APP_ID`, `FEISHU_APP_SECRET` and `VAI_FEISHU_CHAT_ID`. Failures include job and step details when available, plus a link to the run. VOS store publication is reported separately by vos-publisher.

For image builds, sync `.github/vai_notify.py` with the source and install Python 3. The build host uses `~/.feishu.json` and resolves the unique VAI group unless `VAI_FEISHU_CHAT_ID` is set. Notification failures preserve the build exit code. Covered scripts: `build_image.sh`.

## Installation and behavior

Install the stable pull package on a space-aware VOS device. Select the CPU profile matching the host. Choose **VAI Space** from the space switcher, or use the drawer guide. The module is served under the host space runtime. Its only container serves a static bilingual launch page with a memory cap and no published ports. No app dependencies, model downloads, external fonts, telemetry or database.

[中文指南](ictrek.app/src/README.zh-CN.md) · [English guide](ictrek.app/src/README.en.md)

## Integration

The host supplies an account-filtered catalog via `ctx.platform.apps.list()`. Only same-origin embedded pages are eligible. User favorites and up to 24 page references are stored per account in the space storage. The host handles the iframe bridge. The workspace has no public business API and does not forward credentials. Deep links use `#/space/com.ictrek.vai.workspace/app/<appId>/<pageId>`. Unavailable pages return to the library.

## Development

On a synchronized build host with Node, Playwright and Chromium run `node tests/workspace.cjs` (optional CHROMIUM executable path). The launcher needs Go with embed support, Docker Buildx, Python 3, registry login and the approved Feishu build configuration. Publish only changed launcher images on native hosts:

- AMD64 / amd-cpu — `bash build_image.sh --sheet AMD_with_cuda --images vai-space`
- ARM64 / arm-cpu — `bash build_image.sh --sheet ARM_without_cuda --images vai-space`

Run `bash ictrek.app/scripts/update_version.sh X.Y.Z` on clean main after both images are verified. CI packages the static space, sets the entry digest, verifies the pull archive and requests stable distribution. Do not replace historical tags or packages.

若首次打开一直加载，点「在系统空间打开」，在新标签页核对授权请求。授权后可留在该页使用，或保存编辑后返回工作台重新加载当前页面。
