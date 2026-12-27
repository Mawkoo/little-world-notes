type Props = { kenyang: number; exp: number; rutinBeres: boolean };

export default function StatusPet({ kenyang, exp, rutinBeres }: Props) {
  const level = Math.floor(exp / 100) + 1;

  let mood = "🙂 Santai";
  if (kenyang < 30) mood = "😿 Lemes";
  else if (kenyang >= 70 && rutinBeres) mood = "🥰 Bahagia banget";
  else if (kenyang >= 70) mood = "😊 Senang";

  return (
    <div>
      <p>{mood}</p>
      <b>Level {level}</b>
      <br />
      <progress value={exp % 100} max={100} />
      <p>{exp % 100}/100 EXP</p>
    </div>
  );
}