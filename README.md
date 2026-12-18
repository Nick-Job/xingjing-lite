# 星镜工作室 1.3.1

星镜是一款在本机运行的 2D 虚拟形象工作室。用摄像头捕捉表情，用麦克风驱动口型，也可以把角色、键盘和鼠标一起输出到 OBS。

![星镜角色与 Mac 紧凑键盘、银白鼠标的最新版实机截图](docs/xingjing.png)

## macOS 桌面版

桌面版位于 `/Applications/星镜.app`，使用 Electron 承载星镜界面，并通过原生 macOS 事件监听提供跨应用联动。

- **全局键盘联动**：在其他应用中按下 A–Z 时，星镜中对应键帽实时弹起；松开后保留约 100ms 再消失。只展示按键状态，不保存输入内容。
- **全局鼠标联动**：在其他应用中移动鼠标或点击左、中、右键时，桌面上的虚拟鼠标同步移动和按下。
- **权限与恢复**：首次开启时检查「输入监控」权限并提供系统设置引导。监听中断、权限撤销或进程退出后会停止展示并提示。
- **原生窗口**：移除白色标题栏，界面顶部与窗口融为一体，保留 Mac 红黄绿按钮与拖动区域。隐藏设置时同步隐藏窗口按钮。
- **本地处理**：摄像头、麦克风、模型和键鼠状态均在本机处理，不保存输入历史。

首次使用请在「系统设置 → 隐私与安全性 → 输入监控」中允许「星镜」，然后重启应用并打开对应的全局联动开关。

## 键鼠展示

在「直播」中开启「键鼠展示」，角色前方会出现星镜配色的 Mac 紧凑键盘和鼠标。键盘朝向角色，悬浮键帽朝向观众，保留 63 个常用键。网页版仅在当前网页获得焦点时响应键盘，并提供跨应用聚合提示；完整全局键鼠联动使用 macOS 桌面版。

展示期间暂停 F、C 和数字快捷键。进入「角色」编辑会关闭展示。OBS 会看到按键，输入敏感内容前请关闭整个键鼠展示开关。仅关闭悬浮键帽仍会显示键位高亮。

## 启动与构建

网页版可双击「启动星镜.command」，或在项目根目录执行 `node server.cjs` 后打开控制页。需要 Node.js 22.17+ 和 Chrome。详见 [使用说明](使用说明.txt)。

前端、服务端及构建脚本在 `source/work/lite`，运行时在 `source/packages/runtime`。重新构建网页请在 `source` 目录运行 `npm ci` 和 `npm run build`。

macOS 桌面端的窗口、媒体权限、原生键鼠监听和打包脚本在 `mac/`。构建前需准备包含 Electron 运行时的基础应用，然后运行 `mac/package.sh /Applications/星镜.app`。脚本会编译 `Keycaps.swift`、同步网页与服务端资源、更新版本并重新签名。详见 [mac/README.md](mac/README.md)。

## 来源与许可

基于 [Mesh Avatar Studio](https://github.com/shinshin86/mesh-avatar-studio/tree/a1ce643ae4215cbb236e6aead13dd15382add43c) 重构界面与人物，保留 [MIT 许可](Mesh-Avatar-Studio-LICENSE)。全局键鼠的只读事件监听方案参考 [BongoCat](https://github.com/ayangweb/bongocat) 的 macOS 原生实现。识别模型见 [MediaPipe 说明](web/mp/README.md)，其他依赖许可见 ws-LICENSE 和 fflate-LICENSE。角色及衍生素材单独保留。
