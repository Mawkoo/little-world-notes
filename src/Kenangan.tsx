import { useEffect, useState } from "react";
import Database from "@tauri-apps/plugin-sql";
import coco from "./assets/Coco.png";
import kodok from "./assets/kodok.png";

type Kenangan = { id: number; tanggal: string; judul: string; cerita: string; foto: string | null };

export default function AlbumKenangan({ db, klaim }: { db: Database; klaim: { kunci: string }[] }) {
  const [isi, setIsi] = useState<Kenangan[]>([]);
  const [judul, setJudul] = useState("");
  const [cerita, setCerita] = useState("");
  const [foto, setFoto] = useState<string | null>(null);

  async function pilihFoto(file?: File) {
    if (!file) return;
    const gambar = await createImageBitmap(file);
    const skala = Math.min(1, 800 / Math.max(gambar.width, gambar.height));
    const kanvas = document.createElement("canvas");
    kanvas.width = gambar.width * skala;
    kanvas.height = gambar.height * skala;
    kanvas.getContext("2d")!.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    setFoto(kanvas.toDataURL("image/jpeg", 0.8));
  }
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
    await db.execute("INSERT INTO kenangan (tanggal, judul, cerita, foto) VALUES ($1, $2, $3, $4)",
      [hariIni(), judul.trim(), cerita.trim(), foto]);
    setFoto(null);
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
        <label className="pilih-foto">
          🖼️ {foto ? "Ganti foto" : "Tambah foto"}
          <input type="file" accept="image/*" hidden onChange={(e) => pilihFoto(e.target.files?.[0])} />
        </label>
        {foto && <img className="pratinjau" src={foto} alt="pratinjau" />}
        <button onClick={simpan}>Simpan 📸</button>
      </section>

      <div className="album">
        {isi.map((m, i) => (
          <div className="polaroid" key={m.id}>
            <div className="foto">
              {m.foto
                ? <img className="asli" src={m.foto} alt={m.judul} />
                : <img src={i % 2 === 0 ? coco : kodok} alt="" />}
            </div>
            <b>{m.judul}</b>
            <p>{m.cerita}</p>
            <small>{m.tanggal}</small>
          </div>
        ))}
      </div>
    </>
  );
}