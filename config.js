/*
  文易查 · 激活站配置（1.0.6 · 三版卡密，每档各 1000 张）
  supabaseUrl / anonKey：Supabase 项目的公开配置（anon 为公开密钥，表已开启 RLS，
  买家只能调用 wyc_redeem_v2() 兑换卡密，读不到库存、拿不到算法；严禁改放 service_role）。
  afdianUrl：爱发电购买页地址（已填好 https://ifdian.net/a/smdyz）。
  数据库状态（2026-12-29 已核验）：wyc_redeem_v2 在线，wyc_cdks_v2 为 v3 批次共 3000 张
  （初中/高中/专业各 1000 张：上架 900/900/800、自留 100/100/200），旧 v2 卡密已全部作废。
  部署：把 web/ 下全部文件（含 _headers）上传到 Cloudflare Pages 或 Netlify 即可。
*/
window.WYCCONFIG = {
  supabaseUrl: 'https://ceiwgdvtikcfwiqdarjh.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNlaXdnZHZ0aWtjZndpcWRhcmpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUzMDMwMzAsImV4cCI6MjExMDg3OTAzMH0.kQKvracdl9a4AvDQhYcNwMz8cGMOQLXF8SkB8wCQefo',

  afdianUrl: 'https://ifdian.net/a/smdyz',

  protection: { mode: 'off', blockKeys: true }
}
