# AutumnTown V9.1.1 — Day & Night Edition

秋日小镇 · 昼夜四季光影版（秋季绘本场景，未新增春夏冬季素材）

以 V9.0.0 GitHub 运行工程为基线，使用 V8.9.21 美术母版补充光照遮罩。保留 14 个场景、480 个交互入口、原故事角色与站点（清扫车改为循环）、617 个图集区域以及原 40 个 WebP 文件。

## 如何运行

需要 Node.js 22.15 或更高版本，无第三方 npm 运行依赖。

```sh
npm ci --ignore-scripts
npm test
npm start
```

打开 `http://127.0.0.1:8000/`。`npm test` 结束时已经生成线上版 `dist/`。也可以单独执行 `npm run build` 后启动。不要双击 HTML（ES Module 需要 HTTP/HTTPS）。

## 操作

- 默认游戏时间 08:00；现实 240 秒 = 游戏 24 小时，1 秒 = 游戏 6 分钟。隐藏浏览器页面或暂停时停止世界时钟，不补算后台时间。
- 右上角显示当前世界时间与全天进度，点击 `⋯` 可展开时间滑块、暂停/继续、存档导出/导入。时间跳转不改变人物故事速度，不补播历史报时。
- 点击灯具进行原交互；展开右上角设置后，当前已选光源可设自动、强制开启或强制关闭。纯灯具按点击切换照明；机械窗、车辆、功能设备原有动作保持独立。自动照明不增加发现进度。功能性设备跟随自身工作状态。
- 拖动或滚动地图移动视口；原有场景、故事队伍、Niko 探索继续保留。旧存档可导入，旧版没有世界时间时从08:00开始。

## V9.1.1 热修复

修复树屋猫低清合成贴图、公园灯双面发光、维修坑照明、加油站及鱼店、咖啡厅、栗子车夜间照明。前景两辆红车按全城连续世界坐标行驶，清扫车保留原停靠点并循环；真正停放车辆不受影响。见 `docs/HOTFIX-V9.1.1.md`。

## 部署

- GitHub Pages：解压源代码包到仓库根目录，保留 `.github/`。Settings → Pages → Source 选择 GitHub Actions。工作流会自动执行测试、构建和部署 `dist/`。
- Cloudflare Pages（GitHub 连接）：构建命令 `npm run build`，构建输出目录 `dist`，Node.js 22.15+。
- Cloudflare Pages（Direct Upload）：上传同批交付的 `Cloudflare-Pages.zip`，其 `index.html` 位于压缩包根目录。不要直接上传源码压缩包作为静态站点。
- 默认线上版不会新注册 Service Worker；保留原有退役旧 Worker 机制。需要 PWA 时执行 `npm run build:pwa` 后部署 `dist/`。缓存 namespace 故意沿用旧标识，内容哈希会更新版本，以便同 scope 的旧 PWA 缓存迁移并避免无谓残留；存档 schema/edition 也保留兼容标识。

## 光照与性能

统一世界时钟驱动自然光、42 个静态交互光源、79 个背景玻璃选区、25 个背景灯具（含新增3个顶灯）、28 个移动光源；5 个钟表动态指针，30 个功能设备工作照明。55 个室内区域、13 个保守实体阻挡、4 个岸边反射来源以及原有 5 只水鸟倒影。自动整点视觉报时 07:00–22:00，不添加声音。遮罩及灯光属于绘本艺术近似，不是完整物理光线追踪。

高清档 23 张场景/图集文件合计 8,557,554 字节，轻量档 5,451,592 字节（不含封面、页面和代码）。由图像尺寸估算 RGBA 解码内存分别约 210.1 MiB、96.8 MiB；不含 Canvas、浏览器和 GPU 内存。实际性能因设备而异，未获得真实终端帧率。

## 验收状态

`npm test` 全部通过，包含 Stage 1–6 的专项单元测试、在线/PWA 构建、缓存迁移、617 个图集区域及 Stage 7 的实际 runtime.js 执行测试（记录式 DOM/Canvas 测试替身）。后者覆盖桌面112个场景时段、手机224个视口、两档各13处接缝与480条交互调用；模拟时钟完成3个240秒循环并验证存档、午夜及前后台暂停。

**重要：当前执行环境的 Chromium 本地 HTTP 导航返回 ERR_BLOCKED_BY_ADMINISTRATOR，未完成真实浏览器动态视觉验收、112张实际截图、真实240秒长跑和实际手机性能测试。** 本版是完成代码与自动化测试的发布候选交付，不等同于已完成全部实机验收。参见 `docs/RELEASE-VALIDATION.md`。允许本地导航的电脑可执行 `python tests/day-night-browser.py` 和 `python tests/day-night-visual.py`（需安装 Playwright / Chromium；可设置 CHROMIUM_PATH）。后者自动保存每种设备档112张实际截图及亮度统计，仍需人工逐张检查。

## 美术重建

`site/assets/day-night/` 包含生成好的遮罩及钟面图集，无需另外获取资源即可运行。重新生成需解压原附件 `AutumnTown_V8.9.21_Complete_Source.zip`，向 `scripts/build-sky-masks.py`、`scripts/build-static-lights.py`、`scripts/build-clock-faces.py` 传入其中 `standalone_source` 的路径。需要 Python、Pillow、NumPy、CairoSVG。重建后应同步核对 `folio-loader.js` 的新增 PNG 字节权重及离线清单。原始 104 MB 美术母版不重复包含在本次运行源码包中。

详见 `docs/DAY-NIGHT-ROADMAP.md`（各阶段实施记录）、`docs/light-audit-v9.1.csv`（480个入口登记审计）、`docs/RELEASE-VALIDATION.md`（最终验收及限制）。
