import { useState } from "react";

export type Quest = { id: number; tanggal: string; nama: string; selesai: number };
type Props = {
  quest: Quest[];
  klaim: { kunci: string }[];
  jalankan: (sql: string, data: unknown[]) => void;
};

export default function Misi({ quest, klaim, jalankan }: Props) {
  const [teks, setTeks] = useState("");
  const hari = new Date().toLocaleDateString("sv-SE");
  const daftar = quest.filter((q) => q.tanggal === hari);
  const beres = daftar.filter((q) => q.selesai).length;
  const sisaJam = 24 - new Date().getHours();
  const peti = "peti-" + hari;
  const sudahBuka = klaim.some((k) => k.kunci === peti);
  const bisaBuka = daftar.length >= 3 && beres === daftar.length && !sudahBuka;

  function tambah() {
    if (!teks.trim()) return;
    jalankan("INSERT INTO quest (tanggal, nama, selesai) VALUES ($1, $2, 0)", [hari, teks.trim()]);
    setTeks("");
  }

  return (
    <section className="misi">
      <h3>🗺️ Misi Hari Ini</h3>
      <small>⏳ sisa ±{sisaJam} jam · {beres}/{daftar.length} selesai</small>
      <progress value={beres} max={daftar.length || 1} />

      {daftar.map((q, i) => (
        <div key={q.id} className={q.selesai ? "tiket beres" : "tiket"}>
          <span className="nomor">#{i + 1}</span>
          <div>
            <b>{q.nama}</b>
            <small>+15 🪙 · +25 EXP</small>
          </div>
          {q.selesai ? <span className="stempel">BERES</span> : (
            <>
              <button onClick={() => jalankan("UPDATE quest SET selesai = 1 WHERE id = $1", [q.id])}>✔</button>
              <button onClick={() => jalankan("DELETE FROM quest WHERE id = $1", [q.id])}>✕</button>
            </>
          )}
        </div>
      ))}

      <input value={teks} onChange={(e) => setTeks(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && tambah()} placeholder="Misi baru hari ini..." />
      <button onClick={tambah}>＋</button>

      <button className="peti" disabled={!bisaBuka}
        onClick={() => jalankan("INSERT OR IGNORE INTO klaim VALUES ($1, $2)", [peti, 30])}>
        {sudahBuka ? "🎉 Peti udah dibuka" : bisaBuka ? "🎁 Buka peti (+30)" : "🔒 Beresin min. 3 misi"}
      </button>
    </section>
  );
}