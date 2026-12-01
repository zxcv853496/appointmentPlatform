import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice } from "@/components/Notice";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatTime } from "@/lib/time";
import { CANCEL_REASON_LABEL, STATUS_LABEL, type BookingStatus, type CancelReason } from "@/lib/types";
import { cancelByCustomer, reportTransfer } from "./actions";

type BookingDetail = {
  service_name: string;
  starts_at: string;
  ends_at: string;
  customer_name: string;
  status: BookingStatus;
  cancel_reason: CancelReason | null;
  amount_due: number;
  transfer_last5: string | null;
  payment_due_at: string | null;
  cancel_deadline: string;
  provider: { display_name: string; slug: string };
  bank: { bank_name: string | null; bank_account: string | null; account_holder: string | null } | null;
};

// The token is the only credential: keep it out of search engines and referrers.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function CustomerBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_booking_by_token", { p_token: token });
  const b = data as BookingDetail | null;
  if (!b) notFound();

  const active = ["pending_payment", "payment_reported", "confirmed"].includes(b.status);
  const canCancel = active && new Date() <= new Date(b.cancel_deadline);
  const awaitingPayment = b.status === "pending_payment" || b.status === "payment_reported";

  return (
    <main className="container">
      <h1>預約明細</h1>
      <Notice code={error} />
      <p className="muted">請收藏這個頁面，之後可以用它查看預約、回報轉帳或取消。</p>

      <div className="card stack">
        <div className="row">
          <strong style={{ flex: 1 }}>{b.provider.display_name}</strong>
          <span className="badge">{STATUS_LABEL[b.status]}</span>
        </div>
        <div>
          {b.service_name}
          <div className="muted">
            {formatDateTime(b.starts_at)}–{formatTime(b.ends_at)}
          </div>
        </div>
        {b.cancel_reason && <p className="muted">{CANCEL_REASON_LABEL[b.cancel_reason]}</p>}
      </div>

      {awaitingPayment && b.amount_due > 0 && (
        <>
          <h2>付款資訊</h2>
          <div className="card stack">
            <p>
              請轉帳 <strong>NT${b.amount_due}</strong>
              {b.payment_due_at && <>，期限 {formatDateTime(b.payment_due_at)}</>}。
              {b.status === "pending_payment" && "期限內未付款，預約會自動取消。"}
            </p>
            {b.bank?.bank_account ? (
              <p>
                {b.bank.bank_name}
                <br />
                帳號 {b.bank.bank_account}
                <br />
                戶名 {b.bank.account_holder}
              </p>
            ) : (
              <p className="muted">店家尚未填寫收款帳戶，請直接聯絡店家。</p>
            )}
          </div>

          <h2>回報轉帳末五碼（選填）</h2>
          <form action={reportTransfer} className="card row">
            <input type="hidden" name="token" value={token} />
            <input
              name="last5"
              required
              inputMode="numeric"
              pattern="[0-9]{5}"
              maxLength={5}
              placeholder="12345"
              defaultValue={b.transfer_last5 ?? ""}
              aria-label="轉帳末五碼"
            />
            <button type="submit">{b.transfer_last5 ? "更新" : "回報"}</button>
          </form>
          {b.status === "payment_reported" && <p className="muted">已回報，等待店家確認收款。</p>}
        </>
      )}

      {active && (
        <>
          <h2>取消預約</h2>
          {canCancel ? (
            <form action={cancelByCustomer} className="card stack">
              <input type="hidden" name="token" value={token} />
              <p className="muted">
                {formatDateTime(b.cancel_deadline)} 前可以自行取消。已付訂金是否退還請與店家聯絡。
              </p>
              <button type="submit" className="danger">
                取消這筆預約
              </button>
            </form>
          ) : (
            <p className="muted">已超過可自行取消的期限，如需取消請直接聯絡店家。</p>
          )}
        </>
      )}

      <p style={{ marginTop: 24 }}>
        <Link href={`/${b.provider.slug}`}>再預約一次</Link>
      </p>
    </main>
  );
}
