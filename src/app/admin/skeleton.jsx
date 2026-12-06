// Kerangka (skeleton) + putaran loading selama data admin dimuat dari database.
import s from "./admin.module.css";

const Bar = ({ w = "100%", h = 12 }) => <span className={s.skel} style={{ width: w, height: h }} />;

export function ContentSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <div className={s.loadingRow}>
        <span className={s.spinner} aria-hidden="true" />
        Memuat data…
      </div>
      <div className={s.stats}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={s.stat}>
            <Bar w="45%" h={22} />
            <Bar w="75%" h={10} />
          </div>
        ))}
      </div>
      <div className={s.grid3}>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={s.rankCard}>
            <Bar w="50%" h={14} />
            {Array.from({ length: 5 }, (_, j) => (
              <Bar key={j} w={`${90 - j * 12}%`} h={10} />
            ))}
          </div>
        ))}
      </div>
      <div className={s.rankCard}>
        {Array.from({ length: 6 }, (_, i) => (
          <Bar key={i} h={14} />
        ))}
      </div>
    </div>
  );
}

// Dipakai loading.jsx: muatan pertama (sebelum cek login & menu selesai).
export function AdminSkeleton() {
  return (
    <div className={s.wrap}>
      <div className={s.page}>
        <header className={s.header}>
          <Bar w={240} h={26} />
        </header>
        <nav className={s.tabs} aria-hidden="true">
          {[70, 85, 130, 105, 95, 135].map((w, i) => (
            <span key={i} className={s.tab}>
              <Bar w={w} h={12} />
            </span>
          ))}
        </nav>
        <ContentSkeleton />
      </div>
    </div>
  );
}
