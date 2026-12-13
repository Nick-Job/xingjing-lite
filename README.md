# 星镜轻量版 · Xingjing Lite

用摄像头驱动头部动作和表情，用麦克风控制口型。支持单独使用麦克风、原生画质、30 / 60 FPS 切换和 OBS 透明输出。摄像头和麦克风数据在本机处理。

![星镜角色预览](原生画质局部.png)

## 在 Mac 上运行

1. 从 [Releases](https://github.com/Nick-Job/xingjing-lite/releases/latest) 下载 `Xingjing-Lite-macOS.zip` 并解压，或克隆这个仓库。
2. 安装 Node.js 22.17 或更高版本和 Google Chrome。已包含编译后的网页、服务端和面捕资源。
3. 双击 `启动星镜.command`，保留终端窗口。也可在项目根目录执行 `node server.cjs`，用 Chrome 打开 [本机控制页](http://127.0.0.1:5216/)。
4. 按需开启摄像头和麦克风。正视镜头，闭嘴放松，按 C 校准。按 F 全屏，Esc 退出。用完后在启动终端按 Control + C 停止服务。

## OBS

保留控制页，添加浏览器源并使用 `http://127.0.0.1:5216/?obs`。建议尺寸 1080 × 1080，帧率与控制页、OBS 视频设置保持一致。画面帧率和面捕识别频率分别统计，实际效果取决于设备和负载。

## 编辑和构建

- [使用说明](使用说明.txt) 包含设备、麦克风增益和画质设置。
- 将 `星镜精修.mavatar` 导入 Mesh Avatar Studio，或解压 `精修工程.zip` 获取角色工程。修改后同步更新 `web/rig.json` 和 `web/built/`。
- 应用源码位于 `source/work/lite/`。重新构建需保留仓库目录结构和角色资源，在仓库根目录执行以下命令。

```sh
cd source
npm ci
npm run build
cd ..
node server.cjs
```

## 来源与许可

基于 [Mesh Avatar Studio](https://github.com/shinshin86/mesh-avatar-studio/tree/896edef9132d5a7be5a5defb6972905b8a71bff6) 的运行时和追踪代码，保留 [MIT 许可](Mesh-Avatar-Studio-LICENSE)。面捕使用 [MediaPipe](web/mp/README.md) 及其 [Apache 2.0 许可](web/mp/LICENSE)。其他依赖见 [ws](ws-LICENSE) 和 [fflate](fflate-LICENSE)。

本仓库包含角色原画衍生素材和可编辑工程。第三方代码许可不授予角色素材使用权。
