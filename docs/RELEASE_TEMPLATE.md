<!-- 标题用「墨页 Inkstone vVERSION · 用户可感知的变化」。把 VERSION、PREVIOUS 替换为不带 v 的版本号。
用一两句话写出本版对读者的影响。只保留有内容的分类，必要时用标签固定的图片展示变化。
核实最低系统、签名状态、迁移要求和真机覆盖。删除注释和占位符。 -->

本次亮点

## 下载与安装

适用于 macOS 13 或更高版本。在「 → 关于本机」查看芯片或处理器，任选一种格式。

| 你的 Mac | DMG | ZIP |
| --- | --- | --- |
| Apple Silicon（M 系列） | [arm64.dmg](https://github.com/quickwkq/inkstone/releases/download/vVERSION/Inkstone-VERSION-mac-arm64.dmg) | [arm64.zip](https://github.com/quickwkq/inkstone/releases/download/vVERSION/Inkstone-VERSION-mac-arm64.zip) |
| Intel | [x64.dmg](https://github.com/quickwkq/inkstone/releases/download/vVERSION/Inkstone-VERSION-mac-x64.dmg) | [x64.zip](https://github.com/quickwkq/inkstone/releases/download/vVERSION/Inkstone-VERSION-mac-x64.zip) |

升级前请保存重要草稿并退出旧版。打开 DMG 或解压 ZIP，将 Inkstone 拖入「应用程序」并替换旧版。[从 0.2 升级](https://github.com/quickwkq/inkstone/blob/vVERSION/docs/DISTRIBUTION.md)前请先将草稿另存为 .md 文件。

当前预发布版采用 ad-hoc 签名，没有 Developer ID 签名或 Apple 公证，macOS 可能阻止打开。请核实来源并参阅 [Apple 说明](https://support.apple.com/zh-cn/102445)。

## 校验下载

将 [SHA256SUMS.txt](https://github.com/quickwkq/inkstone/releases/download/vVERSION/SHA256SUMS.txt) 与下载的安装包放在同一目录。在该目录打开终端，按实际下载的文件名修改第一行。

```sh
file='Inkstone-VERSION-mac-arm64.dmg'
awk -v f="$file" '$2 == f' SHA256SUMS.txt | shasum -a 256 -c -
```

确认输出为对应文件名和 `OK` 后再安装。

[版本差异](https://github.com/quickwkq/inkstone/compare/vPREVIOUS...vVERSION) · [反馈问题](https://github.com/quickwkq/inkstone/issues/new)
