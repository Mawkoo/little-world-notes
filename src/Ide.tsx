import { useEffect, useState } from "react";
import Database from "@tauri-apps/plugin-sql";

type Item = { id: number; jenis: string; isi: string };

export default function Ide({ db }: { db: Database }) {
  const [items, setItems] = useState<Item[]>([]);
  const [teks, setTeks] = useState("");
  const [jenis, setJenis] = useState("ide");

  async function muat() {
    setItems(await db.select<Item[]>("SELECT * FROM catatan ORDER BY id DESC"));
  }

  useEffect(() => { muat(); }, []);

  async function tambah() {
    if (teks.trim() === "") return;
    await db.execute("INSERT INTO catatan (jenis, isi) VALUES ($1, $2)", [jenis, teks.trim()]);
    setTeks("");
    await muat();
  }

  async function hapus(id: number) {
    await db.execute("DELETE FROM catatan WHERE id = $1", [id]);
    await muat();
  }

  return (
    <section className="card daftar">
      <div className="menu">
        <button className={jenis === "ide" ? "aktif" : ""} onClick={() => setJenis("ide")}>💡 Ide</button>
        <button className={jenis === "wishlist" ? "aktif" : ""} onClick={() => setJenis("wishlist")}>🌠 Wishlist</button>
      </div>

      <input
        value={teks}
        onChange={(e) => setTeks(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && tambah()}
        placeholder={jenis === "ide" ? "Lagi kepikiran apa?" : "Pengen beli apa?"}
      />

      {items.filter((i) => i.jenis === jenis).map((i) => (
        <p key={i.id}>
          {i.isi} <button onClick={() => hapus(i.id)}>🗑️</button>
        </p>
      ))}
    </section>
  );
}