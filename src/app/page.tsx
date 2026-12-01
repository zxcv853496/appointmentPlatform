import Link from "next/link";

export default function Home() {
  return (
    <main className="container">
      <h1>3 分鐘開好你的預約頁</h1>
      <p className="muted">
        給靠 IG 接單的美甲、美睫、攝影、家教。把預約連結貼在 IG 簡介，客人免註冊就能預約、轉帳付訂金。
      </p>
      <div className="row" style={{ marginTop: 24 }}>
        <Link className="button" href="/signup">免費註冊</Link>
        <Link className="button secondary" href="/login">登入</Link>
      </div>
    </main>
  );
}
