# 「與神對談」中繼站（Cloudflare Worker）

目前線上網址：`https://formosa-deity-chat.imnivek.workers.dev`（已填在 `public/src/deity_chat.js` 的 `DEFAULT_PROXY_URL`）

讓玩家不用自己貼 API Key：前端把對話送到這個 Worker，Worker 用存在 Cloudflare 的金鑰去問 Gemini，再把回覆傳回來。

```
玩家瀏覽器 ──POST { kind, contents }──▶ Worker（補上人格設定＋金鑰）──▶ Gemini
          ◀────────── { text } ─────────
```

## 第一次部署（約 5 分鐘，在專案根目錄的終端機做）

> 登入的 Cloudflare 有不只一個帳號時，在 `worker/.env` 放一行 `CLOUDFLARE_ACCOUNT_ID=…`（這個檔不進版控），wrangler 會自動讀，就不會每次問要用哪個帳號。

1. 登入 Cloudflare（會開瀏覽器，沒有帳號先免費註冊）

   ```bash
   cd worker && npx wrangler login
   ```

2. 把 Gemini 金鑰存成 Secret（貼上後按 Enter；畫面不會顯示，也不會存進專案）

   ```bash
   cd worker && npx wrangler secret put GEMINI_API_KEY
   ```

3. 部署

   ```bash
   cd worker && npx wrangler deploy
   ```

   成功後會印出網址，長得像 `https://formosa-deity-chat.<你的子網域>.workers.dev`。

4. 把那個網址填進 `public/src/deity_chat.js` 的 `DEFAULT_PROXY_URL`，把 `public/sw.js` 的快取版本加 1，再照平常方式部署網站。

## 檢查有沒有通

```bash
curl -s https://formosa-deity-chat.<你的子網域>.workers.dev
```

會回 `{"ok":true,...}`（這個檢查不會用到金鑰）。

## 安全設計（為什麼不是單純轉發）

這個網址是公開的，任何人都看得到。若單純「收什麼就轉什麼」，別人可以拿它當免費的通用 AI 來用，額度算在你的金鑰上。所以：

| 限制 | 做法 |
| --- | --- |
| 只給自己的網站用 | `wrangler.toml` 的 `ALLOWED_ORIGINS`，其他來源回 403 |
| 只能跟設定好的神明對談 | 人格設定用 Worker 自己這份（直接讀 `public/src/deity_personas.js`），前端傳來的 `systemPrompt` 不採用 |
| 對話長度 | 最多 14 則、每則 1,200 字 |
| 頻率 | 每個 IP 每分鐘 8 則（`[[ratelimits]]`，近似值） |
| 共同底線 | 危機訊息要引導求助（臺灣 1925 安心專線）、不給醫療／法律／投資的具體指示、不預言不保證、跟著使用者的語言回覆 |

來源檢查擋得住一般盜用，但擋不住刻意偽造來源的人；真正的保險是**在 Google AI Studio 把這把金鑰的用量上限或計費設好**。

## 之後常用

- 改人格設定：改 `public/src/deity_personas.js` 後，網站與 Worker **都要**重新部署（Worker 是打包時讀進去的）。
- 換模型：改 `wrangler.toml` 的 `GEMINI_MODEL`，再 `npx wrangler deploy`。
- 換金鑰：再跑一次 `npx wrangler secret put GEMINI_API_KEY`。
- 看即時紀錄：`cd worker && npx wrangler tail`
- 若部署時說目前方案不支援 `ratelimits`：把 `wrangler.toml` 裡 `[[ratelimits]]` 那一段刪掉再部署（程式會自動略過限流）。
