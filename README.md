# 预冷库远程监控页（GitHub Pages）

1. 新建仓库（Public），例如 precool-monitor。
2. 把本目录的 index.html 上传到仓库根目录。
3. 仓库 Settings → Pages → Build and deployment：
   - Source: Deploy from a branch
   - Branch: main / 目录 /(root) → Save。
4. 等 1–2 分钟，访问：https://<你的用户名>.github.io/precool-monitor/
5. 页面默认数据源 = MQTT 实时，主题 precool/yibin-tea-2026/a7f3/YC-LK-01/frame，Broker wss://broker.emqx.io:8084/mqtt。

注意：
- 打开页面时必须能上外网（4G/家里 WiFi），否则 WSS 连不上。
- 状态栏显示「MQTT 实时 · …」即成功；显示「MQTT 错误」请把该行文字截图发我。
- 更换主题/ Broker：右上「连接配置」里改，点「保存并应用」。
