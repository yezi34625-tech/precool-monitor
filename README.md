# 预冷库远程监控页（GitHub Pages）

1. 新建仓库（Public），例如 precool-monitor。
2. 把本目录的 index.html 与 precool3d.html 一起上传到仓库根目录（两者必须同目录：点「3D 展演」时弹层会载入同目录的 precool3d.html；缺了它会在弹层提示未找到）。
3. 仓库 Settings → Pages → Build and deployment：
   - Source: Deploy from a branch
   - Branch: main / 目录 /(root) → Save。
4. 等 1–2 分钟，访问：https://<你的用户名>.github.io/precool-monitor/
5. 页面默认数据源 = MQTT 实时，主题 precool/yibin-tea-2026/a7f3/YC-LK-01/frame，Broker wss://broker.emqx.io:8084/mqtt。
6. 3D 页（`precool3d.html` 独立打开）也默认直连同一 MQTT Broker / 主题：徽标变为「实机数据 · MQTT」、分区详情出现「MQTT 实时」行即成功；3D 页「更多控制 → 数据」里的「配置 / 重连」可改 Broker 与主题，或用 URL 参数 `?broker=...&topic=...` 覆盖，`?src=sim` 切回离线演示。从监控页点「3D 展演」打开弹层时，3D 页仍由监控页 postMessage 推帧（不走自身 MQTT）。

注意：
- 打开页面时必须能上外网（4G/家里 WiFi），否则 WSS 连不上。
- 状态栏显示「MQTT 实时 · …」即成功；显示「MQTT 错误」请把该行文字截图发我。
- 更换主题/ Broker：右上「连接配置」里改，点「保存并应用」；3D 页在「更多控制 → 数据 → 配置」里改。
