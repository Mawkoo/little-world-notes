import "./App.css";
import { useEffect, useRef, useState } from "react";
import Database from "@tauri-apps/plugin-sql";
import coco from "./assets/Coco.png";
import cocoMerem from "./assets/Coco_merem.png";
import kodok from "./assets/kodok.png";
import kodokMerem from "./assets/kodok_merem.png";
import Backup from "./Backup";
import StatusPet from "./StatusPet";
import Hadiah, { Klaim } from "./Hadiah";
import Riwayat from "./Riwayat";
import Ide from "./Ide";
import Achievement from "./Achievement";
import AlbumKenangan from "./Kenangan";
import Kalender from "./Kalender";
import Rangkuman from "./Rangkuman";
import Misi, { Quest } from "./Misi";

const gambar: Record<string, string[]> = {
  oyen: [coco, cocoMerem],
  katak: [kodok, kodokMerem],
};

type Tugas = { id: number; nama: string; selesai: number; dihapus: number; selesai_pada: number | null};
type Hewan = { id: string; kenyang: number; waktu: number; makan: number; nama: string | null };
type Stok = { id: string; dibeli: number; dipakai: number };

const MAKANAN = [
  { id: "susu", nama: "Susu", ikon: "🥛", harga: 5, kenyang: 10, untuk: "oyen" },
  { id: "ikan", nama: "Ikan", ikon: "🐟", harga: 10, kenyang: 20, untuk: "oyen" },
  { id: "ayam", nama: "Ayam", ikon: "🍗", harga: 20, kenyang: 45, untuk: "oyen" },
  { id: "lalat", nama: "Lalat", ikon: "🪰", harga: 5, kenyang: 10, untuk: "katak" },
  { id: "serangga", nama: "Jangkrik", ikon: "🦗", harga: 10, kenyang: 20, untuk: "katak" },
  { id: "cacing", nama: "Cacing", ikon: "🪱", harga: 20, kenyang: 45, untuk: "katak" },
];

const DEKOR = [
  { id: "pot", nama: "Pot Bunga", ikon: "🪴", harga: 30 },
  { id: "rumah", nama: "Rumah Kucing", ikon: "🏠", harga: 80 },
  { id: "teratai", nama: "Teratai", ikon: "🪷", harga: 40 },
  { id: "benang", nama: "Bola Benang", ikon: "🧶", harga: 25 },
  { id: "sakura", nama: "Sakura", ikon: "🌸", harga: 35 },
  { id: "kasur", nama: "Tempat Tidur", ikon: "🛏️", harga: 60 },
  { id: "boneka", nama: "Boneka", ikon: "🧸", harga: 45 },
  { id: "karpet", nama: "Karpet", ikon: "🟪", harga: 50 },
  { id: "tema-senja", nama: "Langit Senja", ikon: "🌇", harga: 100 },
  { id: "tema-permen", nama: "Langit Permen", ikon: "🍬", harga: 100 },
];

type Sesi = { id: number; waktu: number; koin: number };

type Jurnal = { tanggal: string; isi: string };
const hariIni = () => new Date().toLocaleDateString("sv-SE"); // contoh: 2026-12-27
const cantik = (t: string) =>
  new Date(t + "T00:00").toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

type Rutin = { id: number; nama: string; dihapus: number; hari: string };
const HARI = [["Sen", "1"], ["Sel", "2"], ["Rab", "3"], ["Kam", "4"], ["Jum", "5"], ["Sab", "6"], ["Min", "0"]];
type Centang = { rutin_id: number; tanggal: string };
type Pesan = { role: "user" | "assistant"; content: string };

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
      const [dekor, setDekor] = useState<{ id: string }[]>([]);
      const [disimpan, setDisimpan] = useState<{ id: string }[]>([]);
      const dipasang = (id: string) => dekor.some((x) => x.id === id) && !disimpan.some((x) => x.id === id);
      const [rutin, setRutin] = useState<Rutin[]>([]);
      const [centang, setCentang] = useState<Centang[]>([]);
      const [rutinBaru, setRutinBaru] = useState("");
      const [hariDipilih, setHariDipilih] = useState("1234560");
      const punya = (id: string) => dekor.some((x) => x.id === id);
      const belanjaDekor = DEKOR.filter((x) => punya(x.id)).reduce((total, x) => total + x.harga, 0);
      const [sesi, setSesi] = useState<Sesi[]>([]);
      const [jurnal, setJurnal] = useState<Jurnal[]>([]);
      const [tanggal, setTanggal] = useState(hariIni());
      const [target, setTarget] = useState<number | null>(null);
      const [menit, setMenit] = useState(25);
      const [detik, setDetik] = useState(0);
      const hadiah = Math.round((menit * 15) / 25);

      function sisa(id: string) {
        const s = stok.find((x) => x.id === id);
        return s ? s.dibeli - s.dipakai : 0;
      }

      const terpakai =
        hewan.reduce((total, h) => total + h.makan * 10, 0) +
        MAKANAN.reduce((total, m) => total + (stok.find((s) => s.id === m.id)?.dibeli ?? 0) * m.harga, 0);
      const [klaim, setKlaim] = useState<Klaim[]>([]);
      const [quest, setQuest] = useState<Quest[]>([]);
      const koin = tugas.filter((t) => t.selesai).length * 20 + sesi.reduce((total, s) => total + s.koin, 0) - terpakai - belanjaDekor + centang.length * 5 + klaim.reduce((n, k) => n + k.koin, 0) + quest.filter((q) => q.selesai).length * 15;

      async function muat(d: Database) {
        const data = await d.select<Tugas[]>("SELECT * FROM tugas");
        setTugas(data);

        setHewan(await d.select<Hewan[]>(
          "SELECT hewan.*, nama_hewan.nama FROM hewan LEFT JOIN nama_hewan ON hewan.id = nama_hewan.id ORDER BY hewan.id DESC"
        ));
        
        setStok(await d.select<Stok[]>("SELECT * FROM stok"));
        setSesi(await d.select<Sesi[]>("SELECT * FROM sesi"));
        
        setJurnal(await d.select<Jurnal[]>("SELECT * FROM jurnal ORDER BY tanggal DESC"));
        setDekor(await d.select<{ id: string }[]>("SELECT * FROM dekor"));

        setRutin(await d.select<Rutin[]>("SELECT * FROM rutin WHERE dihapus = 0"));
        setCentang(await d.select<Centang[]>("SELECT * FROM centang"));
        setKlaim(await d.select<Klaim[]>("SELECT * FROM klaim"));
        setDisimpan(await d.select<{ id: string }[]>("SELECT * FROM simpanan"));
        setQuest(await d.select<Quest[]>("SELECT * FROM quest"));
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

          await d.execute("CREATE TABLE IF NOT EXISTS sesi (id INTEGER PRIMARY KEY, waktu INTEGER)");

          await d.execute("ALTER TABLE sesi ADD COLUMN koin INTEGER DEFAULT 15").catch(() => {});

          await d.execute("CREATE TABLE IF NOT EXISTS jurnal (tanggal TEXT PRIMARY KEY, isi TEXT)");
          
          await d.execute("CREATE TABLE IF NOT EXISTS dekor (id TEXT PRIMARY KEY)");

          await d.execute("ALTER TABLE tugas ADD COLUMN selesai_pada INTEGER").catch(() => {});
          await d.execute("CREATE TABLE IF NOT EXISTS rutin (id INTEGER PRIMARY KEY, nama TEXT, dihapus INTEGER DEFAULT 0)");
          await d.execute("ALTER TABLE rutin ADD COLUMN hari TEXT DEFAULT '1234560'").catch(() => {});
          await d.execute("CREATE TABLE IF NOT EXISTS centang (rutin_id INTEGER, tanggal TEXT, PRIMARY KEY (rutin_id, tanggal))");
          await d.execute("CREATE TABLE IF NOT EXISTS klaim (kunci TEXT PRIMARY KEY, koin INTEGER)");
          await d.execute("CREATE TABLE IF NOT EXISTS catatan (id INTEGER PRIMARY KEY, jenis TEXT, isi TEXT)");
          await d.execute("CREATE TABLE IF NOT EXISTS simpanan (id TEXT PRIMARY KEY)");
          await d.execute("CREATE TABLE IF NOT EXISTS kenangan (id INTEGER PRIMARY KEY, tanggal TEXT, judul TEXT, cerita TEXT, kunci TEXT UNIQUE)");
          await d.execute("ALTER TABLE kenangan ADD COLUMN foto TEXT").catch(() => {});
          await d.execute("CREATE TABLE IF NOT EXISTS quest (id INTEGER PRIMARY KEY, tanggal TEXT, nama TEXT, selesai INTEGER)");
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

      async function kasihMakan(h: Hewan, m: (typeof MAKANAN)[number]) {
        const sekarang = hitungKenyang(h);
        if (!db || sisa(m.id) < 1 || sekarang >= 100) return;
        await db.execute("UPDATE hewan SET kenyang = $1, waktu = $2 WHERE id = $3", [
          Math.min(100, sekarang + m.kenyang), Date.now(), h.id,
        ]);
        await db.execute("UPDATE stok SET dipakai = dipakai + 1 WHERE id = $1", [m.id]);
        await muat(db);
        elus(h.id);
      }

      async function beliDekor(id: string, harga: number) {
        if (!db || koin < harga || punya(id)) return;
        await db.execute("INSERT OR IGNORE INTO dekor VALUES ($1)", [id]);
        await muat(db);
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
        await db.execute("UPDATE tugas SET selesai = 1, selesai_pada = $1 WHERE id = $2", [Date.now(), id]);
        await muat(db);
        rayakan();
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
      const [gerak, setGerak] = useState<Record<string, boolean>>({});
      const [mainan, setMainan] = useState<{ x: number; id: string } | null>(null);
      const sibuk = useRef(false);
      const [reaksi, setReaksi] = useState(false);
      const [bareng, setBareng] = useState(false);

      function rayakan() {
        setReaksi(true);
        setTimeout(() => setReaksi(false), 3000);
      }

      useEffect(() => {
        const t = setInterval(() => {
          const j = new Date().getHours();
          if (sibuk.current || j >= 22 || j < 5) return;
          sibuk.current = true;
          setPosisi({ oyen: 30, katak: 52 });
          setGerak({ oyen: true, katak: true });
          setBareng(true);
          setTimeout(() => setGerak({}), 2500);
          setTimeout(() => { setBareng(false); sibuk.current = false; }, 7000);
        }, 25000);
        return () => clearInterval(t);
      }, []);

      function ajakMain(e: React.MouseEvent<HTMLElement>) {
        const jamNow = new Date().getHours();
        if (sibuk.current || jamNow >= 22 || jamNow < 5) return;
        sibuk.current = true;

        const kotak = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - kotak.left) / kotak.width) * 100;
        const id = x < 50 ? "oyen" : "katak";
        const tujuan = id === "oyen" ? Math.min(38, Math.max(0, x - 11)) : Math.min(74, Math.max(45, x - 11));

        setMainan({ x, id });
        setPosisi((l) => ({ ...l, [id]: tujuan }));
        setGerak({ [id]: true });

        setTimeout(() => {
          setMainan(null);
          setGerak({});
          elus(id);
          sibuk.current = false;
        }, 2500);
      }

      useEffect(() => {
        const jalan = setInterval(() => {
          const j = new Date().getHours();
          if (j >= 22 || j < 5) return;
          if (sibuk.current) return;
          const c = Math.random() < 0.6;
          const k = Math.random() < 0.6;
          setGerak({ oyen: c, katak: k });
          setPosisi((l) => ({
            oyen: c ? Math.random() * 30 : l.oyen,
            katak: k ? 58 + Math.random() * 16 : l.katak,
          }));
          setTimeout(() => setGerak({}), 2500);
        }, 4000);
        return () => clearInterval(jalan);
      }, []);

      const [kini, setKini] = useState(new Date());

      useEffect(() => {
        const t = setInterval(() => setKini(new Date()), 1000);
        return () => clearInterval(t);
      }, []);

      const sekarangJam = kini.getHours();
      const malam = sekarangJam >= 18 || sekarangJam < 6;
      const jamTidur = sekarangJam >= 22 || sekarangJam < 5;

      function ngomong(h: Hewan) {
        const k = hitungKenyang(h);
        if (k < 30) return "Laper~ 🥺";
        if (k >= 80) return "Kenyang! 😋";
        return "Main yuk ✨";
      }

      useEffect(() => {
        if (!target || !db) return;
        const t = setInterval(async () => {
          const s = Math.max(0, Math.ceil((target - Date.now()) / 1000));
          setDetik(s);
          if (s === 0) {
            clearInterval(t);
            setTarget(null);
            await db.execute("INSERT INTO sesi (waktu, koin) VALUES ($1, $2)", [Date.now(), hadiah]);
            await muat(db);
          }
        }, 1000);
        return () => clearInterval(t);
      }, [target, db, hadiah]);

      const tampil = target ? detik : menit * 60;
      const jamTimer = `${String(Math.floor(tampil / 60)).padStart(2, "0")}:${String(tampil % 60).padStart(2, "0")}`;

      const isiHalaman = jurnal.find((j) => j.tanggal === tanggal)?.isi ?? "";
      const daftarTanggal = [...new Set([hariIni(), ...jurnal.map((j) => j.tanggal)])];

      async function tulis(isi: string) {
        if (!db) return;
        setJurnal((lama) => [{ tanggal, isi }, ...lama.filter((j) => j.tanggal !== tanggal)]);
        await db.execute("INSERT OR REPLACE INTO jurnal VALUES ($1, $2)", [tanggal, isi]);
      }

      const senin = new Date();
      senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7));

      const minggu = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((hari, i) => {
        const d = new Date(senin);
        d.setDate(d.getDate() + i);
        const samaHari = (w: number) => new Date(w).toDateString() === d.toDateString();
        return {
          hari,
          tugas: tugas.filter((t) => t.selesai_pada && samaHari(t.selesai_pada)).length,
          fokus: sesi.filter((s) => samaHari(s.waktu)).length,
        };
      });
      const tertinggi = Math.max(1, ...minggu.map((m) => m.tugas));

      const sudah = (id: number) => centang.some((c) => c.rutin_id === id && c.tanggal === hariIni());
      const rutinHariIni = rutin.filter((r) => r.hari.includes(String(new Date().getDay())));
      const beres = rutinHariIni.filter((r) => sudah(r.id)).length;

      function pilihHari(h: string) {
        setHariDipilih((lama) => (lama.includes(h) ? lama.replace(h, "") : lama + h));
      }

      async function ubahRutin(sql: string, data: unknown[]) {
        if (!db) return;
        await db.execute(sql, data);
        await muat(db);
      }

      function tambahRutin() {
        if (rutinBaru.trim() === "" || hariDipilih === "") return;
        ubahRutin("INSERT INTO rutin (nama, hari) VALUES ($1, $2)", [rutinBaru.trim(), hariDipilih]);
        setRutinBaru("");
      }
      const [teman, setTeman] = useState("oyen");
      const [obrolan, setObrolan] = useState<Record<string, Pesan[]>>({ oyen: [], katak: [] });
      const [pesan, setPesan] = useState("");
      const [mikir, setMikir] = useState(false);
      const namaTeman = hewan.find((h) => h.id === teman)?.nama ?? (teman === "oyen" ? "Coco" : "Piyung");

      async function kirim() {
        const id = teman;
        if (pesan.trim() === "" || mikir) return;
        const riwayat: Pesan[] = [...obrolan[id], { role: "user", content: pesan.trim() }];
        setObrolan((l) => ({ ...l, [id]: riwayat }));
        setPesan("");
        setMikir(true);

        const contoh: Pesan[] = id === "oyen"
          ? [
              { role: "user", content: "halo" },
              { role: "assistant", content: "Meong! Akhirnya datang juga. Mana ikanku? 🐟" },
              { role: "user", content: "aku capek" },
              { role: "assistant", content: "Sini rebahan sama aku, meong. Elus aku dulu biar capeknya ilang 😽" },
            ]
          : [
              { role: "user", content: "halo" },
              { role: "assistant", content: "Kwok! Halo, aku lagi santai di kolam. Kamu apa kabar? 🪷" },
              { role: "user", content: "aku capek" },
              { role: "assistant", content: "Kwok... istirahat dulu ya. Daun teratai aja nggak buru-buru 🍃" },
            ];
        const suara = id === "oyen" ? "meong" : "kwok";
        const hewanApa = id === "oyen" ? "kucing oren yang manja dan jahil" : "katak hijau yang kalem";
        let jawab = "";
        try {
          const res = await fetch("http://localhost:11434/api/chat", {
            method: "POST",
            body: JSON.stringify({
              model: "gemma3:4b",
              stream: false,
              messages: [
                { role: "system", content: `Ini permainan peran. Kamu adalah ${namaTeman}, seekor ${hewanApa}. Selalu jawab sebagai ${namaTeman}, pakai bahasa Indonesia santai, maksimal 2 kalimat, sesekali bilang "${suara}".` },
                ...contoh,
                ...riwayat.slice(-6),
              ],
            }),
          });
          if (!res.ok) throw new Error(String(res.status));
          jawab = (await res.json()).message.content;
        } catch (err) {
          console.error(err);
          jawab = "(Aku nggak bisa mikir... Ollama-nya udah nyala belum?)";
        }
        setObrolan((l) => ({ ...l, [id]: [...riwayat, { role: "assistant", content: jawab }] }));
        setMikir(false);
      }

      function hitungExp(h: Hewan) {
                return quest.filter((q) => q.selesai).length * 25 + h.makan * 20 + MAKANAN.filter((m) => m.untuk === h.id).reduce(
          (total, m) => total + (stok.find((s) => s.id === m.id)?.dipakai ?? 0) * m.kenyang, 0
        );
      }

      useEffect(() => {
        if (!db) return;
        const segarkan = () => muat(db);
        window.addEventListener("focus", segarkan);
        return () => window.removeEventListener("focus", segarkan);
      }, [db]);

      const [menuBuka, setMenuBuka] = useState(false);
      const diHP = /Android/i.test(navigator.userAgent);

  return (
    <main className="dashboard">
      <header className="topbar">
        <h1>Little World</h1>
        <span className="coin">🪙 {koin}</span>
      </header>

      {diHP && <button onClick={() => setMenuBuka(!menuBuka)}>{menuBuka ? "✕ Tutup" : "☰ Menu"}</button>}
      <nav className={diHP && !menuBuka ? "menu tutup-laci" : "menu"} onClick={() => setMenuBuka(false)}>
        <button className={halaman === "rumah" ? "aktif" : ""} onClick={() => setHalaman("rumah")}>🏡 Rumah</button>
        <button className={halaman === "catatan" ? "aktif" : ""} onClick={() => setHalaman("catatan")}>📒 Catatan</button>
        <button className={halaman === "toko" ? "aktif" : ""} onClick={() => setHalaman("toko")}>🛒 Toko</button>
        <button className={halaman === "fokus" ? "aktif" : ""} onClick={() => setHalaman("fokus")}>⏱️ Fokus</button>
        <button className={halaman === "jurnal" ? "aktif" : ""} onClick={() => setHalaman("jurnal")}>📔 Jurnal</button>
        <button className={halaman === "rekap" ? "aktif" : ""} onClick={() => setHalaman("rekap")}>📊 Rekap</button>
        {!diHP && <button className={halaman === "ngobrol" ? "aktif" : ""} onClick={() => setHalaman("ngobrol")}>💬 Ngobrol</button>}
        <button className={halaman === "ide" ? "aktif" : ""} onClick={() => setHalaman("ide")}>💡 Ide</button>
        <button className={halaman === "kenangan" ? "aktif" : ""} onClick={() => setHalaman("kenangan")}>📖 Kenangan</button>
        <button className={halaman === "kalender" ? "aktif" : ""} onClick={() => setHalaman("kalender")}>🗓️ Kalender</button>
      </nav>

      {halaman === "rumah" && (
        <>
          <Hadiah klaim={klaim} ambil={(kunci, n) => ubahRutin("INSERT OR IGNORE INTO klaim VALUES ($1, $2)", [kunci, n])} />
          <section onClick={ajakMain} className={`dunia ${malam ? "malam" : ""} ${DEKOR.filter((x) => x.id.startsWith("tema-") && dipasang(x.id)).map((x) => x.id).join(" ")}`}>
            <span className="jam">
              🕒 {kini.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
            </span>
            <span className="hiasan awan">{malam ? "🌙" : "☁️"}</span>
            <span className="hiasan pohon">🌳</span>
            <span className="hiasan bunga">🌷</span>
            <div className="kolam" />
            {klaim.some((k) => k.kunci === "badge-tugas50") && <span className="hiasan piala">🏆</span>}
            {mainan && (
              <span className="mainan" style={{ left: `${mainan.x}%` }}>
                {mainan.id === "oyen" ? "🧶" : "🪰"}
              </span>
            )}
            {DEKOR.filter((x) => dipasang(x.id)).map((x) => (
              <span key={x.id} className={`hiasan dekor-${x.id}`}>{x.ikon}</span>
            ))}

            {hewan.map((h) => {
              const tidur = jamTidur && disayang !== h.id;
              const aksi = tidur ? "tidur" : gerak[h.id] ? "jalan" : "diam";
              return (
                <div key={h.id} className={`warga w-${h.id} ${aksi}`} style={{ left: `${posisi[h.id]}%` }} onClick={(e) => { e.stopPropagation(); elus(h.id); }}>
                  <span className="balon">
                    {bareng ? (h.id === "oyen" ? "Main yuk! 🧶" : "Kwok, ayo! 💕") : tidur ? "Zzz 💤" : ngomong(h)}
                  </span>
                  {disayang === h.id && <span className="hati">❤️</span>}
                  <img className="pet" src={gambar[h.id][tidur || merem ? 1 : 0]} alt={h.id} />
                </div>
              );
            })}
          </section>

          {diHP && <Misi quest={quest} klaim={klaim} jalankan={ubahRutin} />}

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
                <StatusPet
                  kenyang={hitungKenyang(h)}
                  exp={hitungExp(h)}
                  rutinBeres={rutinHariIni.length > 0 && beres === rutinHariIni.length}
                />
                {MAKANAN.filter((m) => m.untuk === h.id && sisa(m.id) > 0).map((m) => (
                  <button key={m.id} onClick={() => kasihMakan(h, m)}>{m.ikon} {sisa(m.id)}</button>
                ))}
                {MAKANAN.every((m) => m.untuk !== h.id || sisa(m.id) < 1) && <p>Tas kosong, ke Toko dulu</p>}
              </div>
            ))}
          </section>

          <section className="card rutin">
            <h3>🌞 Hari ini ({beres}/{rutinHariIni.length})</h3>
            <progress value={beres} max={rutinHariIni.length || 1} />

            {rutinHariIni.map((r) => (
              <p key={r.id}>
                <input
                  type="checkbox"
                  checked={sudah(r.id)}
                  disabled={sudah(r.id)}
                  onChange={() => { ubahRutin("INSERT OR IGNORE INTO centang VALUES ($1, $2)", [r.id, hariIni()]); rayakan(); }}
                />
                <span>{r.nama}</span>
                <button onClick={() => ubahRutin("UPDATE rutin SET dihapus = 1 WHERE id = $1", [r.id])}>🗑️</button>
              </p>
            ))}

            <div className="pilih-hari">
              {HARI.map(([nama, h]) => (
                <button key={h} className={hariDipilih.includes(h) ? "aktif" : ""} onClick={() => pilihHari(h)}>
                  {nama}
                </button>
              ))}
            </div>

            <input
              value={rutinBaru}
              onChange={(e) => setRutinBaru(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && tambahRutin()}
              placeholder="Misal: minum air, baca 10 halaman"
            />
            <button onClick={tambahRutin}>Tambah</button>
          </section>

        </>
      )}

      {halaman === "toko" && (
        <>
          <h2>🍽️ Makanan</h2>
          <section className="rak">
            {MAKANAN.map((m) => (
              <div className="card" key={m.id}>
                <div className="ikon">{m.ikon}</div>
                <b>{m.nama}</b>
                <p>+{m.kenyang} · tas: {sisa(m.id)}</p>
                <button onClick={() => beli(m.id, m.harga)} disabled={koin < m.harga}>{m.harga} 🪙</button>
              </div>
            ))}
          </section>

          <h2>🎀 Dekorasi</h2>
          <section className="rak">
            {DEKOR.map((x) => (
              <div className="card" key={x.id}>
                <div className="ikon">{x.ikon}</div>
                <p><b>{x.nama}</b></p>
                {punya(x.id) ? (
                  <button onClick={() => ubahRutin(
                    dipasang(x.id) ? "INSERT INTO simpanan VALUES ($1)" : "DELETE FROM simpanan WHERE id = $1", [x.id]
                  )}>
                    {dipasang(x.id) ? "Simpan 📦" : "Pasang ✨"}
                  </button>
                ) : (
                  <button onClick={() => beliDekor(x.id, x.harga)} disabled={koin < x.harga}>{x.harga} 🪙</button>
                )}
              </div>
            ))}
          </section>
        </>
      )}

      {halaman === "fokus" && (
        <section className="card fokus">
          <div>
            <img className="pet" src={coco} alt="Coco" />
            <img className="pet" src={kodok} alt="Piyung" />
          </div>
          <h1 className="angka">{jamTimer}</h1>
          <p>{target ? "Kami temenin, semangat! 📚" : `Hadiah: ${hadiah} 🪙`}</p>
          {target ? (
            <button onClick={() => setTarget(null)}>Batal</button>
          ) : (
            <>
              <input
                type="number"
                min={1}
                max={180}
                value={menit}
                onChange={(e) => setMenit(Math.min(180, Number(e.target.value)))}
              />
              {" menit "}
              <button
                disabled={menit < 1}
                onClick={() => { setDetik(menit * 60); setTarget(Date.now() + menit * 60000); }}
              >
                Mulai
              </button>
            </>
          )}
        </section>
      )}

      {halaman === "jurnal" && (
        <section className="card jurnal">
          <h2>Dear diary... 🌷</h2>
          <select value={tanggal} onChange={(e) => setTanggal(e.target.value)}>
            {daftarTanggal.map((t) => (
              <option key={t} value={t}>{cantik(t)}{t === hariIni() ? " (hari ini)" : ""}</option>
            ))}
          </select>
          <p className="tanggal">{cantik(tanggal)}</p>
          <textarea
            value={isiHalaman}
            onChange={(e) => tulis(e.target.value)}
            placeholder="Hari ini gimana?"
          />
        </section>
      )}

      {halaman === "rekap" && (
        <section className="card">
          <h2>Minggu ini</h2>
          <p>✅ {minggu.reduce((n, m) => n + m.tugas, 0)} tugas · ⏱️ {minggu.reduce((n, m) => n + m.fokus, 0)} sesi fokus</p>
          <div className="grafik">
            {minggu.map((m) => (
              <div className="kolom" key={m.hari}>
                <span>{m.tugas}</span>
                <div className="batang" style={{ height: `${(m.tugas / tertinggi) * 150}px` }} />
                <b>{m.hari}</b>
              </div>
            ))}
          </div>
        </section>
      )}

      {halaman === "ngobrol" && (
        <section className="card ngobrol">
          <div className="menu">
            <button className={teman === "oyen" ? "aktif" : ""} onClick={() => setTeman("oyen")}>🐈 Coco</button>
            <button className={teman === "katak" ? "aktif" : ""} onClick={() => setTeman("katak")}>🐸 Piyung</button>
          </div>

          <div className="isi-chat">
            {obrolan[teman].map((p, i) => (
              <p key={i} className={p.role}>{p.content}</p>
            ))}
            {mikir && <p className="assistant">...</p>}
          </div>

          <input
            value={pesan}
            onChange={(e) => setPesan(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && kirim()}
            placeholder={`Ngomong sama ${namaTeman}...`}
          />
          <button onClick={kirim} disabled={mikir}>Kirim</button>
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
      {halaman === "rekap" && db && <Backup db={db} />}
      {halaman === "rekap" && (
        <Riwayat
          sesi={sesi}
          tugas={tugas}
          jurnal={jurnal}
          bukaJurnal={(t) => { setTanggal(t); setHalaman("jurnal"); }}
        />
      )}
      {halaman === "ide" && db && <Ide db={db} />}

      {reaksi && (
        <div className="pesta">
          <img src={coco} alt="Coco" />
          <b>Yeay, kamu hebat! 🎉</b>
          <img src={kodok} alt="Piyung" />
        </div>
      )}

      {halaman === "rekap" && (
        <Achievement
          tugas={tugas.filter((t) => t.selesai).length}
          menit={Math.round((sesi.reduce((n, s) => n + s.koin, 0) * 25) / 15)}
          jurnal={jurnal.filter((j) => j.isi.trim() !== "").length}
          rutin={centang.length}
          klaim={klaim}
          ambil={(kunci, n) => ubahRutin("INSERT OR IGNORE INTO klaim VALUES ($1, $2)", [kunci, n])}
        />
      )}

      {halaman === "kenangan" && db && <AlbumKenangan db={db} klaim={klaim} />}
      {halaman === "kalender" && <Kalender tugas={tugas} sesi={sesi} jurnal={jurnal} rutin={rutin} centang={centang} />}
      {halaman === "rekap" && !diHP && (() => {
        const awal = new Date();
        awal.setHours(0, 0, 0, 0);
        awal.setDate(awal.getDate() - 6);
        const baru = (w: number) => w >= awal.getTime();
        return (
          <Rangkuman
            tugas={tugas.filter((t) => t.selesai_pada && baru(t.selesai_pada)).length}
            fokus={sesi.filter((s) => baru(s.waktu)).length}
            rutin={centang.filter((c) => c.tanggal >= awal.toLocaleDateString("sv-SE")).length}
            jurnal={jurnal}
          />
        );
      })()}
    </main>
  );
}

export default App;