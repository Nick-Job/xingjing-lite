# 星镜桌面端

桌面端在 Electron 窗口中运行同一套星镜界面。macOS 使用主进程内的原生 N-API 模块，Windows 使用 `uiohook-napi`，两者都补齐全局键鼠联动；摄像头和麦克风继续由 Electron/Chromium 的本机媒体链路处理。

## 全局键鼠

- 应用启动后自动开启全局键盘与鼠标联动，界面不提供开关。
- macOS 的 `native-hook.mm` 编译为 `.node` 模块并加载到 Electron 主进程，直接以主应用身份使用 `CGEvent.tapCreate` 创建 HID 层只读监听；不启动额外监听进程，也不拦截、不转发或不修改用户输入。
- Windows 通过 `uiohook-napi` 的 N-API 预编译模块监听 A–Z 与鼠标按键，坐标由 Electron 主屏幕信息换算；不记录输入历史。
- 键盘只展示 A–Z 的按下与松开状态。松开后键帽保留约 100ms，不保存历史或输入文本。
- 鼠标通过同一只读事件流更新位置和左、中、右键状态。
- 启动前检查「输入监控」权限；监听被系统暂停、权限被撤销或进程意外退出时会停止展示并提示处理。
- 安全输入开启、锁屏、休眠、隐藏窗口、切换页面或退出时会清空按键状态。
- 桌面端会覆盖网页版的聚合提示，直接显示真实字母键。

首次使用请在「系统设置 → 隐私与安全性 → 输入监控」允许「星镜」，随后重启应用。

## 窗口

控制台使用无白色标题栏的原生一体化外观。macOS 保留红黄绿窗口按钮、拖动区和全屏操作，隐藏设置时窗口按钮也会隐藏；Windows 使用标题栏覆盖控制区。

「直播捕获窗」是独立的「星镜 · 直播画面」窗口，供抖音直播助手做窗口捕获。控制台可以最小化、隐藏或关闭，捕获窗会保持未最小化并继续接收面捕、口型与键鼠状态。捕获窗使用绿幕或透明背景，且不会随控制台一起最小化。

## 构建

网页和服务端由上一级目录的 `source/work/lite` 构建。发布版在仓库根目录执行：

```bash
npm ci --ignore-scripts
bash build-release.sh
```

该命令会校验 Electron 43.4.0 官方运行时的 SHA-256，分别编译 Apple Silicon 与 Intel 的 `native-hook.node`，为 Windows 应用图标和版本资源，并在 `dist/` 生成三个 ZIP。

也可以单独构建某个平台：

```bash
bash mac/package-release.sh arm64
bash mac/package-release.sh x64
bash windows/package-release.sh
```

`package.sh /Applications/星镜.app` 只用于把当前源码更新到本机已有的 Electron 安装版，不作为干净发布构建使用。当前分发版本为 1.3.4。

## 保存位置

桌面端启动时把模型目录设为 Electron `userData/models`。macOS 位于 `~/Library/Application Support/星镜/models`，Windows 位于 `%APPDATA%/星镜/models`。应用资源目录保持只读，不会因保存角色而破坏 macOS 签名。
