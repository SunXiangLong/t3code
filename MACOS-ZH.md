# macOS 中文定制分支

`SunXiangLong/t3code` 的 `main` 分支跟踪官方源码，`macos-zh` 分支保留个人定制。只在本机打包。不要往 Git 仓库提交安装包、签名材料或本机配置。

- 未选择语言时使用简体中文，保留已选语言。
- 点击工作台右上角的月亮调节背景亮度、自然眨眼和睁眼开屏。启用系统「减弱动态效果」时停用动画。
- 在应用菜单中选择「登录 Mac 时打开 T3 Code」管理登录项。
- 停用产品使用统计和内置中继追踪导出。用户自行配置的 OTLP、模型服务和更新请求仍可联网。

## 同步源码

只在干净的定制工作区操作。首次从个人仓库克隆时，选择 `macos-zh` 分支，并添加名为 `upstream` 的官方远端 `https://github.com/pingdotgg/t3code.git`。已有工作区用 `git remote -v` 核对 `origin` 指向自己的 fork。

```sh
git switch macos-zh &&
git fetch origin &&
git merge --ff-only origin/macos-zh &&
git fetch upstream main &&
git push origin refs/remotes/upstream/main:refs/heads/main &&
git merge --no-edit upstream/main
```

若同步失败，先检查分叉或解决冲突，再继续测试。不要强推覆盖已有提交。

## 在 Apple Silicon 上打包

按当前 `package.json` 使用对应的 Node.js 和 pnpm，安装支持 Rust 2024 edition 的工具链及 Xcode 命令行工具。每次沿用同一个上游版本时递增 `zh` 后的构建序号，避免重复版本号。

```sh
revision=2 &&
pnpm install --frozen-lockfile &&
pnpm exec vp test run apps/desktop/src/window/DesktopApplicationMenu.test.ts \
  apps/server/src/telemetry/AnalyticsService.test.ts apps/web/src/lib/runtime.test.ts \
  packages/client-runtime/src/authorization/remote.test.ts packages/contracts/src/settings.test.ts &&
version="$(node -p 'require("./apps/desktop/package.json").version')" &&
out="$(mktemp -d "$HOME/Downloads/t3-macos-zh.XXXXXXXX")" &&
pnpm exec node scripts/build-desktop-artifact.ts --platform mac --target dmg --arch arm64 \
  --build-version "${version}-zh.${revision}" --output-dir "$out"
```

用 `hdiutil verify` 验证 DMG，挂载后用 `codesign --verify --deep --strict` 检查应用，并使用隔离的配置目录验证中文、工作台背景和设置保存。完成后用 `git push origin macos-zh` 推送定制分支，再用 `git rev-list --left-right --count HEAD...origin/macos-zh` 核对两端均为零。
