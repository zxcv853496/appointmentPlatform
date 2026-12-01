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
| `/dashboard/settings` | 基本資料、規則、收款帳戶、營業時間、休假 |
| `/{slug}` | 公開預約頁 |
| `/b/{token}` | 預約者專屬頁（付款資訊、回報末五碼、自行取消） |
| `/api/cron/expire` | 逾期未付款自動取消，需 `Authorization: Bearer $CRON_SECRET` |

## 介面與多語系

- UI 使用 MUI，主題設定在 `src/theme.ts`。
- 多語系使用 next-intl，翻譯檔在 `messages/zh-TW.json`、`messages/en.json`（測試會檢查兩邊 key 一致）。
- 網址不帶語系前綴；語系依序取 `NEXT_LOCALE` cookie → 瀏覽器首選語言為英文時用英文 → 繁體中文。
- 工作者切換語系時會寫入 `providers.locale`，預約者下單時的語系寫入 `bookings.locale`，供之後寄信使用。

## 資料庫重點

- 首頁候補名單寫入 `waitlist`（只能透過 `join_waitlist`，同一 Email 只保留一筆），從 Supabase 後台查看。

- `bookings_no_overlap` exclusion constraint 在資料庫層防止重複預約（含緩衝時間）。
- 預約者沒有帳號：anon 角色不能直接讀寫資料表，只能呼叫 `get_booking_page`、`create_booking`、`get_booking_by_token`、`report_transfer`、`cancel_booking_by_customer`。
- 狀態轉換由 `bookings_guard_transition` trigger 把關；方案 `plan` 只能從 Supabase 後台修改。
