# 副本的共享相册

GitHub Pages 发布在 `hutaohh1/starlit-christmas-copy`。三个版本和 Cloudflare 备用站点共用此副本的共享相册。照片与所有者摘要存储在 `starlit-christmas-copy-album` Worker 的 SQLite Durable Object 中，相册从空库开始。

## 发布

```powershell
npm test
npm run build
npx wrangler deploy --config backend/wrangler.jsonc
node scripts/deploy.mjs
```

首次部署 Worker 时，Wrangler 运行配置里的 `v1` 迁移来创建存储。更新 GitHub Pages 不会改动线上相册。接口地址位于 `public/shared-config.json`，访问 `/health` 可以检查绑定，访问 `/photos` 可以查看共享清单。

访客上传的照片公开显示。浏览器将图片转成最多 1 MiB 的 JPEG 后再上传。树上最多保留 64 张共享照片，上传者可以摘下自己的照片。上传与删除共享每个 IP 每分钟 5 次的限额。
