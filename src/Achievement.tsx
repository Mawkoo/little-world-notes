type Props = {
  tugas: number; menit: number; jurnal: number; rutin: number;
  klaim: { kunci: string }[];
  ambil: (kunci: string, koin: number) => void;
};

export default function Achievement({ tugas, menit, jurnal, rutin, klaim, ambil }: Props) {
  const daftar = [
    { id: "tugas1", ikon: "🌱", nama: "Langkah Pertama (1 tugas)", nilai: tugas, target: 1, koin: 10 },
    { id: "tugas10", ikon: "⭐", nama: "Rajin (10 tugas)", nilai: tugas, target: 10, koin: 25 },
    { id: "tugas50", ikon: "🏆", nama: "Juara (50 tugas)", nilai: tugas, target: 50, koin: 100 },
    { id: "fokus10jam", ikon: "⏳", nama: "Fokus 10 jam (menit)", nilai: menit, target: 600, koin: 100 },
    { id: "jurnal7", ikon: "📔", nama: "Penulis (7 hari jurnal)", nilai: jurnal, target: 7, koin: 40 },
    { id: "rutin30", ikon: "🌞", nama: "Konsisten (30 centang)", nilai: rutin, target: 30, koin: 50 },
  ];

  return (
    <section className="card daftar">
      <h3>🏅 Achievement</h3>
      {daftar.map((a) => {
        const kunci = "badge-" + a.id;
        const sudah = klaim.some((k) => k.kunci === kunci);
        return (
          <div key={a.id}>
            <p>{a.ikon} <b>{a.nama}</b> · {Math.min(a.nilai, a.target)}/{a.target}</p>
            <progress value={Math.min(a.nilai, a.target)} max={a.target} />{" "}
            <button disabled={sudah || a.nilai < a.target} onClick={() => ambil(kunci, a.koin)}>
              {sudah ? "Diraih ✅" : `Klaim +${a.koin}`}
            </button>
          </div>
        );
      })}
    </section>
  );
}