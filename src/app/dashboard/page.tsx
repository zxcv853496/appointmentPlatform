import Link from "next/link";
import { Notice } from "@/components/Notice";
import { requireProvider } from "@/lib/auth";
import { formatDateTime, formatTime, taipeiDateString, taipeiInstant } from "@/lib/time";
import {
  CANCEL_REASON_LABEL,
  PLAN_LIMIT,
  STATUS_LABEL,
  type Booking,
  type BookingStatus,
} from "@/lib/types";
import { updateBookingStatus, type BookingAction } from "./actions";

const BUTTONS: Partial<Record<BookingStatus, { action: BookingAction; label: string; danger?: boolean }[]>> = {
  pending_payment: [
    { action: "confirm_payment", label: "確認收款" },
    { action: "cancel", label: "取消", danger: true },
  ],
  payment_reported: [
    { action: "confirm_payment", label: "確認收款" },
    { action: "cancel", label: "取消", danger: true },
  ],
  confirmed: [
    { action: "complete", label: "已完成" },
    { action: "no_show", label: "放鳥" },
    { action: "cancel", label: "取消", danger: true },
  ],
};

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; error?: string }>;
}) {
  const { view, error } = await searchParams;
  const showPast = view === "past";
  const { supabase, provider } = await requireProvider();

  const today = taipeiDateString(new Date());
  const todayStart = taipeiInstant(today, 0).toISOString();
  const monthStart = taipeiInstant(`${today.slice(0, 8)}01`, 0).toISOString();

  let query = supabase.from("bookings").select("*");
  query = showPast
    ? query.lt("starts_at", todayStart).order("starts_at", { ascending: false }).limit(100)
    : query.gte("starts_at", todayStart).order("starts_at", { ascending: true });
  const [{ data: bookings }, { count: monthCount }] = await Promise.all([
    query.returns<Booking[]>(),
    supabase.from("bookings").select("id", { count: "exact", head: true }).gte("created_at", monthStart),
  ]);

  const limit = PLAN_LIMIT[provider.plan];
  const quotaReached = limit !== null && (monthCount ?? 0) >= limit;

  return (
    <main>
      <h1>預約管理</h1>
      <Notice code={error} />
      <p className={quotaReached ? "notice" : "muted"}>
        本月預約 {monthCount ?? 0} / {limit ?? "無限"} 筆
        {quotaReached && "：額度已用完，預約頁目前顯示暫停接單。需要升級方案請聯絡我們。"}
      </p>

      <div className="chips" style={{ margin: "16px 0" }}>
        <Link className="chip" href="/dashboard" aria-current={!showPast}>
          今天之後
        </Link>
        <Link className="chip" href="/dashboard?view=past" aria-current={showPast}>
          過去
        </Link>
      </div>

      {!bookings?.length ? (
        <p className="muted">目前沒有預約。</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>時間</th>
                <th>服務</th>
                <th>預約者</th>
                <th>狀態</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>
                    {formatDateTime(b.starts_at)}–{formatTime(b.ends_at)}
                  </td>
                  <td>
                    {b.service_name}
                    {b.amount_due > 0 && <div className="muted">應付 NT${b.amount_due}</div>}
                  </td>
                  <td>
                    {b.customer_name}
                    <div className="muted">{b.customer_phone}</div>
                    <div className="muted">{b.customer_email}</div>
                  </td>
                  <td>
                    <span className="badge">{STATUS_LABEL[b.status]}</span>
                    {b.transfer_last5 && <div className="muted">末五碼 {b.transfer_last5}</div>}
                    {b.status === "pending_payment" && b.payment_due_at && (
                      <div className="muted">期限 {formatDateTime(b.payment_due_at)}</div>
                    )}
                    {b.cancel_reason && <div className="muted">{CANCEL_REASON_LABEL[b.cancel_reason]}</div>}
                  </td>
                  <td>
                    <div className="row">
                      {BUTTONS[b.status]?.map((btn) => (
                        <form key={btn.action} action={updateBookingStatus}>
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="action" value={btn.action} />
                          <button type="submit" className={btn.danger ? "danger" : "secondary"}>
                            {btn.label}
                          </button>
                        </form>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
