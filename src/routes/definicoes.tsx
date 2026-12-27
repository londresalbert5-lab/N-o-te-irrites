import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Shell } from "@/components/Shell";
import {
  guardarFotoPerfil,
  guardarPreferencias,
  lerFotoPerfil,
  lerPreferencias,
  removerFotoPerfil,
  type Formato,
  type Preferencias,
} from "@/lib/perfil";
import { useSessao } from "@/lib/sessao";

export const Route = createFileRoute("/definicoes")({
  head: () => ({
    meta: [
      { title: "Definições — Não te Irrites" },
      { name: "description", content: "Dá nomes às tuas 4 peças e escolhe o formato do tabuleiro." },
      { property: "og:title", content: "Definições — Não te Irrites" },
      {
        property: "og:description",
        content: "Dá nomes às tuas 4 peças e escolhe o formato do tabuleiro.",
      },
    ],
  }),
  component: Definicoes,
});

const formatos: { id: Formato; nome: string; emoji: string }[] = [
  { id: "classico", nome: "Clássico", emoji: "🎯" },
  { id: "circular", nome: "Circular", emoji: "🌀" },
  { id: "moderno", nome: "Moderno", emoji: "✨" },
  { id: "compacto", nome: "Compacto", emoji: "📐" },
];

const cores = ["bg-p1", "bg-p2", "bg-p3", "bg-p4"];

function Definicoes() {
  const [prefs, setPrefs] = useState<Preferencias | null>(null);
  const partida = useSessao().sala.partida;
  const pecas = prefs?.pecas ?? [];
  const formato = prefs?.formato;
  /** Cada alteração fica logo guardada. */
  const mudar = (m: Partial<Preferencias>) => {
    const novas = { ...lerPreferencias(), ...m };
    guardarPreferencias(novas);
    setPrefs(novas);
  };
  const [foto, setFoto] = useState<string | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const inputFoto = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFoto(lerFotoPerfil());
    setPrefs(lerPreferencias());
  }, []);

  const escolherFicheiro = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setPrevia(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(f);
  };

  const confirmar = () => {
    if (!previa) return;
    guardarFotoPerfil(previa);
    setFoto(previa);
    setPrevia(null);
  };

  return (
    <Shell title="Definições" subtitle="Personaliza o teu jogo" back={partida ? "/tabuleiro" : "/"}>
      <section className="surface mb-5 p-4">
        <h2 className="mb-3 text-lg font-bold">Foto do perfil</h2>
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-secondary ring-2 ring-border">
            {previa || foto ? (
              <img
                src={(previa ?? foto)!}
                alt="Pré-visualização da foto de perfil"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-3xl">🧑🏽</span>
            )}
          </div>
          <div className="flex flex-1 flex-col gap-2">
            <input
              ref={inputFoto}
              type="file"
              accept="image/*"
              onChange={escolherFicheiro}
              className="hidden"
            />
            <button
              onClick={() => inputFoto.current?.click()}
              className="btn-pop btn-ghost px-4 py-3 text-sm font-bold"
            >
              🖼️ Escolher da galeria
            </button>
            {previa && (
              <div className="flex gap-2">
                <button
                  onClick={confirmar}
                  className="btn-pop btn-primary flex-1 px-3 py-2 text-sm font-bold"
                >
                  ✓ Confirmar
                </button>
                <button
                  onClick={() => setPrevia(null)}
                  className="btn-pop btn-ghost px-3 py-2 text-sm font-bold"
                >
                  ✕
                </button>
              </div>
            )}
            {!previa && foto && (
              <button
                onClick={() => {
                  removerFotoPerfil();
                  setFoto(null);
                }}
                className="btn-pop btn-ghost px-4 py-2 text-xs font-bold text-destructive"
              >
                Remover foto
              </button>
            )}
          </div>
        </div>
        {previa && (
          <p className="mt-3 text-xs text-muted-foreground">
            Pré-visualização — confirma para guardar como a tua foto de perfil.
          </p>
        )}
      </section>

      <section className="surface mb-5 p-4">
        <h2 className="text-lg font-bold">Minhas 4 peças</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Os nomes aparecem nas tuas peças. Numa sala, contam os que tinhas ao entrar.
        </p>
        <div className="flex flex-col gap-3">
          {pecas.map((p, i) => (
            <label key={i} className="flex items-center gap-3">
              <span className={`h-9 w-9 shrink-0 rounded-full ${cores[i]}`} />
              <input
                value={p}
                maxLength={14}
                aria-label={`Peça ${i + 1}`}
                onChange={(e) =>
                  mudar({ pecas: pecas.map((v, k) => (k === i ? e.target.value : v)) })
                }
                className="w-full rounded-2xl border border-input bg-secondary px-4 py-3 font-semibold outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
          ))}
        </div>
      </section>

      <section className="surface p-4">
        <h2 className="mb-3 text-lg font-bold">Formato do tabuleiro</h2>
        <div className="grid grid-cols-2 gap-3">
          {formatos.map((f) => (
            <button
              key={f.id}
              onClick={() => mudar({ formato: f.id })}
              className={`btn-pop flex flex-col items-center gap-1 px-3 py-5 font-bold ${
                formato === f.id ? "btn-primary" : "btn-ghost"
              }`}
            >
              <span className="text-2xl">{f.emoji}</span>
              {f.nome}
            </button>
          ))}
        </div>
      </section>
    </Shell>
  );
}
