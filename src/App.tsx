import "./App.css";
import { useEffect, useState } from "react";
import Database from "@tauri-apps/plugin-sql";
import coco from "./assets/Coco.png";
import cocoMerem from "./assets/Coco_merem.png";
import kodok from "./assets/kodok.png";
import kodokMerem from "./assets/kodok_merem.png";

const gambar: Record<string, string[]> = {
  oyen: [coco, cocoMerem],
  katak: [kodok, kodokMerem],
};

type Tugas = { id: number; nama: string; selesai: number; dihapus: number };
type Hewan = { id: string; kenyang: number; waktu: number; makan: number; nama: string | null };
type Stok = { id: string; dibeli: number; dipakai: number };

const MAKANAN = [
  { id: "ikan", nama: "Ikan", ikon: "🐟", harga: 10, untuk: "oyen" },
  { id: "serangga", nama: "Serangga", ikon: "🦗", harga: 10, untuk: "katak" },
];

function hitungKenyang(h: Hewan) {
  const lewat = Math.floor((Date.now() - h.waktu) / 600000);
  return Math.max(0, h.kenyang - lewat);
}

function App() {
      const [tugas, setTugas] = useState<Tugas[]>([]);
      const [teks, setTeks] = useState("");
      const [db, setDb] = useState<Database | null>(null);
      const [hewan, setHewan] = useState<Hewan[]>([]);
      const [, setDetak] = useState(0);
      const [stok, setStok] = useState<Stok[]>([]);

      function sisa(id: string) {
        const s = stok.find((x) => x.id === id);
        return s ? s.dibeli - s.dipakai : 0;
      }

      const terpakai =
        hewan.reduce((total, h) => total + h.makan * 10, 0) +
        MAKANAN.reduce((total, m) => total + (stok.find((s) => s.id === m.id)?.dibeli ?? 0) * m.harga, 0);
      const koin = tugas.filter((t) => t.selesai).length * 20 - terpakai;

      async function muat(d: Database) {
        const data = await d.select<Tugas[]>("SELECT * FROM tugas");
        setTugas(data);

        setHewan(await d.select<Hewan[]>(
          "SELECT hewan.*, nama_hewan.nama FROM hewan LEFT JOIN nama_hewan ON hewan.id = nama_hewan.id ORDER BY hewan.id DESC"
        ));
        
        setStok(await d.select<Stok[]>("SELECT * FROM stok"));
      }

      useEffect(() => {
        async function buka() {
          const d = await Database.load("sqlite:littleworld.db");
          await d.execute(
            "CREATE TABLE IF NOT EXISTS tugas (id INTEGER PRIMARY KEY, nama TEXT, selesai INTEGER DEFAULT 0)"
          );
          await d.execute(
            "CREATE TABLE IF NOT EXISTS hewan (id TEXT PRIMARY KEY, kenyang INTEGER, waktu INTEGER, makan INTEGER)"
          );
          await d.execute(
            "INSERT OR IGNORE INTO hewan VALUES ('oyen', 50, $1, 0), ('katak', 50, $2, 0)",
            [Date.now(), Date.now()]
          );
          await d.execute(
            "CREATE TABLE IF NOT EXISTS nama_hewan (id TEXT PRIMARY KEY, nama TEXT)"
          );
          await d.execute("ALTER TABLE tugas ADD COLUMN dihapus INTEGER DEFAULT 0").catch(() => {});

          await d.execute("CREATE TABLE IF NOT EXISTS stok (id TEXT PRIMARY KEY, dibeli INTEGER, dipakai INTEGER)");
          setDb(d);
          await muat(d);
        }
        buka().catch(console.error);
      }, []);

      useEffect(() => {
        const jam = setInterval(() => setDetak((n) => n + 1), 60000);
        return () => clearInterval(jam);
      }, []);

      async function beli(id: string, harga: number) {
        if (!db || koin < harga) return;
        await db.execute(
          "INSERT INTO stok VALUES ($1, 1, 0) ON CONFLICT(id) DO UPDATE SET dibeli = dibeli + 1",
          [id]
        );
        await muat(db);
      }

      async function kasihMakan(h: Hewan) {
        const makanan = MAKANAN.find((m) => m.untuk === h.id);
        const sekarang = hitungKenyang(h);
        if (!db || !makanan || sisa(makanan.id) < 1 || sekarang >= 100) return;
        await db.execute("UPDATE hewan SET kenyang = $1, waktu = $2 WHERE id = $3", [
          Math.min(100, sekarang + 20), Date.now(), h.id,
        ]);
        await db.execute("UPDATE stok SET dipakai = dipakai + 1 WHERE id = $1", [makanan.id]);
        await muat(db);
        elus(h.id);
      }

      async function gantiNama(id: string, nama: string) {
        if (!db || nama.trim() === "") return;
        await db.execute("INSERT OR REPLACE INTO nama_hewan VALUES ($1, $2)", [id, nama.trim()]);
        await muat(db);
      }

      async function tambah() {
        if (!db || teks.trim() === "") return;
        await db.execute("INSERT INTO tugas (nama) VALUES ($1)", [teks]);
        setTeks("");
        await muat(db);
      }

      async function selesaikan(id: number) {
        if (!db) return;
        await db.execute("UPDATE tugas SET selesai = 1 WHERE id = $1", [id]);
        await muat(db);
      }

      async function hapus(id: number) {
        if (!db) return;
        await db.execute("UPDATE tugas SET dihapus = 1 WHERE id = $1", [id]);
        await muat(db);
      }

      const [merem, setMerem] = useState(false);

      useEffect(() => {
        const kedip = setInterval(() => {
          setMerem(true);
          setTimeout(() => setMerem(false), 200);
        }, 3000);
        return () => clearInterval(kedip);
      }, []);

      const terlihat = tugas.filter((t) => !t.dihapus);

      const [disayang, setDisayang] = useState<string | null>(null);

      function elus(id: string) {
        setDisayang(id);
        setTimeout(() => setDisayang(null), 1000);
      }

      const [halaman, setHalaman] = useState("rumah");

      const [posisi, setPosisi] = useState<Record<string, number>>({ oyen: 10, katak: 65 });

      useEffect(() => {
        const jalan = setInterval(() => {
          setPosisi({ oyen: Math.random() * 30, katak: 58 + Math.random() * 16 });
        }, 3000);
        return () => clearInterval(jalan);
      }, []);

      const sekarangJam = new Date().getHours();
      const malam = sekarangJam >= 18 || sekarangJam < 6;

      function ngomong(h: Hewan) {
        const k = hitungKenyang(h);
        if (k < 30) return "Laper~ 🥺";
        if (k >= 80) return "Kenyang! 😋";
        return "Main yuk ✨";
      }

  return (
    <main className="dashboard">
      <header className="topbar">
        <h1>Little World</h1>
        <span className="coin">🪙 {koin}</span>
      </header>

      <nav className="menu">
        <button className={halaman === "rumah" ? "aktif" : ""} onClick={() => setHalaman("rumah")}>🏡 Rumah</button>
        <button className={halaman === "catatan" ? "aktif" : ""} onClick={() => setHalaman("catatan")}>📒 Catatan</button>
        <button className={halaman === "toko" ? "aktif" : ""} onClick={() => setHalaman("toko")}>🛒 Toko</button>
      </nav>

      {halaman === "rumah" && (
        <>
          <section className={malam ? "dunia malam" : "dunia"}>
            <span className="hiasan awan">{malam ? "🌙" : "☁️"}</span>
            <span className="hiasan pohon">🌳</span>
            <span className="hiasan bunga">🌷</span>
            <div className="kolam" />

            {hewan.map((h) => (
              <div key={h.id} className={`warga w-${h.id}`} style={{ left: `${posisi[h.id]}%` }} onClick={() => elus(h.id)}>
                <span className="balon">{ngomong(h)}</span>
                
                {disayang === h.id && <span className="hati">❤️</span>}
                <img className="pet" src={gambar[h.id][merem ? 1 : 0]} alt={h.id} />
              </div>
            ))}
          </section>

          <section className="pets">
            {hewan.map((h) => (
              <div className="card" key={h.id}>
                <input
                  className="nama"
                  defaultValue={h.nama ?? (h.id === "oyen" ? "Coco" : "Katak")}
                  onChange={(e) => gantiNama(h.id, e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                />
                <progress value={hitungKenyang(h)} max={100} />
                <p>Kenyang: {hitungKenyang(h)}/100</p>
                <button onClick={() => kasihMakan(h)} disabled={sisa(h.id === "oyen" ? "ikan" : "serangga") < 1}>
                  Kasih {h.id === "oyen" ? "🐟" : "🦗"} ({sisa(h.id === "oyen" ? "ikan" : "serangga")})
                </button>
              </div>
            ))}
          </section>
        </>
      )}

      {halaman === "toko" && (
        <section className="pets">
          {MAKANAN.map((m) => (
            <div className="card" key={m.id}>
              <div style={{ fontSize: 48 }}>{m.ikon}</div>
              <h3>{m.nama}</h3>
              <p>Di tas: {sisa(m.id)}</p>
              <button onClick={() => beli(m.id, m.harga)} disabled={koin < m.harga}>
                Beli ({m.harga} 🪙)
              </button>
            </div>
          ))}
        </section>
      )}

      {halaman === "catatan" && (
        <section className="card buku">
          <h2>Tugas hari ini</h2>

          <input
            value={teks}
            onChange={(e) => setTeks(e.target.value)}
            placeholder="Mau ngerjain apa?"
          />
          <button onClick={tambah}>Tambah</button>

          {terlihat.length === 0 && <p>Belum ada tugas.</p>}

          {terlihat.map((t) => (
            <p key={t.id}>
              {t.nama}{" "}
              <button onClick={() => selesaikan(t.id)} disabled={t.selesai === 1}>
                {t.selesai ? "✅" : "Selesai"}
              </button>{" "}
              <button onClick={() => hapus(t.id)}>🗑️</button>
            </p>
          ))}
        </section>
      )}
    </main>
  );
}

export default App;