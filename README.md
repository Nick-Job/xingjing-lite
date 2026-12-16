# 星镜工作室 1.2.1

星镜是一款在本机运行的 2D 虚拟形象工作室。用摄像头捕捉表情，用麦克风驱动口型，也可以把角色、键盘和鼠标一起输出到 OBS。

![星镜角色与 Mac 紧凑键盘、薄荷绿鼠标的全屏实机截图](docs/xingjing.png)

## 键鼠展示

在「直播」中开启「键鼠展示」，角色前方会出现星镜配色的 Mac 紧凑键盘和鼠标。键盘朝向角色，悬浮键帽朝向观众。保留 63 个常用键，包括 ⌘、⌥、⌃、⇧ 和方向键。网页聚焦时，按键会高亮并弹起，也可点击画面里的键帽演示。最多同时显示 8 个悬浮键帽。系统和浏览器保留的按键可能无法传到网页。

展示期间暂停 F、C 和数字快捷键。进入「角色」编辑会关闭展示。切换至其他应用后停止响应。OBS 会看到按键，输入敏感信息前请关闭整个键鼠展示开关。仅关闭悬浮键帽仍会显示键位高亮。

## 启动与构建

Mac 双击「启动星镜.command」，或在项目根目录执行 `node server.cjs` 后打开 [控制页](http://127.0.0.1:5216/)。需要 Node.js 22.17+ 和 Chrome。详见 [使用说明](使用说明.txt)。

前端、服务端及构建脚本在 `source/work/lite`，运行时在 `source/packages/runtime`，眼部图层重建工具在 `source/tools`。重新编译请在 source 目录运行 `npm ci` 和 `npm run build`。编译时沿用 web 下的媒体资源。

基于 [Mesh Avatar Studio](https://github.com/shinshin86/mesh-avatar-studio/tree/a1ce643ae4215cbb236e6aead13dd15382add43c)，保留 [MIT 许可](Mesh-Avatar-Studio-LICENSE)。识别模型见 [MediaPipe 说明](web/mp/README.md)，其他依赖许可见 ws-LICENSE 和 fflate-LICENSE。角色及衍生素材单独保留。
