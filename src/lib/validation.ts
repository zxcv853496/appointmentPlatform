import type messages from "../../messages/zh-TW.json";

// Client-side form validation. The database constraints stay the source of truth;
// this only explains problems before the form is sent.

export type ValidationKey = keyof (typeof messages)["validation"];
export type FieldError = { key: ValidationKey; values?: Record<string, string | number> };
export type FieldErrors = Record<string, FieldError>;

type Validatable = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Turns the browser's constraint validation (required, pattern, min ...) into a message key. */
export function nativeError(el: Validatable): FieldError | null {
  const v = el.validity;
  if (v.valid) return null;
  if (v.valueMissing) return { key: "required" };
  if (v.badInput) return { key: "number" };
  if (v.typeMismatch) return { key: el.type === "email" ? "email" : "invalid" };
  if (v.patternMismatch) {
    const custom = el.dataset.patternMessage as ValidationKey | undefined;
    return { key: custom ?? "invalid" };
  }
  if (v.tooShort && "minLength" in el) return { key: "minLength", values: { min: el.minLength } };
  if (v.rangeUnderflow && "min" in el) return { key: "min", values: { min: el.min } };
  if (v.rangeOverflow && "max" in el) return { key: "max", values: { max: el.max } };
  if (v.stepMismatch && "step" in el) return { key: "step", values: { step: el.step } };
  return { key: "invalid" };
}

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/** Cross-field rules, referenced by name so server components can pick them. */
export const CHECKS = {
  /** Deposit amount is needed for "deposit" and can't exceed the price. */
  deposit(fd: FormData): FieldErrors {
    if (str(fd, "payment_mode") !== "deposit") return {};
    const deposit = Number(str(fd, "deposit_amount"));
    if (!str(fd, "deposit_amount")) return { deposit_amount: { key: "depositRequired" } };
    if (deposit > Number(str(fd, "price"))) return { deposit_amount: { key: "depositTooHigh" } };
    return {};
  },

  /** Each open weekday needs a start before its end. */
  hours(fd: FormData): FieldErrors {
    const errors: FieldErrors = {};
    for (let d = 0; d < 7; d++) {
      if (!fd.get(`open_${d}`)) continue;
      const start = str(fd, `start_${d}`);
      const end = str(fd, `end_${d}`);
      if (!start) errors[`start_${d}`] = { key: "required" };
      if (!end) errors[`end_${d}`] = { key: "required" };
      else if (start && end <= start) errors[`end_${d}`] = { key: "timeRange" };
    }
    return errors;
  },

  /** Time off: a start date, and an end date not before it. */
  dateRange(fd: FormData): FieldErrors {
    const from = str(fd, "from");
    const to = str(fd, "to");
    if (!from) return { from: { key: "required" } };
    if (to && to < from) return { to: { key: "dateRange" } };
    return {};
  },
  /** Provider-added booking: a date and a time are both needed. */
  manualBooking(fd: FormData): FieldErrors {
    const errors: FieldErrors = {};
    if (!str(fd, "date")) errors.date = { key: "required" };
    if (!str(fd, "time")) errors.time = { key: "required" };
    return errors;
  },

  /** New password typed twice. */
  passwordMatch(fd: FormData): FieldErrors {
    const confirm = str(fd, "password_confirm");
    if (confirm && confirm !== String(fd.get("password") ?? "")) {
      return { password_confirm: { key: "passwordMismatch" } };
    }
    return {};
  },
} satisfies Record<string, (fd: FormData) => FieldErrors>;

export type CheckName = keyof typeof CHECKS;

export function runChecks(fd: FormData, checks: CheckName[]): FieldErrors {
  return Object.assign({}, ...checks.map((name) => CHECKS[name](fd)));
}
