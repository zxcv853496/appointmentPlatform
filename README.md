# appointmentPlatform

IG 接單工作者的預約與訂金連結平台。規格見 [docs/SPEC.md](docs/SPEC.md)。

## 本機開發

需要 Node.js 20+、Docker（跑本機 Supabase）。

```bash
npm install
npx supabase start          # 啟動本機 Supabase，並套用 supabase/migrations
cp .env.example .env.local  # 填入 supabase start 印出的 API URL、anon key、service_role key
npm run dev
```

本機 Supabase 寄出的確認信在 Inbucket（`supabase start` 會印出網址）。

## 指令

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 開發伺服器 |
| `npm test` | 單元測試（時段切分、時間格式） |
| `npm run typecheck` | TypeScript 型別檢查 |
| `npm run lint` | ESLint |
| `npm run build` | 正式建置 |

## 路由

| 路徑 | 說明 |
| --- | --- |
| `/signup`、`/login` | 工作者註冊 / 登入 |
| `/onboarding` | 設定顯示名稱與預約網址 slug |
| `/dashboard` | 預約管理（確認收款、完成、放鳥、取消） |
| `/dashboard/services` | 服務項目 |
| `/dashboard/settings` | 服務設定：基本資料、規則、收款帳戶、LINE 通知、營業時間、休假 |
| `/dashboard/account` | 帳號：登入 Email、登入方式、連結／解除 Google 與 LINE 登入、設定／變更密碼（手機版另有語言與登出） |
| `/{slug}` | 公開預約頁 |
| `/b/{token}` | 預約者專屬頁（付款資訊、回報末五碼、自行取消） |
| `/api/cron/expire` | 逾期未付款自動取消，需 `Authorization: Bearer $CRON_SECRET` |

## 介面與多語系

- UI 使用 MUI，主題設定在 `src/theme.ts`。
- 多語系使用 next-intl，翻譯檔在 `messages/zh-TW.json`、`messages/en.json`（測試會檢查兩邊 key 一致）。
- 網址不帶語系前綴；語系依序取 `NEXT_LOCALE` cookie → 瀏覽器首選語言為英文時用英文 → 繁體中文。
- 工作者切換語系時會寫入 `providers.locale`，預約者下單時的語系寫入 `bookings.locale`，供之後寄信使用。

## Email（Resend）

- 預約成功時寄信給預約者（附專屬連結），並通知工作者。寄信在回應送出後執行，失敗只記錄 log。
- 環境變數：`RESEND_API_KEY`、`SUPABASE_SERVICE_ROLE_KEY`（讀取預約與工作者 Email），選填 `EMAIL_FROM`。
- 尚未在 Resend 驗證網域前，只能寄到 Resend 帳號本人的信箱；驗證網域後把 `EMAIL_FROM` 改成該網域的地址。

## 忘記密碼

Supabase 後台 Authentication → URL Configuration 的 Redirect URLs 要加入
`http://localhost:3000/**` 與正式網域（例如 `https://<網域>/**`），重設密碼信的連結才會導回 `/auth/confirm`。

## Google / LINE 登入（工作者）

登入與註冊頁會顯示 `OAUTH_PROVIDERS` 列出的按鈕（例如 `google,line`），留空就只有 Email。第一次登入會自動建立帳號並進入「設定預約連結」；同一個 Email 已經用密碼註冊過時，Supabase 會把兩種登入方式連到同一個帳號。工作者的預約通知寄到這個 Email，所以兩種登入都必須取得 Email。

callback 網址：Google 用 Supabase 的（建立 provider 時畫面會顯示，一般是 `https://<project>.supabase.co/auth/v1/callback`）；LINE 用網站自己的 `https://<你的網域>/auth/line/callback`。Redirect URLs 需包含 `https://<你的網域>/auth/confirm`（與忘記密碼共用）。

**Google**
1. Google Cloud Console → APIs & Services → Credentials 建立 OAuth client ID（Web application），Authorized redirect URI 填上面的 callback。
2. Supabase 後台 Authentication → Sign In / Providers → Google，填 Client ID / Secret 並啟用。

**LINE**（由網站自己處理，Supabase 後台不用建 provider）

LINE 網頁登入的 ID token 用 HS256（channel secret）簽章，Supabase 自訂 OIDC provider 只會用 JWKS 驗證，會登入失敗。所以改由網站處理：`/auth/line/callback` 自己換 code、用 LINE 的 `/oauth2/v2.1/verify` 驗證 ID token（含 nonce），再用 service role 以 Email 找到或建立 Supabase 使用者、產生一次性 magic link token 並直接換成 session（不寄信）。LINE userId 存在 `app_metadata.line_user_id`。

1. [LINE Developers](https://developers.line.biz/) 建立 **LINE Login** channel（跟通知用的 Messaging API channel 分開，但要在同一個 Provider 底下，見下方「自動連結通知」），App types 勾 Web app。
2. LINE Login 分頁的 Callback URL 填 `https://<你的網域>/auth/line/callback`（本機測試加 `http://localhost:3000/auth/line/callback`）。
3. 在 channel 的 Basic settings → OpenID Connect 申請 **Email address permission**（要上傳說明會取得 Email 的畫面截圖，核准後才拿得到 Email）。沒有 Email 的 LINE 帳號或未核准前，會顯示「請改用 Email 註冊」。
4. 環境變數：`LINE_LOGIN_CHANNEL_ID`、`LINE_LOGIN_CHANNEL_SECRET`（LINE Login channel 的 Channel ID / Channel secret），以及 `SUPABASE_SERVICE_ROLE_KEY`；`OAUTH_PROVIDERS` 加上 `line`。
5. 同意畫面會多一個「加入官方帳號好友」勾選（`bot_prompt=normal`）。

帳號對應：LINE 的 Email 跟既有帳號相同時，登入的就是那個帳號（跟 Google 一樣）。該 Email 註冊後從未完成信箱驗證的話，原本的密碼會被作廢（避免別人先用你的 Email 註冊）。使用者之後改了帳號 Email，再用 LINE 登入會建立另一個帳號。

**LINE 登入自動連結通知**：LINE Login channel 必須和通知用的 Messaging API channel 建在 LINE Developers 的**同一個 Provider** 底下，兩邊的 LINE userId 才會相同。用 LINE 登入、且已加官方帳號好友的工作者，在完成「設定預約連結」或之後登入時會自動連結；之後才加好友的，由 webhook 的 follow 事件連結。已有的連結不會被覆蓋（工作者已連結別的 LINE、或這個 LINE 已連結別的工作者）；工作者在設定頁手動解除後不再自動連結，直到用綁定碼重新連結。

**密碼**：用 Google / LINE 註冊的人沒有密碼，可在「帳號」頁直接設定；`app_metadata.password_set` 記錄有沒有密碼（LINE 註冊時寫入 false，設定密碼後改 true（需要 `SUPABASE_SERVICE_ROLE_KEY`），之後變更密碼要先輸入目前的密碼。

## LINE 通知（工作者）

平台用一個 LINE 官方帳號，把新預約、客人回報轉帳、客人取消即時推播給工作者。

1. 在 [LINE Developers](https://developers.line.biz/) 建立 Provider 與 **Messaging API** channel（會同時建立官方帳號）。
2. Channel 設定：
   - Webhook URL：`https://<你的網域>/api/line/webhook`，打開「Use webhook」，按 Verify 應回應成功。
   - 在 LINE Official Account Manager 關閉「自動回應訊息」與「加入好友的歡迎訊息」（由平台回覆）。
3. 環境變數（`.env.local` 與 Vercel）：`LINE_CHANNEL_SECRET`、`LINE_CHANNEL_ACCESS_TOKEN`（長期）、`NEXT_PUBLIC_LINE_BOT_BASIC_ID`（例如 `@123abcde`）、`SUPABASE_SERVICE_ROLE_KEY`。
4. 工作者在「設定 → LINE 通知」加好友、產生 8 碼綁定碼（15 分鐘有效）並傳給官方帳號即完成連結；封鎖官方帳號會自動解除。

注意：

- Webhook 必須是公開的 HTTPS 網址，本機 `localhost` 收不到；本機測試可用 ngrok / cloudflared 之類的通道，或部署到 Vercel 後測試。
- 推播（push）會計入官方帳號每月訊息額度，整個平台共用；回覆（reply）不計入。用量變大時要升級官方帳號方案。
- 推播失敗不會影響預約流程（在回應送出後才執行），錯誤只記錄在伺服器 log。

## 資料庫重點

- 首頁候補名單寫入 `waitlist`（只能透過 `join_waitlist`，同一 Email 只保留一筆），從 Supabase 後台查看；有設定 `ADMIN_EMAIL` 時，每筆加入都會寄通知信到該信箱。

- `bookings_no_overlap` exclusion constraint 在資料庫層防止重複預約（含緩衝時間）。
- 預約者沒有帳號：anon 角色不能直接讀寫資料表，只能呼叫 `get_booking_page`、`create_booking`、`get_booking_by_token`、`report_transfer`、`cancel_booking_by_customer`。
- 狀態轉換由 `bookings_guard_transition` trigger 把關；方案 `plan` 只能從 Supabase 後台修改。
- 測試期新帳號預設 `unlimited` 方案（正式收費前改回 `free`），並自動帶入週一到週日 10:00–19:00 的營業時間。
