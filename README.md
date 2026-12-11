# 秋日小镇 AutumnTown V8.9.21 — GitHub / Cloudflare Pages

基于用户提供的 GitHub-Cloudflare-Pages-Web-Template-v1.0，默认 online 模式。原 V8.9.21 的 14 个连续场景、480 个登记入口、22 个故事演员、Niko、交通、湖面、署名及全屏纯净模式保留。无 npm 运行时第三方依赖，原 PNG 逐文件保留。将原单 HTML 内联 importmap 与 Base64 解包为相对路径外置模块和 PNG，避免单文件过大。

## GitHub Pages（推荐）
1. 将仓库 ZIP 解压，将**全部内容**提交至 GitHub 仓库的 `main`，包含隐藏目录 `.github/`。不要把 ZIP 本身当作网站入口。GitHub 网页上传可能遗漏隐藏文件，优先使用 GitHub Desktop 或 Git。
2. Settings → Pages → Build and deployment → Source 选择 **GitHub Actions**。
3. Actions 运行 `Deploy AutumnTown V8.9.21`（push main 自动触发，也支持手动运行）。成功后在 Settings → Pages 查看实际地址。支持仓库子路径，不写死用户名或域名。

```sh
# 在解压后的目录，且已安装 Git/Node 22.15+ 时
npm ci --ignore-scripts
npm test
npm start
# 如创建空远程仓库后，按实际 URL 使用 git remote add origin ...
```

## Cloudflare Pages（同仓库）
选择连接 GitHub 仓库，Production branch `main`，Framework preset `None`，Build command `npm run build`，Build output directory `dist`，Root directory 留空，Node 22。也可直接上传另附的 `AutumnTown_V8.9.21_Cloudflare_Direct.zip`（其根部是 index.html），无须构建。Pages 的 `_headers` 对未加哈希的资源设置重新验证。GitHub Pages 不读取 Cloudflare 专用 `_headers`。

## 在线/PWA
默认 online，无新 Service Worker 注册；同 scope 的既有旧 sw.js 按模板安全退役。只有需要离线时才在 pages.config.json 将 mode 改为 pwa，再 `npm test` 并发布。PWA 清单含全部原始运行资源，体积较大，设备首次安装与真实离线性能仍待实测。网页版仍使用原引擎操作：鼠标拖动、滚轮、方向键、点击；现代触控浏览器支持 Pointer Events。保持原纯净 UI 与原署名，未加入小红书平台 API。

## 验证边界
本地 npm ci/test 已通过，包含根路径与子路径的模拟 Worker 测试。当前沙箱浏览器不允许访问本地 HTTP 或测试域名，因此业务运行测试以离线注入本地文件的测试脚手架完成：14 场景访问、480 API 激活、22 故事演员、0 页面异常及运行资源错误。不是实际 GitHub 或 Cloudflare 发布验证，不是全部真实鼠标点击验收。部署后检查网络 404、子路径、触控、缓存及真机性能。未登录用户账户或创建远程仓库。原 V8.9.21 的遗留验收限制仍然适用。
