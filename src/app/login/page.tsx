import Link from "next/link";
import { login } from "@/app/auth/actions";
import { Notice } from "@/components/Notice";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { error, notice } = await searchParams;
  return (
    <main className="container">
      <h1>登入</h1>
      <Notice code={error} />
      <Notice code={notice} ok />
      <form action={login} className="stack card">
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          密碼
          <input name="password" type="password" required autoComplete="current-password" />
        </label>
        <button type="submit">登入</button>
      </form>
      <p className="muted">
        還沒有帳號？<Link href="/signup">免費註冊</Link>
      </p>
    </main>
  );
}
