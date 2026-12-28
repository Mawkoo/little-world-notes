import Database from "@tauri-apps/plugin-sql";
import { ask, message, open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";

const TABEL = ["tugas", "hewan", "nama_hewan", "stok", "sesi", "jurnal", "dekor", "rutin", "centang", "klaim", "catatan", "simpanan", "quest"];
const FILTER = [{ name: "Backup", extensions: ["json"] }];

export default function Backup({ db }: { db: Database }) {
  async function simpan() {
    const path = await save({ defaultPath: "littleworld-backup.json", filters: FILTER });
    if (!path) return;
    const data: Record<string, unknown[]> = {};
    for (const t of TABEL) data[t] = await db.select<unknown[]>(`SELECT * FROM ${t}`);
    await writeTextFile(path, JSON.stringify(data));
    await message("Backup tersimpan 🎀");
  }

  async function pulihkan() {
    const path = await open({ filters: FILTER });
    if (!path) return;
    const data = JSON.parse(await readTextFile(path));
    if (!Array.isArray(data.tugas)) return message("Ini bukan file backup Little World.");
    if (!(await ask("Data sekarang akan diganti isi backup. Lanjut?"))) return;

    for (const t of TABEL) {
      await db.execute(`DELETE FROM ${t}`);
      for (const baris of data[t] ?? []) {
        const kolom = Object.keys(baris);
        const tanda = kolom.map((_, i) => `$${i + 1}`).join(", ");
        await db.execute(`INSERT INTO ${t} (${kolom.join(", ")}) VALUES (${tanda})`, Object.values(baris));
      }
    }
    window.location.reload();
  }

  return (
    <section className="card">
      <h3>💾 Cadangan</h3>
      <button onClick={simpan}>Backup</button>
      <button onClick={pulihkan}>Restore</button>
    </section>
  );
}