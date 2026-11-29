# 副本的独立共享相册

网页部署在 `hutaohh1/starlit-christmas-copy` 的 GitHub Pages；访客照片和 `photos.json` 保存在此仓库独立的 `album` 分支。与原版一样，Cloudflare Worker 只负责接收访客请求、验证照片并安全写入 GitHub；Worker 的 GitHub 写入令牌不进入网页或仓库。

三个网页版本共用本相册。访客不需要 GitHub 账号。上传照片公开展示；最多保存 64 张照片，每个 IP 每分钟最多 5 次上传或删除。上传者只能摘下自己上传的照片。

## 一次性配置

1. 在本仓库创建细粒度个人访问令牌：只选择 `hutaohh1/starlit-christmas-copy`，仅授予 `Contents: Read and write`。
2. 在项目根目录运行 `npx wrangler secret put GITHUB_TOKEN --config backend/wrangler.jsonc`，在终端提示中粘贴令牌。
3. 运行 `npm run build`，再运行 `npx wrangler deploy --config backend/wrangler.jsonc`。
4. 确认 Worker 的 `/health` 返回 `"ready":true`。`public/shared-config.json` 配置副本 Worker 与仓库的 `album` 分支。

创建仓库令牌：<https://github.com/settings/personal-access-tokens/new?name=Christmas%20copy%20photo%20album&description=Upload%20photos%20to%20starlit-christmas-copy%20only&target_name=hutaohh1&contents=write>

## 更新网页

```powershell
npm test
npm run build
node scripts/deploy.mjs
```

`npm run deploy` 只更新 GitHub Pages，不覆盖 `album` 分支里的访客照片。照片最长边在浏览器压缩为 1200px，Worker 只接受不超过 1 MiB 的 JPEG。
