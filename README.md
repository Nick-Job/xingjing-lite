# 星镜工作室 1.3.5

星镜是一款在本机运行的 2D 虚拟形象工作室。用摄像头捕捉表情，用麦克风驱动口型，也可以把角色、键盘和鼠标一起输出到 OBS。

![星镜角色与 Mac 紧凑键盘、银白鼠标的最新版实机截图](docs/xingjing.png)

## 三平台下载

三平台构建统一使用 Electron 43.4.0，可从 [GitHub Releases](https://github.com/Nick-Job/xingjing-lite/releases/tag/v1.3.5) 下载：

| 平台 | 文件 | 使用方式 |
| --- | --- | --- |
| Apple Silicon Mac | `Xingjing-1.3.5-AppleSilicon-Mac.zip` | 解压后把 `星镜.app` 拖入「应用程序」 |
| Intel Mac | `Xingjing-1.3.5-Intel-Mac.zip` | 解压后把 `星镜.app` 拖入「应用程序」 |
| Windows x64 | `Xingjing-1.3.5-Windows-x64.zip` | 解压后进入 `Xingjing` 文件夹，运行 `Xingjing.exe` |

macOS 安装包使用固定的本地代码签名证书，输入监控授权绑定到证书而不是每次构建的二进制哈希，首次允许后可跨版本保留；未做 Apple Developer ID 公证。macOS 首次打开如被拦截，请在 Finder 中右键应用并选择「打开」；Windows 如出现 SmartScreen，请选择「更多信息 → 仍要运行」。

## 桌面版

桌面版使用 Electron 承载星镜界面，并通过系统级只读事件监听提供跨应用联动。macOS 使用主进程内的原生 N-API `CGEvent` 监听模块，Windows 使用 N-API 预编译的 `uiohook-napi`。

- **全局键盘联动**：启动星镜后自动生效，无开关。在其他应用中按下键盘上的全部 63 个键——字母、数字、符号、空格、回车、删除、Tab、Esc、⌘、⌥、⌃、⇧、Caps Lock 和方向键——星镜中对应键帽都会实时高亮并弹起；松开后保留约 100ms 再消失。只展示按键状态，不保存输入内容。
- **全局鼠标联动**：启动星镜后自动生效，无开关。在其他应用中移动鼠标或点击左、中、右键时，桌面上的虚拟鼠标同步移动和按下。
- **权限与恢复**：macOS 首次开启时检查「输入监控」权限并提供系统设置引导；Windows 在普通桌面会话中无需管理员权限。监听中断、权限撤销或进程退出后会停止展示并提示。
- **原生窗口**：移除白色标题栏，界面顶部与窗口融为一体。macOS 保留红黄绿按钮，Windows 使用系统标题栏控制区，隐藏设置时同步避让窗口按钮。
- **本地处理**：摄像头、麦克风、模型和键鼠状态均在本机处理，不保存输入历史。

macOS 首次使用请在「系统设置 → 隐私与安全性 → 输入监控」中允许「星镜」，然后重启应用；之后安装使用同一签名身份的更新无需重新授权。Windows 若以管理员身份运行了其他程序，普通权限下的星镜可能无法观察那些窗口中的输入。全局键鼠联动默认自动开启。

## 直播捕获窗

在控制台「直播」页点击「打开直播捕获窗」，会创建一个独立的「星镜 · 直播画面」窗口。抖音直播助手请捕获这个窗口，不要捕获控制台。控制台随后可以最小化、隐藏或关闭，直播画面、摄像头面捕、麦克风口型以及默认开启的全局键鼠联动会继续运行。

捕获窗默认使用绿幕背景，便于直播助手做色度键抠图。控制台可以在「绿幕 / 透明」之间切换捕获窗背景。捕获窗不能被最小化，也不要将整个应用从 Dock 隐藏；如果通过系统菜单隐藏了应用，星镜会自动恢复捕获窗。

## 键鼠展示

在「直播」中开启「键鼠展示」，角色前方会出现星镜配色的桌面紧凑键盘和鼠标。键盘朝向角色，悬浮键帽朝向观众，保留 63 个常用键。展开键鼠选项后可以调整「整体缩放」，范围 60%–160%，人物、键盘、鼠标与悬浮键帽会一起缩放，并同步到直播捕获窗；该值会自动保存。下方的「键鼠缩放」范围 50%–150%，默认 90%，只缩放键盘和鼠标（含悬浮键帽），人物大小不变，也会同步到直播捕获窗并自动保存。网页版仅在当前网页获得焦点时响应键盘，并提供跨应用聚合提示；完整全局键鼠联动使用 macOS 或 Windows 桌面版。

展示期间暂停 F、C 和数字快捷键。进入「角色」编辑会关闭展示。OBS 会看到按键，输入敏感内容前请关闭整个键鼠展示开关。仅关闭悬浮键帽仍会显示键位高亮。

## 启动与构建

网页版可双击「启动星镜.command」，或在项目根目录执行 `node server.cjs` 后打开控制页。需要 Node.js 22.17+ 和 Chrome。详见 [使用说明](使用说明.txt)。

前端、服务端及构建脚本在 `source/work/lite`，运行时在 `source/packages/runtime`。重新构建网页请在 `source` 目录运行 `npm ci` 和 `npm run build`。

桌面端窗口、媒体权限和键鼠监听代码在 `mac/`，Windows 打包脚本与资源在 `windows/`。在项目根目录执行：

```bash
npm ci --ignore-scripts
bash build-release.sh
```

脚本会校验 Electron 官方运行时的 SHA-256，并生成 `dist/星镜-AppleSilicon-Mac.zip`、`dist/星镜-Intel-Mac.zip` 和 `dist/星镜-Windows-x64.zip`。发布到 GitHub Release 时使用对应的 ASCII 资产名 `Xingjing-1.3.5-*.zip`。也可以分别运行 `mac/package-release.sh arm64|x64` 与 `windows/package-release.sh`。`mac/package.sh /Applications/星镜.app` 仅用于把当前源码更新到本机安装版。详见 [mac/README.md](mac/README.md)。

桌面版的已保存角色写入系统用户数据目录下的 `models`，不再写入签名应用内部；网页版仍使用项目根目录的 `models`。

## 来源与许可

基于 [Mesh Avatar Studio](https://github.com/shinshin86/mesh-avatar-studio/tree/a1ce643ae4215cbb236e6aead13dd15382add43c) 重构界面与人物，保留 [MIT 许可](Mesh-Avatar-Studio-LICENSE)。全局键鼠的只读事件监听方案参考 [BongoCat](https://github.com/ayangweb/bongocat)，macOS 使用主进程内的原生 N-API `CGEvent` 模块，Windows 使用 [uiohook-napi](https://github.com/SnosMe/uiohook-napi)（随包附 MIT 许可）。识别模型见 [MediaPipe 说明](web/mp/README.md)，其他依赖许可见 ws-LICENSE 和 fflate-LICENSE。角色及衍生素材单独保留。
