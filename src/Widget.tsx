import { useEffect, useState } from "react";
import Database from "@tauri-apps/plugin-sql";
import { getCurrentWindow } from "@tauri-apps/api/window";
import coco from "./assets/Coco.png";
import kodok from "./assets/kodok.png";
import cocoMerem from "./assets/Coco_merem.png";
import kodokMerem from "./assets/kodok_merem.png";

type Baris = { id: number; nama: string; jenis: string };
const hariIni = () => new Date().toLocaleDateString("sv-SE");

export default function Widget() {
  const [db, setDb] = useState<Database | null>(null);
  const [daftar, setDaftar] = useState<Baris[]>([]);
  const [hewan, setHewan] = useState<{ id: string; kenyang: number; waktu: number }[]>([]);
  const [detak, setDetak] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setDetak((n) => n + 1), 500);
    return () => clearInterval(t);
  }, []);

  async function muat(d: Database) {
    setDaftar(await d.select<Baris[]>(
      `SELECT id, nama, 'tugas' AS jenis FROM tugas WHERE selesai = 0 AND dihapus = 0
       UNION ALL
       SELECT id, nama, 'rutin' AS jenis FROM rutin WHERE dihapus = 0 AND instr(hari, $1) > 0
       AND id NOT IN (SELECT rutin_id FROM centang WHERE tanggal = $2)`,
      [String(new Date().getDay()), hariIni()]
    ));
    setHewan(await d.select("SELECT * FROM hewan"));
  }

  useEffect(() => {
    document.documentElement.classList.add("widget");
    let t: number;
    Database.load("sqlite:littleworld.db").then((d) => {
      setDb(d);
      const segarkan = () => muat(d).catch(console.error);
      segarkan();
      t = window.setInterval(segarkan, 2000);
    });
    return () => clearInterval(t);
  }, []);

  async function centang(b: Baris) {
    if (!db) return;
    if (b.jenis === "tugas") {
      await db.execute("UPDATE tugas SET selesai = 1, selesai_pada = $1 WHERE id = $2", [Date.now(), b.id]);
    } else {
      await db.execute("INSERT OR IGNORE INTO centang VALUES ($1, $2)", [b.id, hariIni()]);
    }
    await muat(db);
  }

  const jam = new Date().getHours();
  const tidur = jam >= 22 || jam < 5;
  const merem = tidur || detak % 6 === 0;
  const giliran = Math.floor(detak / 10) % 2 === 0 ? "oyen" : "katak";

  function ngomong() {
    if (tidur) return "Zzz... 💤";
    const h = hewan.find((x) => x.id === giliran);
    if (h && h.kenyang - Math.floor((Date.now() - h.waktu) / 600000) < 30) return "Aku laper... sedih 🥺";
    if (daftar.length > 0) return `Jangan lupa: ${daftar[Math.floor(detak / 20) % daftar.length].nama}!`;
    return "Semua beres, aku senang! 🥰";
  }

  return (
    <div className="kotak-widget">
      <div className={`balon-widget ${giliran}`}>{ngomong()}</div>
      <div className={tidur ? "peliharaan tidur" : "peliharaan"}>
        <img className="w-coco" src={merem ? cocoMerem : coco} alt="Coco" />
        <img className="w-piyung" src={merem ? kodokMerem : kodok} alt="Piyung" />
      </div>
      <div className="kertas">
        <div className="pegangan" data-tauri-drag-region>📝 Hari ini (geser di sini)</div>
        <button className="tutup" onClick={() => getCurrentWindow().close()}>✕</button>
        {daftar.length === 0 && <p>Beres semua! 🎉</p>}
        {["tugas", "rutin"].map((jenis) => (
          <div key={jenis}>
            <b>{jenis === "tugas" ? "📌 Tugas" : "🌞 Rutinitas"}</b>
            {daftar.filter((b) => b.jenis === jenis).map((b) => (
              <label key={b.id}>
                <input type="checkbox" checked={false} onChange={() => centang(b)} /> {b.nama}
              </label>
            ))}
            {daftar.every((b) => b.jenis !== jenis) && <p>Kosong ✨</p>}
          </div>
        ))}
      </div>
    </div>
  );
}