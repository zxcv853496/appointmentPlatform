// Error codes raised by the database functions and server actions -> UI text.
const MESSAGES: Record<string, string> = {
  provider_not_found: "找不到這個預約頁。",
  quota_reached: "目前暫停接單，請稍後再試。",
  service_not_found: "這個服務已下架，請重新選擇。",
  slot_in_past: "這個時段已經過了，請重新選擇。",
  outside_business_hours: "這個時段不在營業時間內。",
  time_off: "這個時段店家休假。",
  slot_taken: "這個時段剛被預約走了，請選其他時段。",
  invalid_last5: "末五碼請輸入 5 位數字。",
  not_reportable: "這筆預約目前不需要回報末五碼。",
  not_cancellable: "已超過可自行取消的期限，請直接聯絡店家。",
  invalid_input: "資料格式不正確，請檢查後再送出。",
  slug_taken: "這個網址已經有人使用。",
  login_failed: "Email 或密碼錯誤。",
  signup_failed: "註冊失敗，請稍後再試。",
  check_email: "確認信已寄出，請到信箱點連結完成註冊。",
  saved: "已儲存。",
  unknown: "發生錯誤，請稍後再試。",
};

export function messageFor(code: string | undefined | null): string | null {
  if (!code) return null;
  return MESSAGES[code] ?? MESSAGES.unknown;
}

/** Picks a known code out of a Postgres error message. */
export function codeFromError(error: { message?: string; code?: string } | null): string {
  if (!error) return "unknown";
  if (error.code === "23505") return "slug_taken";
  if (error.code === "23514" || error.code === "22P02") return "invalid_input";
  const known = Object.keys(MESSAGES).find((k) => error.message?.includes(k));
  return known ?? "unknown";
}
