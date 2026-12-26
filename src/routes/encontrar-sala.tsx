import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Shell } from "@/components/Shell";

export const Route = createFileRoute("/encontrar-sala")({
  head: () => ({
    meta: [
      { title: "Encontrar sala — Não te Irrites" },
      { name: "description", content: "Vê as salas disponíveis e entra como jogador ou espectador." },
      { property: "og:title", content: "Encontrar sala — Não te Irrites" },
      {
        property: "og:description",
        content: "Vê as salas disponíveis e entra como jogador ou espectador.",
      },
    ],
  }),
  component: EncontrarSala,
});

const salas = [
  { nome: "Sala do Dário", jogadores: 2 },
  { nome: "Sala do João", jogadores: 4 },
  { nome: "Sala do Carlos", jogadores: 1 },
];

function EncontrarSala() {
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const navigate = useNavigate();

  return (
    <Shell title="Encontrar sala" subtitle="Salas por perto (demonstração)" back="/jogar">
      <ul className="flex flex-col gap-3">
        {salas.map((s) => {
          const cheia = s.jogadores >= 4;
          return (
            <li key={s.nome} className="surface flex items-center gap-3 p-4">
              <span className="text-2xl">🎮</span>
              <div className="min-w-0">
                <p className="truncate font-bold">{s.nome}</p>
                <p className="text-sm text-muted-foreground">{s.jogadores}/4 jogadores</p>
              </div>
              <button
                onClick={() => setEscolhida(s.nome)}
                className={`btn-pop ml-auto px-5 py-3 font-bold ${
                  cheia ? "btn-ghost" : "btn-primary"
                }`}
              >
                {cheia ? "VER" : "ENTRAR"}
              </button>
            </li>
          );
        })}
      </ul>

      {escolhida && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 px-4 pb-6"
          onClick={() => setEscolhida(null)}
        >
          <div
            className="surface w-full max-w-md p-5 screen-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold">Como desejas entrar?</h2>
            <p className="mb-4 text-sm text-muted-foreground">{escolhida}</p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => navigate({ to: "/sala-espera", search: { papel: "jogador" } })}
                className="btn-pop btn-primary px-5 py-4 text-lg font-bold"
              >
                🎮 Entrar como Jogador
              </button>
              <button
                onClick={() => navigate({ to: "/sala-espera", search: { papel: "espectador" } })}
                className="btn-pop btn-accent px-5 py-4 text-lg font-bold"
              >
                👀 Entrar como Espectador
              </button>
              <button
                onClick={() => setEscolhida(null)}
                className="btn-pop btn-ghost px-5 py-3 font-bold"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
