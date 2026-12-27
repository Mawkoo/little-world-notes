import { useState } from "react";

const MODEL = "gemma3:4b"; // samain dengan model di chat

type Props = {
  tugas: number; fokus: number; rutin: number;
  jurnal: { tanggal: string; isi: string }[];
};

export default function Rangkuman({ tugas, fokus, rutin, jurnal }: Props) {
  const [izin, setIzin] = useState<string[]>([]);
  const [hasil, setHasil] = useState("");
  const [mikir, setMikir] = useState(false);

  const batas = new Date();
  batas.setDate(batas.getDate() - 6);
  const seminggu = jurnal.filter((j) => j.tanggal >= batas.toLocaleDateString("sv-SE") && j.isi.trim());

  async function buat() {
    setMikir(true);
    const dipilih = seminggu.filter((j) => izin.includes(j.tanggal))
      .map((j) => `${j.tanggal}: ${j.isi.slice(0, 500)}`).join("\n");
    try {
      const res = await fetch("http://localhost:11434/api/chat", {
        method: "POST",
        body: JSON.stringify({
          model: MODEL,
          stream: false,
          messages: [
            { role: "system", content: "Kamu teman yang hangat. Rangkum minggu pengguna dalam bahasa Indonesia santai, maksimal 5 kalimat. Pakai hanya data yang diberikan, jangan mengarang. Akhiri dengan satu saran kecil yang lembut." },
            { role: "user", content: `7 hari terakhir: ${tugas} tugas selesai, ${fokus} sesi fokus, ${rutin} rutinitas dicentang.\nJurnal:\n${dipilih || "(tidak dibagikan)"}` },
          ],
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setHasil((await res.json()).message.content);
    } catch (e) {
      console.error(e);
      setHasil("Belum bisa bikin rangkuman. Cek Ollama udah nyala belum.");
    }
    setMikir(false);
  }

  return (
    <section className="card daftar">
      <h3>💌 Surat mingguan</h3>
      {seminggu.length > 0 && <p>Jurnal yang boleh dibaca:</p>}
      {seminggu.map((j) => (
        <p key={j.tanggal}>
          <label>
            <input type="checkbox" checked={izin.includes(j.tanggal)}
              onChange={(e) => setIzin(e.target.checked ? [...izin, j.tanggal] : izin.filter((t) => t !== j.tanggal))} />
            {" "}{j.tanggal}
          </label>
        </p>
      ))}
      <button onClick={buat} disabled={mikir}>{mikir ? "Lagi nulis..." : "Buat rangkuman ✨"}</button>
      {hasil && <p>{hasil}</p>}
    </section>
  );
}