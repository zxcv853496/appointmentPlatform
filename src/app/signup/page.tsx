import Link from "next/link";
import { signup } from "@/app/auth/actions";
import { Notice } from "@/components/Notice";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="container">
      <h1>免費註冊</h1>
      <Notice code={error} />
      <form action={signup} className="stack card">
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          密碼（至少 8 個字元）
          <input name="password" type="password" required minLength={8} autoComplete="new-password" />
        </label>
        <button type="submit">註冊</button>
      </form>
      <p className="muted">
        已經有帳號？<Link href="/login">登入</Link>
      </p>
    </main>
  );
}
