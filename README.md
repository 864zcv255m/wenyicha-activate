# 文易查 · 激活网站（1.0.7 · 青山雾松）

纯静态单页：买家输入**卡密**（`WY-XXXX-XXXX`）和手环激活页显示的**6 位设备码**，网页实时向 Supabase 请求对应版本的 **6 位激活密钥**。密钥计算完全在数据库 `wyc_tier_key()` 内完成，网页不含算法、不含 `service_role` 密钥。

- 三版卡密：**初中版 2000 字 / 高中版 3500 字 / 专业版 10000 字**，卡密自带版本 `ver`（1/2/3）。
- 同一设备码对应三把互不相同的密钥：初中 `100000–399999` / 高中 `400000–699999` / 专业 `700000–999999`。
- 一张卡密绑定一台设备；同卡同设备再次查询返回原密钥并标注「重复查看」；换设备提示已绑定。

---

## 一、当前生产状态（截至 2026-12-29 已联网复核）

| 项 | 状态 |
|---|---|
| 数据库 RPC | `wyc_redeem_v2` 在生产项目 `ceiwgdvtikcfwiqdarjh` 正常运行，RLS 已开启，anon 只能调该函数 |
| 卡密库存 | 生产表 `wyc_cdks_v2` 为 **v3 批次 3000 张**（初中/高中/专业各 1000：上架 900/900/800，自留 100/100/200）；旧 v2 1500 张已全部作废替换，`used = 0` |
| 网页版本 | **v1.0.7**，视觉升级为与手环端一致的「青山雾松」主题（雾青底 `#EAF1EC`、纸白卡 `#FBFDFB`、松绿主色 `#2F6B5F`、深松绿重点卡 `#1F3A34`、浅玉点缀 `#BFE0D4`），衬线大标题 + 松绿短横；图标同步为青山风新图标 |
| 新特性 | 三版卡片高亮跟随兑换结果；同卡重查显示「重复查看」；出密钥后自动滚动到结果卡片；新增 30 分钟试用码 `749638` 提示卡；适配机型文案更新为手环 9 / 10 / 11 / 9 Pro / 10 Pro；支持机型与页脚版权同步 |
| 真实联网测试 | 无头 Edge 直连生产 RPC 跑通 **9 / 9 项**（460 与 390 视口无横向溢出、初中 100233、高中 400233、专业 700233、again 重复查看、换设备 used 拒绝、notfound、invalid 拦截；3 张测试卡全部恢复未使用）。证据：`docs/shots/1.0.7/web/`（8 张截图 + `web_test_report.json`） |
| 公网托管 | **已上线 GitHub Pages**：https://864zcv255m.github.io/wenyicha-activate/ （已确认首页与样式 HTTP 200；本地同源包已通过 9/9 生产 RPC 联网测试，线上网址未另跑浏览器点击测试） |

---

## 二、文件说明

```text
web/
├── index.html          页面结构（品牌头图、三版卡片、卡密/设备码表单、密钥结果、试用提示、三步激活、爱发电）
├── config.js           Supabase URL + anon 公开密钥 + 爱发电地址（已填好，无需修改）
├── _headers            安全响应头与 CSP（Cloudflare Pages / Netlify 均支持）
└── assets/
    ├── style.css       青山雾松主题样式（纯色平涂、纸白卡 + 松绿主按钮，自适应 390 / 460 与桌面）
    ├── app.js          兑换逻辑、输入自动格式化、复制密钥、again 标识、结果自动滚动
    ├── guard.js        可选调试快捷键防护（默认 off，不打扰买家）
    └── logo.png        新版应用图标（与 1.0.6 RPK 内 logo 同文件）
```

## 三、部署方式说明（当前线上用 GitHub Pages，Cloudflare/Netlify 为备选）

当前线上地址：**https://864zcv255m.github.io/wenyicha-activate/**（仓库 `864zcv255m/wenyicha-activate`，main 分支根目录，GitHub Pages 托管）。仓库根文件与 `web/` 一致；GitHub Pages 不支持 `_headers` 文件（不影响兑换功能，CSP 头不会由 Pages 下发）。后续更新网页文件推送至该仓库 main 分支即可自动重新部署。

以下为备用托管方式（`文易查-激活网站-发布包.zip` 仍可随时上传替换为 Cloudflare / Netlify）：

`文易查-激活网站-发布包.zip` 内根目录直接就是 `index.html`、`config.js`、`_headers` 和 `assets/`。

### 方式 A：Cloudflare Pages（推荐，国内访问相对稳定）
1. 登录 Cloudflare Dashboard → **Workers 和 Pages** → **创建** → 选 **Pages** 页签 → **上传资产（Upload assets）**。
2. 项目名随意（如 `wenyicha`），把 `文易查-激活网站-发布包.zip` 拖进去上传并部署（也可以先解压再拖整个解压出的文件夹）。
3. 得到 `https://<项目名>.pages.dev`。
4. 因本站通过 HTTPS 调用 Supabase，浏览器可直接访问；`connect-src` 已放行 `https://*.supabase.co`。

### 方式 B：Netlify Drop（最快）
1. 打开 <https://app.netlify.com/drop>。
2. 先解压 `文易查-激活网站-发布包.zip`，把解压出的整个文件夹拖到页面中。
3. 得到 `https://<随机名>.netlify.app`（可在 Site settings → Change site name 改成好记的名字）。

### 上线后必做的 3 分钟自测
1. 用手机浏览器打开网址，挑一张 **v3 未使用**的初中版卡密 + 随便一个测试设备码（如 `234567`）→ 点「获取激活密钥」→ 应显示 **100233** 且「初中版」卡片高亮。
2. 再点一次 → 徽章应显示「初中版密钥 · 重复查看」。
3. 换一个设备码再提交同一张卡 → 提示「这张卡密已绑定其他设备」。**测完若不想绑定这张卡，可在 Supabase SQL Editor 把该卡恢复未用（见第五节），或留着这一张当已测试卡记录存档。**

## 四、安全与权限模型

| 项 | 说明 |
|---|---|
| `wyc_cdks_v2` | 开启 RLS 且无公开策略，anon 直读返回 401/空，无法拖库 |
| `wyc_redeem_v2(p_cdk, p_device)` | anon 唯一可调用入口：原子占用 + 按卡密版本返回密钥 + 同 IP 10 分钟 30 次限流 |
| `wyc_tier_key` | 密钥算法函数，仅 `service_role` 可调用，anon 无法直接调用 |
| `wyc_redeem_attempts` | 兑换审计与限流计数表，不对 anon 开放 |
| `config.js` 中的 anon key | Supabase 官方设计即允许公开的客户端密钥，不能用来读库存或改数据；**`service_role` 永远不得写入网页** |

## 五、日常运维 SQL（Supabase SQL Editor）

```sql
-- 1. 库存总览
select ver, kind, used, count(*) from public.wyc_cdks_v2 group by 1,2,3 order by 1,2,3;

-- 2. 最近兑换
select cdk, ver, used_at, device_code from public.wyc_cdks_v2
 where used order by used_at desc limit 20;

-- 3. 将误测试绑定的一张卡恢复未使用（把 '你的卡密' 替换掉）
update public.wyc_cdks_v2
   set used = false, used_at = null, device_code = null
 where cdk = '你的卡密';

-- 4. 清理解限最近 10 分钟限流记录（仅当你确认不是恶意攻击时执行）
delete from public.wyc_redeem_attempts where at > now() - interval '10 minutes';
```

## 六、测试脚本（本地开发用，不上传）

项目 `tools/test_web_live.mjs`：自动启动本地静态服务 + 无头 Edge CDP，直连生产 RPC 跑上述 9 项测试，结束后自动恢复测试卡未使用并清理近 15 分钟限流记录，同时输出截图与 `docs/shots/1.0.7/web/web_test_report.json`。

运行命令（在 `E:\文易查-文言文字词查询\文言文查询` 下，用 DSH 自带 Node）：
```powershell
& 'C:\Users\SSEC\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' tools\test_web_live.mjs
```


---

## 1.0.7 视觉同步说明（2026-12-31）

- 手环端与激活网页统一为「青山雾松」：雾青纯色底 `#EAF1EC`、纸白卡 `#FBFDFB` + 2px `#C9D8D0` 描边、松绿主色 `#2F6B5F`、墨绿字 `#1C2B27`、深松绿重点大卡 `#1F3A34`、深卡文字 `#F7FBF8` / `#BFE0D4` / 浅玉 `#8FBFB0` / 浅玉徽章 `#D7E6DF`。
- 页面结构、表单字段、脚本 ID 与生产 RPC 调用（`wyc_redeem_v2`）保持 1.0.6 已验证逻辑不变；仅更新视觉、版本号与图标。
- 1.0.7 本地真实联网验收：`tools/test_web_live.mjs` **9 / 9 PASS**（证据 `docs/shots/1.0.7/web/`：8 张截图 + `web_test_report.json`）。
