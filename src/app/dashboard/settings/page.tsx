import { Notice } from "@/components/Notice";
import { requireProvider } from "@/lib/auth";
import { addDays, formatDateLabel, taipeiDateString } from "@/lib/time";
import type { BusinessHours } from "@/lib/slots";
import { addTimeOff, deleteTimeOff, saveHours, saveProfile } from "./actions";

// Monday first, as people read a week.
const WEEK = [
  [1, "一"],
  [2, "二"],
  [3, "三"],
  [4, "四"],
  [5, "五"],
  [6, "六"],
  [0, "日"],
] as const;

type TimeOff = { id: string; starts_at: string; ends_at: string; note: string | null };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { error, notice } = await searchParams;
  const { supabase, provider } = await requireProvider();
  const [{ data: hours }, { data: timeOff }] = await Promise.all([
    supabase.from("business_hours").select("weekday, start_time, end_time").returns<BusinessHours[]>(),
    supabase
      .from("time_off")
      .select("id, starts_at, ends_at, note")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at")
      .returns<TimeOff[]>(),
  ]);
  const byDay = new Map(hours?.map((h) => [h.weekday, h]));

  return (
    <main>
      <h1>設定</h1>
      <Notice code={error} />
      <Notice code={notice} ok />

      <h2>基本資料與規則</h2>
      <form action={saveProfile} className="stack card">
        <div className="row">
          <label>
            顯示名稱
            <input name="display_name" required maxLength={50} defaultValue={provider.display_name} />
          </label>
          <label>
            預約網址（/之後的部分）
            <input
              name="slug"
              required
              pattern="[a-z0-9][a-z0-9\-]{1,30}[a-z0-9]"
              defaultValue={provider.slug}
            />
          </label>
        </div>
        <div className="row">
          <label>
            服務間緩衝（分鐘）
            <input name="buffer_minutes" type="number" min={0} max={240} step={5} defaultValue={provider.buffer_minutes} />
          </label>
          <label>
            付款期限（預約後幾小時）
            <input
              name="payment_deadline_hours"
              type="number"
              min={1}
              max={168}
              defaultValue={provider.payment_deadline_hours}
            />
          </label>
          <label>
            可自行取消（服務開始前幾小時）
            <input
              name="cancel_deadline_hours"
              type="number"
              min={0}
              max={336}
              defaultValue={provider.cancel_deadline_hours}
            />
          </label>
        </div>
        <p className="muted">收款帳戶：只會顯示給需要付款的預約者。</p>
        <div className="row">
          <label>
            銀行
            <input name="bank_name" maxLength={50} defaultValue={provider.bank_name ?? ""} placeholder="822 中國信託" />
          </label>
          <label>
            帳號
            <input name="bank_account" maxLength={30} defaultValue={provider.bank_account ?? ""} />
          </label>
          <label>
            戶名
            <input name="account_holder" maxLength={50} defaultValue={provider.account_holder ?? ""} />
          </label>
        </div>
        <button type="submit">儲存</button>
      </form>

      <h2>營業時間</h2>
      <form action={saveHours} className="stack card">
        {WEEK.map(([d, label]) => {
          const h = byDay.get(d);
          return (
            <div key={d} className="row">
              <label className="inline" style={{ width: 90 }}>
                <input type="checkbox" name={`open_${d}`} defaultChecked={!!h} />
                週{label}
              </label>
              <input type="time" name={`start_${d}`} defaultValue={h?.start_time.slice(0, 5) ?? "10:00"} />
              <span>–</span>
              <input type="time" name={`end_${d}`} defaultValue={h?.end_time.slice(0, 5) ?? "19:00"} />
            </div>
          );
        })}
        <p className="muted">沒勾選的日子為公休。</p>
        <button type="submit">儲存營業時間</button>
      </form>

      <h2>休假</h2>
      {timeOff?.map((t) => (
        <div key={t.id} className="card row">
          <span style={{ flex: 1 }}>
            {formatDateLabel(taipeiDateString(new Date(t.starts_at)))} –{" "}
            {formatDateLabel(addDays(taipeiDateString(new Date(t.ends_at)), -1))}
            {t.note && <span className="muted"> · {t.note}</span>}
          </span>
          <form action={deleteTimeOff}>
            <input type="hidden" name="id" value={t.id} />
            <button type="submit" className="danger">
              刪除
            </button>
          </form>
        </div>
      ))}
      <form action={addTimeOff} className="stack card">
        <div className="row">
          <label>
            開始日期
            <input type="date" name="from" required />
          </label>
          <label>
            結束日期（含）
            <input type="date" name="to" />
          </label>
          <label>
            備註
            <input name="note" maxLength={100} placeholder="過年" />
          </label>
        </div>
        <button type="submit">新增休假</button>
      </form>
    </main>
  );
}
