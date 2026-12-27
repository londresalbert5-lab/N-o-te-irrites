import { useState, useEffect } from "react";

export const DURACAO_DADO = 800;

/** Posição das pintas numa grelha 3x3. */
const PINTAS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** Onde fica cada face no cubo e que rotação a traz para a frente. */
const FACES = [
  { v: 1, posicao: "", x: 0, y: 0 },
  { v: 2, posicao: "rotateY(90deg)", x: 0, y: -90 },
  { v: 3, posicao: "rotateX(90deg)", x: -90, y: 0 },
  { v: 4, posicao: "rotateX(-90deg)", x: 90, y: 0 },
  { v: 5, posicao: "rotateY(-90deg)", x: 0, y: 90 },
  { v: 6, posicao: "rotateY(180deg)", x: 0, y: 180 },
];

export function Dado({
  valor,
  lancamento,
  disabled,
  onClick,
}: {
  valor: number;
  /** Conta os lançamentos: cada um faz o cubo dar voltas completas. */
  lancamento: number;
  disabled: boolean;
  onClick: () => void;
}) {
  const [saltar, setSaltar] = useState(false);
  useEffect(() => {
    if (!lancamento) return;
    setSaltar(true);
    const t = setTimeout(() => setSaltar(false), DURACAO_DADO);
    return () => clearTimeout(t);
  }, [lancamento]);
  const face = FACES[valor - 1]!;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={`Lançar dado. Último valor: ${valor}`}
      className="flex h-16 w-16 shrink-0 items-center justify-center"
      style={{ perspective: "300px" }}
    >
      <span className={`block h-12 w-12 [transform-style:preserve-3d] ${saltar ? "dado-salto" : ""}`}>
        <span
          className="block h-12 w-12 [transform-style:preserve-3d]"
          style={{ transform: "rotateX(-18deg) rotateY(-20deg)" }}
        >
          <span
            className="relative block h-12 w-12 [transform-style:preserve-3d]"
            style={{
              transform: `rotateX(${face.x + lancamento * 720}deg) rotateY(${face.y + lancamento * 360}deg)`,
              transition: `transform ${DURACAO_DADO}ms cubic-bezier(0.2, 0.8, 0.3, 1)`,
            }}
          >
            {FACES.map((f) => (
              <span
                key={f.v}
                className="absolute inset-0 grid grid-cols-3 grid-rows-3 rounded-lg border border-black/15 bg-white p-1.5 shadow-[inset_0_0_8px_rgba(0,0,0,0.25)]"
                style={{ transform: `${f.posicao} translateZ(1.5rem)` }}
              >
                {Array.from({ length: 9 }).map((_, i) => (
                  <span
                    key={i}
                    className={`m-auto h-2 w-2 rounded-full ${PINTAS[f.v]!.includes(i) ? "bg-slate-900" : ""}`}
                  />
                ))}
              </span>
            ))}
          </span>
        </span>
      </span>
    </button>
  );
}
