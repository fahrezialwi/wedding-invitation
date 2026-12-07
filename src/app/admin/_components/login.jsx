import wedding from "@/config/wedding.json";
import { login } from "@/app/admin/actions";
import s from "@/app/admin/admin.module.css";

export function Login({ salah, siap }) {
  return (
    <div className={s.wrap}>
      <form action={login} className={s.login}>
        <h1 className={s.title}>{wedding.hashtag} Admin</h1>
        {siap ? (
          <>
            <label className={s.label} htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
              className={s.input}
            />
            {salah === "1" && <p className={s.error}>Password salah.</p>}
            {salah === "kunci" && (
              <p className={s.error}>Terlalu banyak percobaan. Coba lagi 15 menit lagi.</p>
            )}
            <button className={s.button}>Masuk</button>
          </>
        ) : (
          <p className={s.error}>ADMIN_PASSWORD belum diatur di environment variable.</p>
        )}
      </form>
    </div>
  );
}
