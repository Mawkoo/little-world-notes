import { useState } from "react";

type Props = {
  tugas: { id: number; nama: string; selesai_pada: number | null }[];
  sesi: { id: number; waktu: number }[];
  jurnal: { tanggal: string }[];
  rutin: { id: number; nama: string; hari: string }[];
  centang: { rutin_id: number; tanggal: string }[];
};

const kunci = (d: Date) => d.toLocaleDateString("sv-SE");

export default function Kalender({ tugas, sesi, jurnal, rutin, centang }: Props) {
  const [bulan, setBulan] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [pilih, setPilih] = useState(kunci(new Date()));

  const y = bulan.getFullYear();
  const m = bulan.getMonth();
  const kosong = (bulan.getDay() + 6) % 7;
  const jumlah = new Date(y, m + 1, 0).getDate();

  const isiHari = (t: string) => ({
    tugas: tugas.filter((x) => x.selesai_pada && kunci(new Date(x.selesai_pada)) === t),
    fokus: sesi.filter((x) => kunci(new Date(x.waktu)) === t).length,
    jurnal: jurnal.some((x) => x.tanggal === t),
    centang: centang.filter((x) => x.tanggal === t).length,
  });

  const d = isiHari(pilih);
  const jadwal = rutin.filter((r) => r.hari.includes(String(new Date(pilih + "T00:00").getDay())));

  return (
    <section className="card">
      <div className="menu">
        <button onClick={() => setBulan(new Date(y, m - 1, 1))}>◀</button>
        <b>{bulan.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</b>
        <button onClick={() => setBulan(new Date(y, m + 1, 1))}>▶</button>
      </div>

      <div className="kalender">
        {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => <b key={h}>{h}</b>)}
        {Array.from({ length: kosong }, (_, i) => <span key={"k" + i} />)}
        {Array.from({ length: jumlah }, (_, i) => {
          const t = kunci(new Date(y, m, i + 1));
          const a = isiHari(t);
          const ada = a.tugas.length + a.fokus + a.centang > 0 || a.jurnal;
          return (
            <button key={t} className={t === pilih ? "aktif" : ""} onClick={() => setPilih(t)}>
              {i + 1}
              <small>{ada ? "●" : " "}</small>
            </button>
          );
        })}
      </div>

      <h3>{pilih}</h3>
      <p>✅ {d.tugas.length} tugas · ⏱️ {d.fokus} sesi · 🌞 {d.centang} rutinitas · 📔 {d.jurnal ? "ada jurnal" : "belum ada jurnal"}</p>
      {d.tugas.map((t) => <p key={t.id}>✅ {t.nama}</p>)}
      <p><b>Jadwal:</b> {jadwal.map((r) => r.nama).join(", ") || "kosong"}</p>
    </section>
  );
}