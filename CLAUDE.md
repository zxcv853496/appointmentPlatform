# appointmentPlatform

給「靠 IG 接單的個人工作者」（美甲、美睫、攝影、家教等）用的預約與訂金連結平台。
工作者註冊後取得一個個人預約連結貼在 IG 簡介，預約者免註冊即可預約、轉帳付訂金。

完整規格見 [docs/SPEC.md](docs/SPEC.md)。開始任何功能前先讀它。

## 溝通語言

- 與使用者溝通一律使用繁體中文。
- 介面文案使用繁體中文（台灣用語）。程式碼、變數、commit message 用英文。

## 技術棧

- Next.js（App Router、React、TypeScript）＋ Server Actions
- Supabase：Postgres、Auth（只有註冊者登入）、RLS
- Vercel 部署
- Resend 寄 Email
- 排程：Supabase pg_cron 或 Vercel Cron（自動取消、前一天提醒、到期匿名化）

## 架構原則

- 單體應用，不做微服務。
- 每位工作者的資料以 RLS 隔離；預約者沒有帳號，透過帶有隨機 token 的專屬連結存取自己的預約。
- 時間一律以 `timestamptz` 儲存，顯示時用 Asia/Taipei。
- 防止重複預約要在資料庫層保證（例如 exclusion constraint 或交易內檢查），不能只靠前端。
- 平台不代收任何款項；訂金由預約者直接轉入工作者帳戶。

## MVP 範圍

只做規格中列出的功能。以下明確不做，除非使用者另外要求：

- Apple Pay、信用卡等線上金流
- LINE 推播、簡訊
- 改期功能（改期 = 取消後重新預約）
- 退款處理、會員點數、報表、多員工排班
- 年繳、自助升級與扣款（方案先由後台手動調整）

## 工作方式

- 一人開發、每週約 10–15 小時，優先選最簡單可行的做法。
- 新增依賴前先說明理由。
- 資料表變更用 Supabase migration 檔管理。
