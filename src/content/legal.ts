import type { AppLocale } from "@/i18n/config";

// DRAFT legal texts based on docs/SPEC.md section 7. They must be reviewed by a
// professional before paid plans launch; the pages say so at the top.

export type LegalDoc = {
  title: string;
  updated: string;
  intro: string;
  sections: { heading: string; items: string[] }[];
};

type Docs = { privacy: LegalDoc; terms: LegalDoc };

const zh: Docs = {
  privacy: {
    title: "隱私權政策",
    updated: "最後更新：2026 年 12 月",
    intro:
      "「約好」（以下稱本平台）提供個人工作者建立預約頁，讓客人線上預約。本政策說明我們蒐集哪些資料、如何使用，以及你的權利。",
    sections: [
      {
        heading: "我們蒐集的資料",
        items: [
          "工作者：註冊用的 Email、密碼（加密保存）、預約頁名稱與網址、服務項目、營業時間、收款帳戶資訊，以及選擇連結時的 LINE 使用者識別碼。",
          "使用 Google 或 LINE 登入的工作者：該帳號提供的姓名、大頭貼、Email，以及 LINE 使用者識別碼。Email 用於登入與寄送預約通知；姓名只用來預先填入預約頁名稱；LINE 使用者識別碼用於登入，並在你加入平台官方帳號好友時自動連結 LINE 通知（可在設定中解除）。",
          "預約者：預約時填寫的姓名、手機、Email，預約的服務與時段，以及選填的轉帳末五碼。",
          "早期候補名單（已停止收集）：Email、IG 帳號（選填）、職業類別。",
        ],
      },
      {
        heading: "資料的用途",
        items: [
          "提供預約、付款提醒、取消與通知等服務。",
          "預約者的資料只會提供給該筆預約的工作者，用於聯絡與服務。",
          "本平台不會販售個人資料，也不會用於與服務無關的行銷。",
        ],
      },
      {
        heading: "資料的歸屬與刪除",
        items: [
          "預約資料歸該工作者所有，由工作者管理。",
          "預約者可以向工作者或本平台要求刪除自己的預約資料。",
          "已完成的預約在保留 1 年後會自動匿名化。",
        ],
      },
      {
        heading: "第三方服務",
        items: [
          "資料存放於 Supabase；寄信使用 Resend；Google 與 LINE 登入使用 Google 和 LINE Login；LINE 通知使用 LINE Messaging API。這些服務只在提供本平台功能的必要範圍內處理資料。",
        ],
      },
      {
        heading: "聯絡我們",
        items: ["對本政策或個人資料有任何問題，請透過本平台公布的聯絡方式與我們聯繫。"],
      },
    ],
  },
  terms: {
    title: "服務條款",
    updated: "最後更新：2026 年 12 月",
    intro: "使用「約好」即表示你同意以下條款。若你不同意，請停止使用本平台。",
    sections: [
      {
        heading: "服務內容",
        items: [
          "本平台提供預約頁、預約管理與通知等工具，協助個人工作者接受預約。",
          "本平台不代收任何款項。訂金或費用由預約者直接轉帳給工作者，相關的收款、退款與爭議由工作者與預約者自行處理。",
        ],
      },
      {
        heading: "工作者的責任",
        items: [
          "提供正確的服務、價格、營業時間與收款資訊。",
          "妥善使用預約者的個人資料，僅用於該筆預約的聯絡與服務。",
          "不得利用本平台從事違法或侵害他人權益的行為。",
          "上傳到預約頁的圖片與文字，須為你本人所有或已取得合法使用權；違反法令或侵害他人權益的內容，本平台得逕行移除。",
        ],
      },
      {
        heading: "預約者的責任",
        items: [
          "提供正確的聯絡資料，並依工作者設定的期限付款或取消。",
          "逾期未付款的預約可能會被自動取消。",
        ],
      },
      {
        heading: "方案與費用",
        items: [
          "各方案的每月預約數與功能以本平台公布為準。",
          "測試期間所有方案免費；正式收費前會另行公告。",
        ],
      },
      {
        heading: "免責與變更",
        items: [
          "本平台盡力維持服務穩定，但不保證服務不中斷或無錯誤。",
          "本平台得修改本條款，修改後會公告於本頁。",
        ],
      },
    ],
  },
};

const en: Docs = {
  privacy: {
    title: "Privacy Policy",
    updated: "Last updated: December 2026",
    intro:
      "Yuehao (\"we\") lets solo professionals create booking pages that clients book through online. This policy explains what we collect, how we use it and your rights.",
    sections: [
      {
        heading: "What we collect",
        items: [
          "Providers: sign-up email, password (stored hashed), booking page name and URL, services, business hours, bank details, and a LINE user ID if you connect LINE.",
          "Providers who log in with Google or LINE: the name, profile picture and email from that account, and the LINE user ID. The email is used to log in and send booking notifications; the name only pre-fills your booking page name; the LINE user ID is used to log in and to link LINE notifications automatically when you add the official account as a friend (you can unlink in settings).",
          "Clients: the name, mobile number and email entered when booking, the service and time booked, and the optional last 5 digits of a transfer.",
          "Early waitlist (no longer collected): email, Instagram handle (optional) and occupation.",
        ],
      },
      {
        heading: "How we use it",
        items: [
          "To provide bookings, payment reminders, cancellations and notifications.",
          "A client's details are shared only with the provider of that booking, for contact and service.",
          "We don't sell personal data or use it for unrelated marketing.",
        ],
      },
      {
        heading: "Ownership and deletion",
        items: [
          "Booking data belongs to and is managed by the provider.",
          "Clients may ask the provider or us to delete their booking data.",
          "Completed bookings are anonymized automatically after 1 year.",
        ],
      },
      {
        heading: "Third-party services",
        items: [
          "Data is stored with Supabase; email is sent with Resend; Google and LINE log-in use Google and LINE Login; LINE notifications use the LINE Messaging API. They process data only as needed to run the service.",
        ],
      },
      {
        heading: "Contact",
        items: ["For questions about this policy or your data, contact us through the channels listed on the site."],
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    updated: "Last updated: December 2026",
    intro: "By using Yuehao you agree to these terms. If you don't agree, please stop using the service.",
    sections: [
      {
        heading: "The service",
        items: [
          "We provide booking pages, booking management and notifications for solo professionals.",
          "We never collect payments. Deposits and fees are transferred by clients directly to providers, who handle payments, refunds and disputes with their clients.",
        ],
      },
      {
        heading: "Provider responsibilities",
        items: [
          "Keep services, prices, hours and bank details accurate.",
          "Use clients' personal data only to contact and serve them for their booking.",
          "Don't use the service for anything unlawful or harmful to others.",
          "Photos and text you put on your booking page must be yours or used with permission. We may remove content that breaks the law or infringes others' rights.",
        ],
      },
      {
        heading: "Client responsibilities",
        items: [
          "Give correct contact details and pay or cancel within the provider's deadlines.",
          "Unpaid bookings may be cancelled automatically after the deadline.",
        ],
      },
      {
        heading: "Plans and fees",
        items: [
          "Monthly booking limits and features per plan are as published on the site.",
          "All plans are free during the beta; paid plans will be announced in advance.",
        ],
      },
      {
        heading: "Disclaimer and changes",
        items: [
          "We work to keep the service reliable but can't guarantee it will be uninterrupted or error-free.",
          "We may update these terms and will publish changes on this page.",
        ],
      },
    ],
  },
};

export const LEGAL: Record<AppLocale, Docs> = { "zh-TW": zh, en };
