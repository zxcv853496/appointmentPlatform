import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice } from "@/components/Notice";
import { computeSlots, type BusinessHours, type Range } from "@/lib/slots";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatDateLabel, formatDateTime, formatTime, taipeiDateString } from "@/lib/time";
import { PAYMENT_MODE_LABEL, type Service } from "@/lib/types";
import { createBooking } from "./actions";

const DAYS_AHEAD = 30;

type BookingPage = {
  provider: { display_name: string; slug: string; buffer_minutes: number; show_branding: boolean; accepting: boolean };
  services: Service[];
  business_hours: BusinessHours[];
  time_off: Range[];
  busy: Range[];
};

export const dynamic = "force-dynamic";

export default async function PublicBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; date?: string; time?: string; error?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_booking_page", { p_slug: slug, p_days: DAYS_AHEAD });
  const page = data as BookingPage | null;
  if (!page) notFound();

  const { provider, services } = page;
  const service = services.find((s) => s.id === sp.service);
  const now = new Date();
  const today = taipeiDateString(now);
  const dates = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));
  const date = sp.date && dates.includes(sp.date) ? sp.date : undefined;

  const slotsFor = (d: string) =>
    service
      ? computeSlots({
          date: d,
          durationMinutes: service.duration_minutes,
          bufferMinutes: provider.buffer_minutes,
          hours: page.business_hours,
          timeOff: page.time_off,
          busy: page.busy,
          now,
        })
      : [];
  const openDates = service ? dates.filter((d) => slotsFor(d).length > 0) : [];
  const slots = date ? slotsFor(date) : [];
  const chosen = slots.find((s) => s.toISOString() === sp.time);

  const href = (q: Record<string, string | undefined>) =>
    `/${provider.slug}?${new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => !!e[1]))}`;

  return (
    <main className="container">
      <h1>{provider.display_name}</h1>
      <Notice code={sp.error} />

      {!provider.accepting ? (
        <p className="notice">目前暫停接單，請稍後再來看看。</p>
      ) : (
        <>
          <h2>1. 選擇服務</h2>
          {services.length === 0 && <p className="muted">目前沒有開放預約的服務。</p>}
          <div className="stack">
            {services.map((s) => (
              <Link
                key={s.id}
                href={href({ service: s.id })}
                className="card chip"
                aria-current={s.id === service?.id}
                style={{ borderRadius: 12 }}
              >
                <strong>{s.name}</strong>
                <div className="muted">
                  {s.duration_minutes} 分鐘 · NT${s.price}
                  {s.payment_mode !== "none" &&
                    ` · ${PAYMENT_MODE_LABEL[s.payment_mode]} NT$${s.payment_mode === "deposit" ? s.deposit_amount : s.price}`}
                </div>
              </Link>
            ))}
          </div>

          {service && (
            <>
              <h2>2. 選擇日期</h2>
              {openDates.length === 0 ? (
                <p className="muted">近 {DAYS_AHEAD} 天沒有可預約的時段。</p>
              ) : (
                <div className="chips">
                  {openDates.map((d) => (
                    <Link key={d} className="chip" href={href({ service: service.id, date: d })} aria-current={d === date}>
                      {formatDateLabel(d)}
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}

          {service && date && (
            <>
              <h2>3. 選擇時段</h2>
              <div className="chips">
                {slots.map((s) => (
                  <Link
                    key={s.toISOString()}
                    className="chip"
                    href={href({ service: service.id, date, time: s.toISOString() })}
                    aria-current={s.getTime() === chosen?.getTime()}
                  >
                    {formatTime(s)}
                  </Link>
                ))}
              </div>
            </>
          )}

          {service && chosen && (
            <>
              <h2>4. 填寫資料</h2>
              <form action={createBooking} className="stack card">
                <p>
                  <strong>{service.name}</strong> · {formatDateTime(chosen)}
                </p>
                <input type="hidden" name="slug" value={provider.slug} />
                <input type="hidden" name="service_id" value={service.id} />
                <input type="hidden" name="starts_at" value={chosen.toISOString()} />
                <input type="hidden" name="date" value={date} />
                <label>
                  姓名
                  <input name="name" required maxLength={50} autoComplete="name" />
                </label>
                <label>
                  手機
                  <input
                    name="phone"
                    required
                    inputMode="tel"
                    pattern="09[0-9]{8}"
                    title="請輸入 09 開頭的 10 碼手機號碼"
                    autoComplete="tel"
                  />
                </label>
                <label>
                  Email（接收預約通知）
                  <input name="email" type="email" required autoComplete="email" />
                </label>
                <button type="submit">送出預約</button>
              </form>
            </>
          )}
        </>
      )}

      {provider.show_branding && <p className="footer-brand">使用 預約連結 建立你的預約頁</p>}
    </main>
  );
}
