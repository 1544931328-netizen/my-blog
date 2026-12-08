# ballonecuan-chat

站内「问 AI」的后端：一个 Vercel Edge Function，把浏览器请求转发给 DeepSeek，流式返回。
密钥只放在 Vercel 环境变量里，前端拿不到。

## 部署

```powershell
cd C:\Users\15449\Desktop\个人博客\server
npx vercel link --project ballonecuan-chat
npx vercel env add DEEPSEEK_API_KEY production
npx vercel deploy --prod
```

然后在 Vercel 项目里绑定域名 `api.ballonecuan.com`（CNAME 到 `cname.vercel-dns.com`），
或在阿里云 DNS 加一条 CNAME。

## 本地测试

```powershell
npx vercel dev
```

前端默认请求 `https://api.ballonecuan.com/api/chat`，失败会退到
`https://ballonecuan-chat.vercel.app/api/chat`。
