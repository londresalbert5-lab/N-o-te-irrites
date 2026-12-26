import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";

export const Route = createFileRoute("/sala-espera")({
  head: () => ({
    meta: [
      { title: "Sala de espera — Não te Irrites" },
      { name: "description", content: "Jogadores e espectadores prontos antes da partida começar." },
      { property: "og:title", content: "Sala de espera — Não te Irrites" },
      {
        property: "og:description",
        content: "Jogadores e espectadores prontos antes da partida começar.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { papel?: "jogador" | "espectador" } => {
    const papel = search["papel"];
    return papel === "jogador" || papel === "espectador" ? { papel } : {};
  },
  component: SalaEspera,
});

type Pessoa = {
  nome: string;
  papel: "jogador" | "espectador";
  pronto: boolean;
  cor: string;
  eu?: boolean;
  anfitriao?: boolean;
};

const ANFITRIAO = "Inácio";

const base: Pessoa[] = [
  { nome: ANFITRIAO, papel: "jogador", pronto: false, cor: "bg-p1", anfitriao: true },
  { nome: "Dário", papel: "jogador", pronto: true, cor: "bg-p2" },
  { nome: "Joana", papel: "jogador", pronto: false, cor: "bg-p3" },
  { nome: "Carlos", papel: "espectador", pronto: false, cor: "bg-p4" },
  { nome: "Tita", papel: "espectador", pronto: false, cor: "bg-p2" },
];

function pessoasIniciais(papel?: "jogador" | "espectador"): Pessoa[] {
  // Quem cria a sala é o anfitrião; quem entra depois recebe o papel escolhido.
  if (!papel) {
    return base.map((p) => (p.anfitriao ? { ...p, eu: true } : p));
  }
  return [
    ...base,
    { nome: "Você", papel, pronto: false, cor: "bg-p3", eu: true },
  ];
}

const temas = [
  { id: "futebol", nome: "Futebol", emoji: "⚽" },
  { id: "bairro", nome: "Bairro", emoji: "🏘️" },
  { id: "musica", nome: "Música", emoji: "🎵" },
  { id: "classico", nome: "Clássico", emoji: "🎯" },
];

function SalaEspera() {
  const navigate = useNavigate();
  const { papel } = Route.useSearch();
  const [pessoas, setPessoas] = useState(() => pessoasIniciais(papel));
  const [tema, setTema] = useState("futebol");
  const [aviso, setAviso] = useState<string | null>(null);
  const [contagem, setContagem] = useState<number | null>(null);
  // Silenciamento LOCAL do áudio de cada participante (só para quem acionou).
  const [silenciados, setSilenciados] = useState<Record<string, boolean>>({});

  const alternarSilencio = (nome: string) =>
    setSilenciados((s) => ({ ...s, [nome]: !s[nome] }));

  const BotaoSilenciar = ({ nome }: { nome: string }) => (
    <button
      onClick={() => alternarSilencio(nome)}
      aria-pressed={!!silenciados[nome]}
      aria-label={`${silenciados[nome] ? "Reativar" : "Silenciar"} áudio de ${nome}`}
      title={silenciados[nome] ? "Reativar áudio (só para ti)" : "Silenciar áudio (só para ti)"}
      className={`btn-pop h-8 w-8 text-sm ${silenciados[nome] ? "text-destructive" : "btn-ghost"}`}
    >
      {silenciados[nome] ? "🔇" : "🔊"}
    </button>
  );

  const nomeSala = `Sala do ${ANFITRIAO}`;
  const jogadores = pessoas.filter((p) => p.papel === "jogador");
  const espectadores = pessoas.filter((p) => p.papel === "espectador");
  const eu = pessoas.find((p) => p.eu);
  const souAnfitriao = !!eu?.anfitriao;
  const todosProntos = jogadores.length > 0 && jogadores.every((j) => j.pronto);

  useEffect(() => {
    if (!todosProntos) {
      setContagem(null);
      return;
    }
    setContagem(3);
  }, [todosProntos]);

  useEffect(() => {
    if (contagem === null) return;
    if (contagem === 0) {
      navigate({ to: "/tabuleiro" });
      return;
    }
    const t = setTimeout(() => setContagem((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(t);
  }, [contagem, navigate]);

  const alternarEu = () => {
    // Só jogadores podem marcar "Pronto"; espectadores não têm essa permissão.
    if (eu?.papel !== "jogador") return;
    setPessoas((ps) => ps.map((p) => (p.eu ? { ...p, pronto: !p.pronto } : p)));
  };

  const remover = (nome: string) => {
    if (!souAnfitriao) return;
    if (nome === ANFITRIAO) return;
    setPessoas((ps) => ps.filter((p) => p.nome !== nome));
    setAviso(`${nome} foi removido da sala.`);
    setTimeout(() => setAviso(null), 1800);
  };

  const trocarPapel = (nome: string) => {
    if (!souAnfitriao) return;
    if (nome === ANFITRIAO) return;
    setPessoas((ps) =>
      ps.map((p) =>
        p.nome === nome
          ? {
              ...p,
              papel: p.papel === "jogador" ? "espectador" : "jogador",
              pronto: false,
            }
          : p,
      ),
    );
  };

  const cutucar = (nome: string) => {
    setAviso(`📳 Enviaste uma vibração a ${nome}!`);
    setTimeout(() => setAviso(null), 1800);
  };

  return (
    <Shell title="Sala de espera" subtitle={`${nomeSala} 👑`} back="/jogar">
      <section className="surface mb-4 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Jogadores</h2>
          <span className="text-sm text-muted-foreground">{jogadores.length}/4</span>
        </div>
        <ul className="flex flex-col gap-2">
          {jogadores.map((j) => (
            <li key={j.nome} className="rounded-2xl bg-secondary px-3 py-3">
              <div className="flex items-center gap-3">
                <span className={`h-9 w-9 shrink-0 rounded-full ${j.cor}`} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {j.nome} {j.eu && <span className="text-xs text-muted-foreground">(tu)</span>}
                    {j.anfitriao && <span className="ml-1 text-xs">👑</span>}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {!j.eu && <BotaoSilenciar nome={j.nome} />}
                  {j.pronto ? (
                    <span className="rounded-full bg-success/20 px-3 py-1 text-xs font-bold text-success">
                      PRONTO ✓
                    </span>
                  ) : (
                    <>
                      <span className="rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                        AGUARDANDO
                      </span>
                      <button
                        aria-label={`Vibrar ${j.nome}`}
                        onClick={() => cutucar(j.nome)}
                        className="btn-pop btn-ghost h-8 w-8 text-sm"
                      >
                        📳
                      </button>
                    </>
                  )}
                </div>
              </div>
              {souAnfitriao && !j.anfitriao && (
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => trocarPapel(j.nome)}
                    className="btn-pop btn-ghost px-3 py-2 text-xs font-bold"
                  >
                    👀 Tornar espectador
                  </button>
                  <button
                    onClick={() => remover(j.nome)}
                    className="btn-pop btn-ghost px-3 py-2 text-xs font-bold text-destructive"
                  >
                    ✕ Remover
                  </button>
                </div>
              )}
            </li>
          ))}
          {Array.from({ length: Math.max(0, 4 - jogadores.length) }).map((_, i) => (
            <li
              key={i}
              className="rounded-2xl border border-dashed border-border px-3 py-3 text-sm text-muted-foreground"
            >
              À espera de jogador…
            </li>
          ))}
        </ul>
      </section>

      <section className="surface mb-4 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Espectadores</h2>
          <span className="text-sm text-muted-foreground">{espectadores.length}/4</span>
        </div>
        <ul className="flex flex-col gap-2">
          {espectadores.map((e) => (
            <li key={e.nome} className="rounded-2xl bg-secondary px-3 py-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold">👀 {e.nome}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  A assistir
                  {!e.eu && <BotaoSilenciar nome={e.nome} />}
                </span>
              </div>
              {souAnfitriao && (
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => trocarPapel(e.nome)}
                    disabled={jogadores.length >= 4}
                    className="btn-pop btn-ghost px-3 py-2 text-xs font-bold disabled:opacity-40"
                  >
                    🎮 Tornar jogador
                  </button>
                  <button
                    onClick={() => remover(e.nome)}
                    className="btn-pop btn-ghost px-3 py-2 text-xs font-bold text-destructive"
                  >
                    ✕ Remover
                  </button>
                </div>
              )}
            </li>
          ))}
          {espectadores.length === 0 && (
            <li className="rounded-2xl border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
              Sem espectadores
            </li>
          )}
        </ul>
      </section>

      {souAnfitriao && (
        <section className="surface mb-5 p-4">
          <h2 className="mb-3 text-lg font-bold">Tema da partida</h2>
          <div className="grid grid-cols-2 gap-3">
            {temas.map((t) => (
              <button
                key={t.id}
                onClick={() => { if (souAnfitriao) setTema(t.id); }}
                className={`btn-pop flex flex-col items-center gap-1 px-3 py-4 font-bold ${
                  tema === t.id ? "btn-primary" : "btn-ghost"
                }`}
              >
                <span className="text-2xl">{t.emoji}</span>
                {t.nome}
              </button>
            ))}
          </div>
        </section>
      )}

      {aviso && (
        <p className="mb-3 rounded-2xl bg-accent/20 px-4 py-3 text-center text-sm font-semibold screen-in">
          {aviso}
        </p>
      )}

      {contagem !== null && (
        <p className="mb-3 rounded-2xl bg-primary/20 px-4 py-4 text-center text-lg font-bold screen-in">
          Todos prontos! A começar em {contagem}…
        </p>
      )}

      {/* Apenas jogadores têm o botão "Pronto"; espectadores nunca o veem nem usam. */}
      {eu?.papel === "jogador" && (
        <button
          onClick={alternarEu}
          className={`btn-pop px-6 py-5 text-xl font-bold ${eu?.pronto ? "btn-ghost" : "btn-primary"}`}
        >
          {eu?.pronto ? "PRONTO ✓" : "PRONTO"}
        </button>
      )}
    </Shell>
  );
}
