import { useEffect, useState } from "react";
import Database from "@tauri-apps/plugin-sql";
import coco from "./assets/Coco.png";
import kodok from "./assets/kodok.png";

type Kenangan = { id: number; tanggal: string; judul: string; cerita: string };

export default function AlbumKenangan({ db, klaim }: { db: Database; klaim: { kunci: string }[] }) {
  const [isi, setIsi] = useState<Kenangan[]>([]);
  const [judul, setJudul] = useState("");
  const [cerita, setCerita] = useState("");
  const hariIni = () => new Date().toLocaleDateString("sv-SE");

  async function muat() {
    for (const k of klaim.filter((x) => x.kunci.startsWith("badge-"))) {
      await db.execute(
        "INSERT OR IGNORE INTO kenangan (tanggal, judul, cerita, kunci) VALUES ($1, $2, $3, $4)",
        [hariIni(), "Achievement baru! 🏅", k.kunci.replace("badge-", ""), k.kunci]
      );
    }
    setIsi(await db.select<Kenangan[]>("SELECT * FROM kenangan ORDER BY id DESC"));
  }

  useEffect(() => { muat(); }, []);

  async function simpan() {
    if (judul.trim() === "") return;
    await db.execute("INSERT INTO kenangan (tanggal, judul, cerita) VALUES ($1, $2, $3)",
      [hariIni(), judul.trim(), cerita.trim()]);
    setJudul("");
    setCerita("");
    await muat();
  }

  return (
    <>
      <section className="card daftar">
        <h3>✨ Momen baru</h3>
        <input value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Judul momen" />
        <input value={cerita} onChange={(e) => setCerita(e.target.value)} placeholder="Ceritain dikit..." />
        <button onClick={simpan}>Simpan 📸</button>
      </section>

      <div className="album">
        {isi.map((m, i) => (
          <div className="polaroid" key={m.id}>
            <div className="foto"><img src={i % 2 === 0 ? coco : kodok} alt="" /></div>
            <b>{m.judul}</b>
            <p>{m.cerita}</p>
            <small>{m.tanggal}</small>
          </div>
        ))}
      </div>
    </>
  );
}