export type Klaim = { kunci: string; koin: number };

const EVENTS = [
  { teks: "Coco nemu koin di bawah pot 🐈", koin: 5 },
  { teks: "Piyung nemu batu berkilau di kolam 🐸", koin: 3 },
  { teks: "Ada kupu-kupu mampir bawa hadiah 🦋", koin: 4 },
];
// diundi sekali tiap app dibuka
const acak = Math.random() < 0.5 ? EVENTS[Math.floor(Math.random() * EVENTS.length)] : null;

type Props = { klaim: Klaim[]; ambil: (kunci: string, koin: number) => void };

export default function Hadiah({ klaim, ambil }: Props) {
  const hari = new Date().toLocaleDateString("sv-SE");
  const harian = "harian-" + hari;
  const kejadian = "acak-" + hari;
  const belum = (k: string) => !klaim.some((x) => x.kunci === k);

  return (
    <div className="menu">
      {belum(harian) && <button onClick={() => ambil(harian, 10)}>🎁 Hadiah harian (+10)</button>}
      {acak && belum(kejadian) && (
        <button onClick={() => ambil(kejadian, acak.koin)}>{acak.teks} (+{acak.koin})</button>
      )}
    </div>
  );
}