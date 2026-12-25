# macOS 分发

源码与新版安装包公开在 quickwkq/inkstone，采用 MIT 许可证。quickwkq/inkstone-releases 保留 0.3.2 及更早版本的下载。

## 发布检查清单

在 macOS 13+ 上准备 Xcode Command Line Tools、Node.js 22.12+、rustup 和已登录的 GitHub CLI。Rust 工具链由 rust-toolchain.toml 固定。下列命令从仓库根目录开始，在同一终端执行。任一步失败先停止，查明原因后再继续。

### 1. 确认范围和版本

- [ ] 查看 `gh release list`、远端标签及草稿。记录**上一公开标签**（含预发布版），核对它与当前分支的关系。用 `git diff <上一标签> HEAD` 核实实际差异，特别留意尚未合并的前置 PR。
- [ ] 同步 package.json、package-lock.json、src-tauri 下的 Cargo.toml、Cargo.lock 和 tauri.conf.json。更新 [CHANGELOG](../CHANGELOG.md)。有迁移、最低系统或签名变化时同步[用户指南](PUBLIC-README.md)。
- [ ] 提交并推送待发布分支，在 PR 中写明依赖和验证范围。确认只有预期变更，工作区干净，未跟踪安装包、私人文档、凭据和应用数据。

```sh
npm ci
npm run check:version
npm test
npm run test:native
npm run build
version=$(node -p "require('./package.json').version")
tag="v$version"
commit=$(git rev-parse HEAD)
git status --short
git tag -l "$tag"
git ls-remote origin "refs/tags/$tag"
```

### 2. 固定提交，构建安装包

- [ ] 确认上述测试通过，两个标签查询均无结果。核对远端分支提交与 `$commit` 相同。只在获准发版后推送附注标签。发布后不可移动标签或替换安装包，修复需递增版本。

```sh
git tag -a "$tag" "$commit" -m "Inkstone $tag"
git push origin "refs/tags/$tag"
gh run list --workflow macos.yml --event push --commit "$commit"
```

- [ ] 在[既有工作流](../.github/workflows/macos.yml)中选择 **标签名和 SHA 均匹配** 的运行，记录链接和运行 ID。CI 校验版本并构建 arm64、x64，产物保留 14 天，发布仍需人工确认。等待两个任务均成功。不要混用分支、PR 和标签的产物。
- [ ] 将下方 `RUN_ID` 替换为运行 ID。在独立目录下载两个产物，逐一核对原始清单，合并后应有四个不同文件名和四行摘要。

```sh
work=$(mktemp -d)
(
set -eu
gh run download RUN_ID --dir "$work"
mkdir "$work/publish"
for arch in arm64 x64; do
  dir="$work/Inkstone-mac-$arch"
  (cd "$dir" && shasum -a 256 -c SHA256SUMS.txt)
  cp "$dir/Inkstone-$version-mac-$arch".{dmg,zip} "$work/publish/"
done
LC_ALL=C sort -k2 "$work"/Inkstone-mac-*/SHA256SUMS.txt > "$work/publish/SHA256SUMS.txt"
cd "$work/publish"
test "$(wc -l < SHA256SUMS.txt)" -eq 4
test "$(awk '{print $2}' SHA256SUMS.txt | sort -u | wc -l)" -eq 4
shasum -a 256 -c SHA256SUMS.txt
)
```

本地复现可运行 `npm run dist:all` 和 `npm run checksums`，输出在 release/。正式附件取自同一次标签构建。

### 3. 验收与发布

- [ ] 分别挂载两份 DMG、解压两份 ZIP。对四个 App 执行 `codesign --verify --deep --strict`，用 `plutil` 核对 Info.plist 的版本和图标，用 `lipo -archs` 核对可执行文件为 arm64 或 x86_64。检查实际图标与源文件一致。同架构 DMG 与 ZIP 的应用应一致。
- [ ] 从挂载的 DMG 启动本机可运行的 App，用测试文档检查打开、编辑、阅读、保存和重开。退出并卸载磁盘。分别记录浏览器、本机和 Intel 真机的结果，交叉构建不代表真机验收。
- [ ] 复制[中文发布说明模板](RELEASE_TEMPLATE.md)到 `$work/notes.md`，替换版本占位符。参照 [MarkText](https://github.com/marktext/marktext/releases) 的亮点摘要和 [Zettlr](https://github.com/Zettlr/Zettlr/releases) 的升级提示，先写对用户的影响，只保留本次变化。图片链接固定到本次标签。
- [ ] GitHub [自动生成的发布说明](https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes)按[标签配置](../.github/release.yml)整理已合并 PR。指定上一标签，交叉检查提交、贡献者和差异链接。未合并的 PR 可能缺失，需对照源码补充。
- [ ] 再查同名 Release。已有草稿时核对 ID 并继续该草稿，已公开时停止。当前 ad-hoc 版本只创建 **Pre-release 草稿**。以下命令仅用于首次创建，先替换标题中的亮点。

```sh
gh release create "$tag" --verify-tag --target "$commit" --draft --prerelease \
  --title "墨页 Inkstone $tag · 本次亮点" --notes-file "$work/notes.md" \
  "$work/publish/"*
```

- [ ] 在草稿中复核标签、标题、预发布标记、安装提示和五个附件。核对远端大小与 SHA-256，必要时重新下载比对。确认无误且已获授权后发布这个草稿。公开后验证页面、图片、四个安装包、清单、版本比较和反馈链接，记录最终 Release 与 CI 链接。

## 签名与预发布

Tauri 的 `bundle.macOS.signingIdentity` 显式设为 `-`，对完整 App bundle 做 ad-hoc 签名。仅依赖链接器给 Mach-O 可执行文件生成的签名会导致 bundle 校验失败（`code has no resources but signature indicates they must be present`）。收集安装包前必须通过 `codesign --verify --deep --strict`；发行验收还需挂载 DMG，校验其中的 App 并实际启动。ad-hoc 校验通过不能证明 Gatekeeper 信任或公证通过。

当前不配置 Developer ID 证书或 Apple 公证。架构要求的 ad-hoc 签名不等于 Developer ID 签名。下载页标明“ad-hoc 签名，未经 Developer ID 签名或 Apple 公证的预发布版”，不要宣称通过 Gatekeeper。首次打开按 [Apple 官方说明](https://support.apple.com/en-us/102445)处理，不关闭系统保护。未来签名发行需另行配置 Tauri 的 Apple 签名/公证环境并验证 stapler 和 spctl。

## 0.2 → 0.3 草稿迁移

升级前，在 0.2 Electron 版把每份重要草稿保存为 .md 文件。安装 0.3 后重新打开文件。新版不会自动读取 Chromium localStorage，也不会删除旧版数据。旧版用户数据仍保留在 ~/Library/Application Support/Inkstone。需要找回未保存草稿时，可重新启动旧版安装包。

新版文件关联信息保存在 ~/Library/Application Support/com.quickwkq.inkstone/documents.json；草稿由 WKWebView localStorage 管理。关闭窗口隐藏应用，Dock 可恢复；退出后重新启动可恢复新版草稿。重要文件请另行备份。

## 验收范围

自动化测试覆盖 Markdown 模型、Unicode 文件、原子写入、符号链接、大小与扩展名限制。本机验证 Apple Silicon 包；Intel 包需要 Intel 真机验证。浏览器下载后的 Gatekeeper 体验不等同本地启动验证。没有自动更新或云同步。
