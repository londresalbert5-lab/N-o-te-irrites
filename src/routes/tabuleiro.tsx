import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { Dado, DURACAO_DADO } from "@/components/Dado";
import { Shell } from "@/components/Shell";
import { lerFotoPerfil } from "@/lib/perfil";
import { createGame, rollDice, moveToken, getTurnPlayer, type GameState } from "@/game/engine";
import { tokenCell } from "@/game/board";

export const Route = createFileRoute("/tabuleiro")({
  // Perspetiva visual do jogador local (?cor=verde|vermelho|amarelo|azul).
  validateSearch: (search: Record<string, unknown>): { cor?: CorId } => {
    const c = search["cor"];
    return (["verde", "vermelho", "amarelo", "azul"] as unknown[]).includes(c)
      ? { cor: c as CorId }
      : {};
  },



  head: () => ({
    meta: [
      { title: "Tabuleiro — Não te Irrites" },
      { name: "description", content: "O tabuleiro do Não te Irrites com dado, peças e reações." },
      { property: "og:title", content: "Tabuleiro — Não te Irrites" },
      {
        property: "og:description",
        content: "O tabuleiro do Não te Irrites com dado, peças e reações.",
      },
    ],
  }),
  component: Tabuleiro,
});


type CorId = "verde" | "vermelho" | "amarelo" | "azul";

type Jogador = {
  nome: string;
  cor: string;
  avatar: string;
};

const jogadores: Record<CorId, Jogador> = {
  verde: { nome: "Verde", cor: "bg-p3", avatar: "🟢" },
  vermelho: { nome: "Vermelho", cor: "bg-p1", avatar: "🔴" },
  amarelo: { nome: "Amarelo", cor: "bg-p4", avatar: "🟡" },
  azul: { nome: "Azul", cor: "bg-p2", avatar: "🔵" },
};

const reacoes = ["😂", "😮", "😡", "🔥", "👏", "🥶"];

/**
 * Ordem dos cantos no sentido horário: TL, TR, BR, BL.
 * A rotação é apenas visual — o estado lógico do tabuleiro não muda.
 */
const CANTOS: CorId[] = ["verde", "vermelho", "azul", "amarelo"];

/** Nº de quartos de volta (sentido horário) para colocar o jogador local em baixo. */
export function getBoardRotation(localPlayerColor: CorId): number {
  const idx = CANTOS.indexOf(localPlayerColor);
  const k = (3 - (idx < 0 ? 0 : idx) + 4) % 4;
  return k * 90;
}

/** Cor apresentada num dado canto visual, já com a perspetiva do jogador local. */
function corNoCanto(cantoVisual: number, localPlayerColor: CorId): CorId {
  const k = getBoardRotation(localPlayerColor) / 90;
  return CANTOS[(cantoVisual - k + 4) % 4]!;
}

const corTexto: Record<CorId, string> = {
  verde: "text-p3",
  vermelho: "text-p1",
  azul: "text-p2",
  amarelo: "text-p4",
};

/** Peão de xadrez 3D brilhente com sombra suave. */
function PecaXadrez({ corClasse }: { corClasse: string }) {
  const uid = useId();
  const brilhoId = `${uid}-brilho`;
  const corpoId = `${uid}-corpo`;
  const { cor } = Route.useSearch();
  const corLocal: CorId = cor ?? "verde";
  const rotacao = getBoardRotation(corLocal);
  return (
    <svg
      viewBox="0 0 100 100"
      className={`h-[92%] w-[92%] drop-shadow-md ${corClasse}`}
      style={{ transform: `rotate(${-rotacao}deg)` }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={brilhoId} cx="34%" cy="26%" r="58%">
          <stop offset="0%" stopColor="white" stopOpacity="0.85" />
          <stop offset="45%" stopColor="white" stopOpacity="0.28" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={corpoId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="black" stopOpacity="0.3" />
          <stop offset="22%" stopColor="white" stopOpacity="0.3" />
          <stop offset="52%" stopColor="white" stopOpacity="0" />
          <stop offset="100%" stopColor="black" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {/* Sombra diretamente abaixo da peça */}
      <ellipse cx="50" cy="89" rx="27" ry="6.5" fill="black" opacity="0.22" />
      {/* Corpo: pescoço estreito que alarga suavemente até à base larga */}
      <path
        d="M 39 33
           C 39 38, 37 44, 34 52
           C 30 62, 26 72, 25 79
           C 24 83, 27 86, 33 88
           C 41 90, 59 90, 67 88
           C 73 86, 76 83, 75 79
           C 74 72, 70 62, 66 52
           C 63 44, 61 38, 61 33 Z"
        fill="currentColor"
      />
      {/* Base arredondada */}
      <ellipse cx="50" cy="81" rx="27" ry="7" fill="currentColor" />
      {/* Cabeça esférica */}
      <circle cx="50" cy="20" r="14" fill="currentColor" />
      {/* Acabamento 3D */}
      <path
        d="M 39 33
           C 39 38, 37 44, 34 52
           C 30 62, 26 72, 25 79
           C 24 83, 27 86, 33 88
           C 41 90, 59 90, 67 88
           C 73 86, 76 83, 75 79
           C 74 72, 70 62, 66 52
           C 63 44, 61 38, 61 33 Z"
        fill={`url(#${corpoId})`}
      />
      <ellipse cx="50" cy="81" rx="27" ry="7" fill={`url(#${corpoId})`} opacity="0.7" />
      <circle cx="50" cy="20" r="14" fill={`url(#${brilhoId})`} />
    </svg>
  );
}


/** Base de um jogador (6x6 do tabuleiro clássico) */
function Base({
  id,
  area,
  rotacao = 0,
  naBase,
  jogaveis,
  onEscolher,
  percentagem,
}: {
  percentagem: number;
  id: CorId;
  area: string;
  rotacao?: number;
  naBase: boolean[];
  jogaveis: number[];
  onEscolher: (index: number) => void;
}) {
  const j = jogadores[id]!;
  return (
    <div
      style={{ gridArea: area }}
      className={`relative flex items-center justify-center rounded-lg p-[8%] ${j.cor}`}
    >

      <div className="grid aspect-square w-full grid-cols-2 gap-[8%] rounded-lg bg-background/15 p-[8%] shadow-[inset_0_2px_8px_rgba(0,0,0,0.25)]">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="relative flex aspect-square items-center justify-center">
            {naBase[i] && (
              <button
                onClick={() => onEscolher(i)}
                disabled={!jogaveis.includes(i)}
                aria-label={`Peça ${i + 1} ${id} na base`}
                className={`relative z-10 flex h-full w-full items-center justify-center rounded-full ${
                  jogaveis.includes(i) ? "animate-pulse ring-2 ring-background" : ""
                }`}
              >
                <PecaXadrez corClasse={corTexto[id]} />
              </button>
            )}
          </div>
        ))}
      </div>
      <span
        style={{ transform: `rotate(${-rotacao}deg)` }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center text-center text-[10px] font-bold text-background/90 drop-shadow-md"
      >
        {percentagem}%
      </span>

    </div>
  );
}

/** Progresso mostrado no ecrã: avança uma casa de cada vez até ao valor real. */
function useProgressoAnimado(partida: GameState): number[][] {
  const [mostrado, setMostrado] = useState(() =>
    partida.players.map((p) => p.tokens.map((t) => t.progress)),
  );
  useEffect(() => {
    const atrasado = partida.players.some((p, j) =>
      p.tokens.some((t, i) => mostrado[j]![i] !== t.progress),
    );
    if (!atrasado) return;
    const timer = setTimeout(() => {
      setMostrado((anterior) =>
        partida.players.map((p, j) =>
          p.tokens.map((t, i) => {
            const atual = anterior[j]![i]!;
            // Sair da base e ser capturado são saltos directos.
            if (atual < 0 || t.progress < atual) return t.progress;
            return Math.min(atual + 1, t.progress);
          }),
        ),
      );
    }, 220);
    return () => clearTimeout(timer);
  }, [partida, mostrado]);
  return mostrado;
}

/** Peças fora da base, por cima das casas. */
function PecasEmJogo({
  partida,
  progresso,
  jogaveis,
  onEscolher,
}: {
  partida: GameState;
  progresso: number[][];
  jogaveis: number[];
  onEscolher: (index: number) => void;
}) {
  const pecas = partida.players.flatMap((p, j) =>
    p.tokens.map((_, i) => ({
      p,
      i,
      casa: tokenCell(p.color, progresso[j]![i]!),
      jogavel: j === partida.currentPlayer && jogaveis.includes(i),
    })),
  );
  return (
    <div className="pointer-events-none absolute inset-0">
      {pecas.map(({ p, i, casa, jogavel }) => {
        if (!casa) return null;
        // Peças na mesma casa são afastadas para se verem todas.
        const juntas = pecas.filter((o) => String(o.casa) === String(casa));
        const ordem = juntas.findIndex((o) => o.p.id === p.id && o.i === i);
        const desvio = juntas.length > 1 ? 0.22 : 0;
        const x = casa[1] + (ordem % 2 ? desvio : -desvio);
        const y = casa[0] + (Math.floor(ordem / 2) % 2 ? desvio : -desvio);
        return (
          <button
            key={`${p.id}-${i}`}
            onClick={() => onEscolher(i)}
            disabled={!jogavel}
            aria-label={`Peça ${i + 1} ${p.color}`}
            style={{
              left: `${(x / 15) * 100}%`,
              top: `${(y / 15) * 100}%`,
              width: `${100 / 15}%`,
              height: `${100 / 15}%`,
              scale: juntas.length > 1 ? "0.8" : "1.25",
              zIndex: jogavel ? 20 : 10,
            }}
            className={`absolute flex items-center justify-center rounded-full transition-[left,top] duration-200 ease-linear ${
              jogavel
                ? "pointer-events-auto bg-background/70 ring-2 ring-foreground"
                : ""
            }`}
          >
            <span
              key={progresso[partida.players.indexOf(p)]![i]}
              className="peca-salto flex h-full w-full items-center justify-center"
            >
              <PecaXadrez corClasse={corTexto[p.color]} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Devolve a classe de cor de cada casa do percurso */
function casaCor(r: number, c: number): { cls: string; estrela?: boolean } {
  // corredores finais coloridos
  if (c === 7 && r >= 1 && r <= 5) return { cls: "bg-p1" }; // vermelho (topo)
  if (r === 7 && c >= 1 && c <= 5) return { cls: "bg-p3" }; // verde (esquerda)
  if (r === 7 && c >= 9 && c <= 13) return { cls: "bg-p2" }; // azul (direita)
  if (c === 7 && r >= 9 && r <= 13) return { cls: "bg-p4" }; // amarelo (baixo)

  // casas de saída
  if (r === 6 && c === 1) return { cls: "bg-p3", estrela: true };
  if (r === 1 && c === 8) return { cls: "bg-p1", estrela: true };
  if (r === 8 && c === 13) return { cls: "bg-p2", estrela: true };
  if (r === 13 && c === 6) return { cls: "bg-p4", estrela: true };

  // casas seguras
  if ((r === 8 && c === 2) || (r === 2 && c === 6) || (r === 6 && c === 12) || (r === 12 && c === 8))
    return { cls: "bg-track", estrela: true };

  return { cls: "bg-track" };
}

function Percurso() {
  const casas: React.ReactElement[] = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const naCruz = (r >= 6 && r <= 8) || (c >= 6 && c <= 8);
      const noCentro = r >= 6 && r <= 8 && c >= 6 && c <= 8;
      if (!naCruz || noCentro) continue;
      const { cls, estrela } = casaCor(r, c);
      casas.push(
        <div
          key={`${r}-${c}`}
          style={{ gridRow: r + 1, gridColumn: c + 1 }}
          className={`flex items-center justify-center rounded-[3px] border border-background/20 shadow-[inset_0_-1px_2px_rgba(0,0,0,0.15)] ${cls}`}
        >
          {estrela && <span className="text-[7px] leading-none text-background/60">★</span>}
        </div>,
      );
    }
  }
  return <>{casas}</>;
}

function Centro() {
  return (
    <div style={{ gridArea: "7 / 7 / 10 / 10" }} className="relative overflow-hidden rounded-[4px]">
      <div className="absolute inset-0 [clip-path:polygon(0_0,100%_0,50%_50%)] bg-p1" />
      <div className="absolute inset-0 [clip-path:polygon(0_0,0_100%,50%_50%)] bg-p3" />
      <div className="absolute inset-0 [clip-path:polygon(0_100%,100%_100%,50%_50%)] bg-p4" />
      <div className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,50%_50%)] bg-p2" />
    </div>
  );
}

function Placar({
  id,
  alinhar,
  foto,
  vez,
  estatistica,
}: {
  estatistica: Estatistica;
  vez: boolean;
  id: CorId;
  alinhar: "left" | "right";
  foto?: string | null;
}) {
  const j = jogadores[id]!;
  return (
    <div
      className={`flex items-center gap-2 ${alinhar === "right" ? "flex-row-reverse text-right" : ""}`}
    >
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full ${j.cor} text-xl shadow-pop ${
          vez ? "scale-110 ring-4 ring-foreground" : "ring-2 ring-background/40"
        }`}
      >
        {foto ? (
          <img src={foto} alt={`Avatar de ${j.nome}`} className="h-full w-full object-cover" />
        ) : (
          j.avatar
        )}
      </div>
      <div className={`flex flex-col ${alinhar === "right" ? "items-end" : "items-start"}`}>
        <p className="flex max-w-[124px] items-center gap-1 text-sm font-bold leading-tight">
          <span className="truncate">{j.nome}</span>
        </p>
        <p className="mt-0 inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-card/80 px-1 py-0 text-[8px] font-semibold leading-none text-muted-foreground">
          <span>⚔️</span> <span>{estatistica.ataques}</span> <span className="opacity-40">|</span> <span>💀</span> <span>{estatistica.mortes}</span>
        </p>
      </div>
    </div>
  );
}

type Msg = { id: number; autor: string; texto: string };

type Estatistica = { ataques: number; mortes: number };

let nextMsgId = 1;

function Tabuleiro() {
  const [dado, setDado] = useState(1);
  const [partida, setPartida] = useState<GameState>(() => createGame([
    { id: "verde", name: jogadores.verde.nome, color: "verde" },
    { id: "vermelho", name: jogadores.vermelho.nome, color: "vermelho" },
    { id: "azul", name: jogadores.azul.nome, color: "azul" },
    { id: "amarelo", name: jogadores.amarelo.nome, color: "amarelo" },
  ]));
  const [jogadasPossiveis, setJogadasPossiveis] = useState<number[]>([]);
  const [mensagens, setMensagens] = useState<Msg[]>([]);
  // Capturas feitas e sofridas nesta partida.
  const [estatisticas, setEstatisticas] = useState<Record<string, Estatistica>>({});
  const [painel, setPainel] = useState(false);
  // Avatar do jogador local: apenas leitura, definido nas Definições.
  const [fotoLocal, setFotoLocal] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  // Cor do jogador local. Só afeta a perspetiva visual, nunca o estado da partida.
  const { cor } = Route.useSearch();
  const corLocal: CorId = cor ?? "verde";
  const rotacao = getBoardRotation(corLocal);
  const progresso = useProgressoAnimado(partida);
  const cantoTL = corNoCanto(0, corLocal);
  const cantoTR = corNoCanto(1, corLocal);
  const cantoBR = corNoCanto(2, corLocal);
  const cantoBL = corNoCanto(3, corLocal);





  useEffect(() => {
    setFotoLocal(lerFotoPerfil());
  }, []);

  function adicionarMsg(autor: string, textoMsg: string) {
    setMensagens((lista) => [...lista, { id: nextMsgId++, autor, texto: textoMsg }].slice(-30));
  }

  const [lancamento, setLancamento] = useState(0);
  const [aRolar, setARolar] = useState(false);
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(temporizador.current), []);
  const aMover = partida.players.some((p, j) =>
    p.tokens.some((t, i) => progresso[j]![i] !== t.progress),
  );

  const lancar = () => {
    try {
      const v = 1 + Math.floor(Math.random() * 6);
      const resultado = rollDice(partida, v);
      setDado(v);
      setLancamento((n) => n + 1);
      setARolar(true);
      // O resultado só conta quando o cubo parar.
      temporizador.current = setTimeout(() => {
        setARolar(false);
        setPartida(resultado.state);
        setJogadasPossiveis(resultado.legalTokenIndexes);
        adicionarMsg(
          getTurnPlayer(partida).name,
          resultado.legalTokenIndexes.length ? `jogou ${v}` : `jogou ${v}. ${resultado.state.message}`,
        );
      }, DURACAO_DADO);
    } catch (e) { adicionarMsg("Sistema", e instanceof Error ? e.message : "Não foi possível lançar."); }
  };
  const escolherPeca = (index: number) => {
    try {
      const resultado = moveToken(partida, index);
      setPartida(resultado.state);
      setJogadasPossiveis([]);
      const autor = getTurnPlayer(partida).color;
      if (resultado.captured.length) {
        setEstatisticas((anteriores) => {
          const novas = { ...anteriores };
          const somar = (id: string, ataques: number, mortes: number) => {
            const e = novas[id] ?? { ataques: 0, mortes: 0 };
            novas[id] = { ataques: e.ataques + ataques, mortes: e.mortes + mortes };
          };
          somar(autor, resultado.captured.length, 0);
          resultado.captured.forEach((id) => somar(id, 0, 1));
          return novas;
        });
      }
      if (resultado.captured.length || resultado.state.status === "finished") {
        adicionarMsg("Jogo", resultado.state.message);
      }
    } catch (e) { adicionarMsg("Sistema", e instanceof Error ? e.message : "Jogada inválida."); }
  };

  const vez = getTurnPlayer(partida).color;
  const propsBase = (id: CorId) => {
    const j = partida.players.findIndex((p) => p.color === id);
    return {
      naBase: progresso[j]!.map((valor) => valor < 0),
      jogaveis: vez === id ? jogadasPossiveis : [],
      onEscolher: escolherPeca,
      // Caminho já feito pelas quatro peças (56 casas cada).
      percentagem: Math.round(
        (progresso[j]!.reduce((soma, valor) => soma + Math.max(0, valor), 0) / (4 * 56)) * 100,
      ),
    };
  };

  // Sem escolha real (uma só peça, ou peças na mesma casa): joga sozinho.
  useEffect(() => {
    const primeira = jogadasPossiveis[0];
    if (primeira === undefined) return;
    const pecas = getTurnPlayer(partida).tokens;
    if (jogadasPossiveis.some((i) => pecas[i]!.progress !== pecas[primeira]!.progress)) return;
    const t = setTimeout(() => escolherPeca(primeira), 350);
    return () => clearTimeout(t);
  }, [partida, jogadasPossiveis]);

  const enviar = () => {
    const t = texto.trim();
    if (!t) return;
    adicionarMsg(jogadores[corLocal].nome, t);
    setTexto("");
  };

  // Placar de um canto visual: o jogador local mostra a sua foto.
  const renderPlacar = (id: CorId, alinhar: "left" | "right") => (
    <Placar
      id={id}
      alinhar={alinhar}
      foto={id === corLocal ? fotoLocal : null}
      vez={vez === id}
      estatistica={estatisticas[id] ?? { ataques: 0, mortes: 0 }}
    />
  );

  return (
    <Shell back="/sala-espera" fixo>
      <div className="mb-3 flex items-start justify-between gap-2">
        {renderPlacar(cantoTL, "left")}
        {renderPlacar(cantoTR, "right")}
      </div>

      <div
        className="mx-auto w-full rounded-2xl bg-secondary/60 p-2 shadow-soft ring-1 ring-border"
        style={{ maxWidth: "calc(100dvh - 22rem)" }}
      >
        {/* Rotação puramente visual: o estado lógico do tabuleiro mantém-se igual para todos. */}
        <div
          className="relative grid aspect-square w-full gap-[1px] transition-transform duration-300"
          style={{
            gridTemplateColumns: "repeat(15, minmax(0, 1fr))",
            gridTemplateRows: "repeat(15, minmax(0, 1fr))",
            transform: `rotate(${rotacao}deg)`,
          }}
        >
          <Base id="verde" area="1 / 1 / 7 / 7" rotacao={rotacao} {...propsBase("verde")} />
          <Base id="vermelho" area="1 / 10 / 7 / 16" rotacao={rotacao} {...propsBase("vermelho")} />
          <Base id="amarelo" area="10 / 1 / 16 / 7" rotacao={rotacao} {...propsBase("amarelo")} />
          <Base id="azul" area="10 / 10 / 16 / 16" rotacao={rotacao} {...propsBase("azul")} />
          <Percurso />
          <Centro />
          <PecasEmJogo
            partida={partida}
            progresso={progresso}
            jogaveis={jogadasPossiveis}
            onEscolher={escolherPeca}
          />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        {renderPlacar(cantoBL, "left")}
        <Dado
          valor={dado}
          lancamento={lancamento}
          disabled={partida.status !== "playing" || partida.dice !== null || aRolar || aMover}
          onClick={lancar}
        />
        {renderPlacar(cantoBR, "right")}
      </div>



      {/* Chat ao estilo "live": as mensagens sobem e desvanecem no topo. */}
      <div
        aria-live="polite"
        className="mt-2 flex min-h-0 w-full flex-1 flex-col items-start justify-end gap-0.5 overflow-hidden px-2 py-1 [mask-image:linear-gradient(to_bottom,transparent,black_60%)]"
      >
        {mensagens.map((m) => (
          <p
            key={m.id}
            className="screen-in max-w-full shrink-0 truncate rounded-full bg-card/50 px-2.5 py-0.5 text-[11px] text-foreground/90"
          >
            <span className="font-bold">{m.autor}:</span> {m.texto}
          </p>
        ))}
      </div>

      {partida.status === "finished" && (
        <p className="surface mt-2 p-2 text-center font-bold">
          🏆 {partida.players.find((p) => p.id === partida.winnerId)?.name} venceu!
        </p>
      )}

      {painel && (
        <div className="surface mt-2 grid grid-cols-6 gap-2 p-2 screen-in">
          {reacoes.map((r) => (
            <button
              key={r}
              onClick={() => {
                adicionarMsg(jogadores[corLocal].nome, `reagiu! ${r}`);
                setPainel(false);
              }}
              className="btn-pop btn-ghost py-2 text-xl"
            >
              {r}
            </button>
          ))}
        </div>
      )}

      <div className="surface mt-3 flex items-center gap-1.5 p-1.5">
        <button
          onClick={() => setConfirmarSaida(true)}
          aria-label="Sair da partida"
          className="btn-pop btn-ghost flex h-9 w-9 shrink-0 items-center justify-center text-lg"
        >
          🚪
        </button>
        <div className="relative min-w-0 flex-1">
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && enviar()}
            placeholder="Digite sua mensagem..."
            className="h-9 w-full rounded-2xl bg-input/60 px-3 pr-9 text-[11px] outline-none placeholder:text-muted-foreground"
          />
          <button
            onClick={enviar}
            aria-label="Enviar mensagem"
            className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
          >
            ↑
          </button>
        </div>
        <button
          onClick={() => setPainel((v) => !v)}
          aria-label="Reações rápidas"
          className="btn-pop btn-ghost flex h-9 w-9 shrink-0 items-center justify-center text-lg"
        >
          😀
        </button>
        <Link
          to="/definicoes"
          aria-label="Configurações"
          className="btn-pop btn-ghost flex h-9 w-9 shrink-0 items-center justify-center text-lg"
        >
          ⚙️
        </Link>
      </div>

      {confirmarSaida && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="surface w-full max-w-xs rounded-2xl p-5 text-center shadow-pop">
            <p className="mb-5 text-sm font-semibold leading-snug">
              Tem certeza que deseja voltar para a sala de espera?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmarSaida(false)}
                className="btn-pop btn-ghost flex-1 rounded-xl py-2 text-xs font-semibold"
              >
                Continuar jogando
              </button>
              <Link
                to="/sala-espera"
                onClick={() => setConfirmarSaida(false)}
                className="btn-pop btn-primary flex-1 rounded-xl py-2 text-xs font-semibold"
              >
                Voltar para a sala de espera
              </Link>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
