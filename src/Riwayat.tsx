import { useState } from "react";

type Props = {
  sesi: { id: number; waktu: number; koin: number }[];
  tugas: { id: number; nama: string; selesai: number }[];
  jurnal: { tanggal: string; isi: string }[];
  bukaJurnal: (tanggal: string) => void;
};

export default function Riwayat({ sesi, tugas, jurnal, bukaJurnal }: Props) {
  const [cari, setCari] = useState("");
  const kata = cari.trim().toLowerCase();
  const hasilTugas = kata ? tugas.filter((t) => t.nama.toLowerCase().includes(kata)) : [];
  const hasilJurnal = kata ? jurnal.filter((j) => j.isi.toLowerCase().includes(kata)) : [];

  return (
    <>
      <section className="card daftar">
        <h3>🔍 Cari</h3>
        <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari tugas atau jurnal..." />
        {hasilTugas.map((t) => (
          <p key={t.id}>{t.selesai ? "✅" : "⬜"} {t.nama}</p>
        ))}
        {hasilJurnal.map((j) => (
          <p key={j.tanggal}>
            <button onClick={() => bukaJurnal(j.tanggal)}>📔 {j.tanggal}</button> {j.isi.slice(0, 50)}
          </p>
        ))}
        {kata && hasilTugas.length + hasilJurnal.length === 0 && <p>Nggak ketemu 🥺</p>}
      </section>

      <section className="card daftar">
        <h3>⏱️ Riwayat fokus</h3>
        {sesi.length === 0 && <p>Belum ada sesi.</p>}
        {[...sesi].reverse().slice(0, 10).map((s) => (
          <p key={s.id}>{new Date(s.waktu).toLocaleString("id-ID")} · +{s.koin} 🪙</p>
        ))}
      </section>
    </>
  );
}