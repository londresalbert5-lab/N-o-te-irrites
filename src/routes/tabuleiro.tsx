import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useId, useState, type CSSProperties } from "react";
import { Shell } from "@/components/Shell";
import { Dado, DURACAO_DADO } from "@/components/Dado";
import { lerPreferencias, type Formato } from "@/lib/perfil";
import { agir, alternarMicrofone, alternarSilencio, sair, useSessao } from "@/lib/sessao";
import { controla, type Estatistica, type Sala } from "@/lib/sala";
import { COLORS, type Color, type GameState } from "@/game/engine";
import { CASA_CIRCULAR, casaDoAnel, casaDoCorredor, posicaoPeca } from "@/game/board";

export const Route = createFileRoute("/tabuleiro")({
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

const CORES: Record<Color, { nome: string; fundo: string; texto: string; avatar: string }> = {
  verde: { nome: "Verde", fundo: "bg-p3", texto: "text-p3", avatar: "🟢" },
  vermelho: { nome: "Vermelho", fundo: "bg-p1", texto: "text-p1", avatar: "🔴" },
  azul: { nome: "Azul", fundo: "bg-p2", texto: "text-p2", avatar: "🔵" },
  amarelo: { nome: "Amarelo", fundo: "bg-p4", texto: "text-p4", avatar: "🟡" },
};

const reacoes = ["😂", "😮", "😡", "🔥", "👏", "🥶"];

/** Aspecto de cada formato escolhido nas Definições. */
const ESTILOS: Record<Formato, { grelha: string; casa: string; base: string; moldura: string }> = {
  classico: {
    grelha: "gap-[1px]",
    casa: "rounded-[3px] border border-background/20 shadow-[inset_0_-1px_2px_rgba(0,0,0,0.15)]",
    base: "rounded-lg",
    moldura: "rounded-2xl p-2",
  },
  circular: {
    grelha: "",
    casa: "rounded-full border border-background/30",
    base: "rounded-full",
    moldura: "rounded-full p-2",
  },
  moderno: {
    grelha: "gap-[3px]",
    casa: "rounded-full opacity-95 shadow-md",
    base: "rounded-[30%] bg-gradient-to-br from-white/25 to-black/20 shadow-lg",
    moldura: "rounded-3xl p-3",
  },
  compacto: {
    grelha: "gap-0",
    casa: "border border-background/30",
    base: "rounded-none",
    moldura: "rounded-md p-0.5 -mx-3",
  },
};

/**
 * Ordem dos cantos no sentido horário: TL, TR, BR, BL.
 * A rotação é apenas visual — o estado lógico do tabuleiro não muda.
 */
const CANTOS: Color[] = ["verde", "vermelho", "azul", "amarelo"];

/** Nº de quartos de volta (sentido horário) para colocar o jogador local em baixo. */
export function getBoardRotation(localPlayerColor: Color): number {
  const k = (3 - CANTOS.indexOf(localPlayerColor) + 4) % 4;
  return k * 90;
}

const AREAS: Record<Color, { linha: number; coluna: number }> = {
  verde: { linha: 0, coluna: 0 },
  vermelho: { linha: 0, coluna: 9 },
  azul: { linha: 9, coluna: 9 },
  amarelo: { linha: 9, coluna: 0 },
};

const pct = (v: number) => `${(v / 15) * 100}%`;

/** Peão de xadrez 3D brilhente com sombra suave. */
function PecaXadrez({ corClasse, rotacao }: { corClasse: string; rotacao: number }) {
  const uid = useId();
  const brilhoId = `${uid}-brilho`;
  const corpoId = `${uid}-corpo`;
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


/** Base de um jogador, num canto do tabuleiro. */
function Base({
  cor,
  formato,
  rotacao,
  naBase,
  jogaveis,
  percentagem,
}: {
  cor: Color;
  formato: Formato;
  rotacao: number;
  naBase: boolean[];
  jogaveis: number[];
  percentagem: number | null;
}) {
  const { linha, coluna } = AREAS[cor];
  const circular = formato === "circular";
  const lado = circular ? 3.2 : 6;
  // No circular, as bases são discos pequenos fora do anel.
  const canto = (v: number) => (circular && v > 0 ? 15 - lado : v);
  const estilo: CSSProperties = circular
    ? { position: "absolute", left: pct(canto(coluna)), top: pct(canto(linha)), width: pct(lado), height: pct(lado) }
    : { gridArea: `${linha + 1} / ${coluna + 1} / ${linha + 7} / ${coluna + 7}`, position: "relative" };
  return (
    <div
      style={estilo}
      className={`flex items-center justify-center p-[6%] ${ESTILOS[formato].base} ${CORES[cor].fundo}`}
    >
      <div className="grid aspect-square w-full grid-cols-2 gap-[8%] rounded-[inherit] bg-background/15 p-[8%]">
        {naBase.map((esta, i) => (
          <div key={i} className="flex aspect-square items-center justify-center">
            {esta && (
              <button
                onClick={() => agir({ tipo: "mover", peca: i })}
                disabled={!jogaveis.includes(i)}
                aria-label={`Peça ${i + 1} ${cor} na base`}
                className={`relative z-10 flex h-full w-full items-center justify-center rounded-full ${
                  jogaveis.includes(i) ? "bg-background/60 ring-2 ring-foreground" : ""
                }`}
              >
                <PecaXadrez corClasse={CORES[cor].texto} rotacao={rotacao} />
              </button>
            )}
          </div>
        ))}
      </div>
      {percentagem !== null && (
        <span
          style={{ transform: `rotate(${-rotacao}deg)` }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-[10px] font-bold text-background drop-shadow-md"
        >
          {percentagem}%
        </span>
      )}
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
      p.tokens.some((t, i) => mostrado[j]?.[i] !== t.progress),
    );
    if (!atrasado) return;
    const timer = setTimeout(() => {
      setMostrado((anterior) =>
        partida.players.map((p, j) =>
          p.tokens.map((t, i) => {
            const atual = anterior[j]?.[i] ?? t.progress;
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

/** Casas do percurso, em grelha ou em anel. */
function Percurso({ formato }: { formato: Formato }) {
  const estilo = ESTILOS[formato].casa;
  const estrela = <span className="text-[7px] leading-none text-background/60">★</span>;
  const casas: React.ReactElement[] = [];
  if (formato === "circular") {
    const disco = (key: string, [r, c]: readonly [number, number], cls: string, marca: boolean) => (
      <div
        key={key}
        style={{
          position: "absolute",
          left: pct(c + (1 - CASA_CIRCULAR) / 2),
          top: pct(r + (1 - CASA_CIRCULAR) / 2),
          width: pct(CASA_CIRCULAR),
          height: pct(CASA_CIRCULAR),
        }}
        className={`flex items-center justify-center ${estilo} ${cls}`}
      >
        {marca && estrela}
      </div>
    );
    const saidas: Record<number, Color> = { 0: "verde", 13: "vermelho", 26: "azul", 39: "amarelo" };
    for (let i = 0; i < 52; i++) {
      const saida = saidas[i];
      casas.push(
        disco(`a${i}`, casaDoAnel(i), saida ? CORES[saida].fundo : "bg-track", !!saida || [8, 21, 34, 47].includes(i)),
      );
    }
    for (const cor of COLORS)
      for (let n = 0; n < 5; n++)
        casas.push(disco(`${cor}${n}`, casaDoCorredor(cor, n), CORES[cor].fundo, false));
    return <>{casas}</>;
  }
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const naCruz = (r >= 6 && r <= 8) || (c >= 6 && c <= 8);
      const noCentro = r >= 6 && r <= 8 && c >= 6 && c <= 8;
      if (!naCruz || noCentro) continue;
      const casa = casaCor(r, c);
      casas.push(
        <div
          key={`${r}-${c}`}
          style={{ gridRow: r + 1, gridColumn: c + 1 }}
          className={`flex items-center justify-center ${estilo} ${casa.cls}`}
        >
          {casa.estrela && estrela}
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

/** Peças fora da base, por cima das casas. */
function PecasEmJogo({
  partida,
  sala,
  formato,
  rotacao,
  progresso,
  jogaveis,
  minhas,
}: {
  partida: GameState;
  sala: Sala;
  formato: Formato;
  rotacao: number;
  progresso: number[][];
  jogaveis: number[];
  /** Cor cujas peças mostram o nome. */
  minhas: Color | null;
}) {
  const pecas = partida.players.flatMap((p, j) =>
    p.tokens.map((t, i) => {
      const valor = progresso[j]?.[i] ?? t.progress;
      return {
        p,
        i,
        valor,
        casa: posicaoPeca(formato, p.color, valor),
        jogavel: j === partida.currentPlayer && jogaveis.includes(i),
      };
    }),
  );
  return (
    <div className="pointer-events-none absolute inset-0">
      {pecas.map(({ p, i, valor, casa, jogavel }) => {
        if (!casa) return null;
        // Peças na mesma casa são afastadas para se verem todas.
        const juntas = pecas.filter((o) => String(o.casa) === String(casa));
        const ordem = juntas.findIndex((o) => o.p.id === p.id && o.i === i);
        const desvio = juntas.length > 1 ? 0.22 : 0;
        const x = casa[1] + (ordem % 2 ? desvio : -desvio);
        const y = casa[0] + (Math.floor(ordem / 2) % 2 ? desvio : -desvio);
        const nome = sala.pessoas.find((o) => o.cor === p.color)?.pecas[i];
        return (
          <button
            key={`${p.id}-${i}`}
            onClick={() => agir({ tipo: "mover", peca: i })}
            disabled={!jogavel}
            aria-label={nome ?? `Peça ${i + 1} ${p.color}`}
            style={{
              left: pct(x),
              top: pct(y),
              width: pct(1),
              height: pct(1),
              scale: juntas.length > 1 ? "0.8" : "1.25",
              zIndex: jogavel ? 20 : 10,
            }}
            className={`absolute flex items-center justify-center rounded-full transition-[left,top] duration-200 ease-linear ${
              jogavel ? "pointer-events-auto bg-background/70 ring-2 ring-foreground" : ""
            }`}
          >
            <span key={valor} className="peca-salto flex h-full w-full items-center justify-center">
              <PecaXadrez corClasse={CORES[p.color].texto} rotacao={rotacao} />
            </span>
            {minhas === p.color && nome && (
              <span
                style={{ transform: `rotate(${-rotacao}deg)` }}
                className="pointer-events-none absolute inset-0 flex items-end justify-center"
              >
                <span className="whitespace-nowrap rounded bg-background/80 px-0.5 text-[6px] font-bold leading-tight">
                  {nome}
                </span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Placar({
  cor,
  nome,
  foto,
  alinhar,
  vez,
  estatistica,
  silenciado,
  onSilenciar,
}: {
  cor: Color;
  nome: string;
  foto: string | null;
  alinhar: "left" | "right";
  vez: boolean;
  estatistica: Estatistica;
  silenciado: boolean;
  onSilenciar: (() => void) | null;
}) {
  return (
    <div
      className={`flex items-center gap-2 ${alinhar === "right" ? "flex-row-reverse text-right" : ""}`}
    >
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full text-xl shadow-pop ${CORES[cor].fundo} ${
          vez ? "scale-110 ring-4 ring-foreground" : "ring-2 ring-background/40"
        }`}
      >
        {foto ? (
          <img src={foto} alt={`Avatar de ${nome}`} className="h-full w-full object-cover" />
        ) : (
          CORES[cor].avatar
        )}
      </div>
      <div className={`flex flex-col ${alinhar === "right" ? "items-end" : "items-start"}`}>
        <p className="flex max-w-[124px] items-center gap-1 text-sm font-bold leading-tight">
          <span className="truncate">{nome}</span>
          {onSilenciar && (
            <button
              onClick={onSilenciar}
              aria-label={`${silenciado ? "Reativar" : "Silenciar"} áudio de ${nome}`}
              aria-pressed={silenciado}
              className="btn-pop shrink-0 rounded-full bg-card/80 px-1 text-xs"
            >
              {silenciado ? "🔇" : "🔊"}
            </button>
          )}
        </p>
        <p className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-card/80 px-1 text-[8px] font-semibold text-muted-foreground">
          <span>⚔️</span> <span>{estatistica.ataques}</span> <span className="opacity-40">|</span>{" "}
          <span>💀</span> <span>{estatistica.mortes}</span>
        </p>
      </div>
    </div>
  );
}

function Tabuleiro() {
  const sessao = useSessao();
  const navigate = useNavigate();
  const partida = sessao.sala.partida;
  useEffect(() => {
    if (!partida) void navigate({ to: sessao.modo === "nenhum" ? "/jogar" : "/sala-espera" });
  }, [partida, sessao.modo, navigate]);
  return partida ? <Partida partida={partida} /> : null;
}

/** Só mostra o resultado do dado depois de o cubo parar. */
function useDepoisDoDado(sala: Sala) {
  const [visto, setVisto] = useState(sala);
  useEffect(() => {
    if (sala.lancamento === visto.lancamento) {
      setVisto(sala);
      return;
    }
    const t = setTimeout(() => setVisto(sala), DURACAO_DADO);
    return () => clearTimeout(t);
  }, [sala, visto.lancamento]);
  return { visto, aRolar: sala.lancamento !== visto.lancamento };
}

function Partida({ partida: real }: { partida: GameState }) {
  const sessao = useSessao();
  const navigate = useNavigate();
  const { visto, aRolar } = useDepoisDoDado(sessao.sala);
  const partida = visto.partida ?? real;
  const progresso = useProgressoAnimado(partida);
  const [formato, setFormato] = useState<Formato>("classico");
  const [painel, setPainel] = useState(false);
  const [texto, setTexto] = useState("");
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  useEffect(() => setFormato(lerPreferencias().formato), []);

  const emRede = sessao.modo === "anfitriao" || sessao.modo === "convidado";
  const eu = sessao.sala.pessoas.find((p) => p.id === sessao.meuId);
  const corLocal: Color = eu?.cor ?? "verde";
  const rotacao = getBoardRotation(corLocal);
  const vez = partida.players[partida.currentPlayer]!.color;
  const posso = sessao.modo === "local" || controla(sessao.sala, sessao.meuId, vez);
  const aMover = partida.players.some((p, j) =>
    p.tokens.some((t, i) => progresso[j]?.[i] !== t.progress),
  );
  const jogaveis = posso && !aRolar && !aMover ? visto.jogadas : [];

  // Sem escolha real (uma só peça, ou peças na mesma casa): joga sozinho.
  const escolhas = jogaveis.map((i) => partida.players[partida.currentPlayer]!.tokens[i]!.progress);
  const automatica = escolhas.length && new Set(escolhas).size === 1 ? jogaveis[0]! : null;
  useEffect(() => {
    if (automatica === null) return;
    const t = setTimeout(() => agir({ tipo: "mover", peca: automatica }), 350);
    return () => clearTimeout(t);
  }, [automatica, partida]);

  // Cor que aparece em cada canto do ecrã, já com a perspectiva local.
  const noCanto = (canto: number) => CANTOS[(canto - rotacao / 90 + 4) % 4]!;
  const renderPlacar = (cor: Color, alinhar: "left" | "right") => {
    const jogador = partida.players.find((p) => p.color === cor);
    if (!jogador) return <div />;
    const pessoa = sessao.sala.pessoas.find((p) => p.cor === cor);
    return (
      <Placar
        cor={cor}
        nome={jogador.name}
        foto={pessoa?.foto ?? null}
        alinhar={alinhar}
        vez={vez === cor}
        estatistica={visto.estatisticas[cor] ?? { ataques: 0, mortes: 0 }}
        silenciado={!!(pessoa && sessao.silenciados[pessoa.id])}
        onSilenciar={
          emRede && pessoa && pessoa.id !== sessao.meuId ? () => alternarSilencio(pessoa.id) : null
        }
      />
    );
  };

  const enviar = () => {
    agir({ tipo: "chat", texto });
    setTexto("");
  };

  const estilo = ESTILOS[formato];
  return (
    <Shell fixo>
      <div className="mb-3 flex items-start justify-between gap-2">
        {renderPlacar(noCanto(0), "left")}
        {renderPlacar(noCanto(1), "right")}
      </div>

      <div
        className={`mx-auto bg-secondary/60 shadow-soft ring-1 ring-border ${estilo.moldura} ${formato === "compacto" ? "" : "w-full"}`}
        style={{ maxWidth: "calc(100dvh - 20rem)", width: formato === "compacto" ? "calc(100% + 1.5rem)" : undefined }}
      >
        <div
          className={`relative grid aspect-square w-full transition-transform duration-300 ${estilo.grelha}`}
          style={{
            gridTemplateColumns: "repeat(15, minmax(0, 1fr))",
            gridTemplateRows: "repeat(15, minmax(0, 1fr))",
            transform: `rotate(${rotacao}deg)`,
          }}
        >
          {COLORS.map((cor) => {
            const j = partida.players.findIndex((p) => p.color === cor);
            const valores = j < 0 ? null : progresso[j]!;
            return (
              <Base
                key={cor}
                cor={cor}
                formato={formato}
                rotacao={rotacao}
                naBase={valores ? valores.map((v) => v < 0) : [false, false, false, false]}
                jogaveis={cor === vez ? jogaveis : []}
                // Caminho já feito pelas quatro peças (56 casas cada).
                percentagem={
                  valores
                    ? Math.round((valores.reduce((s, v) => s + Math.max(0, v), 0) / (4 * 56)) * 100)
                    : null
                }
              />
            );
          })}
          <Percurso formato={formato} />
          {formato === "circular" ? (
            <div
              style={{ position: "absolute", left: pct(6.1), top: pct(6.1), width: pct(2.8), height: pct(2.8) }}
              className="rounded-full bg-[conic-gradient(from_45deg,var(--p2),var(--p4),var(--p3),var(--p1),var(--p2))]"
            />
          ) : (
            <Centro />
          )}
          <PecasEmJogo
            partida={partida}
            sala={sessao.sala}
            formato={formato}
            rotacao={rotacao}
            progresso={progresso}
            jogaveis={jogaveis}
            minhas={sessao.modo === "local" ? vez : (eu?.cor ?? null)}
          />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        {renderPlacar(noCanto(3), "left")}
        <Dado
          valor={sessao.sala.dado}
          lancamento={sessao.sala.lancamento}
          disabled={!posso || aRolar || aMover || partida.status !== "playing" || partida.dice !== null}
          onClick={() => agir({ tipo: "lancar" })}
        />
        {renderPlacar(noCanto(2), "right")}
      </div>

      {/* Chat ao estilo "live": as mensagens sobem e desvanecem no topo. */}
      <div
        aria-live="polite"
        className="mt-2 flex min-h-0 w-full flex-1 flex-col items-start justify-end gap-0.5 overflow-hidden px-2 py-1 [mask-image:linear-gradient(to_bottom,transparent,black_60%)]"
      >
        {visto.mensagens.map((m) => (
          <p
            key={m.id}
            className="screen-in max-w-full shrink-0 truncate rounded-full bg-card/50 px-2.5 py-0.5 text-[11px] text-foreground/90"
          >
            <span className="font-bold">{m.autor}:</span> {m.texto}
          </p>
        ))}
      </div>

      {sessao.aviso && <p className="surface mb-2 p-2 text-center text-xs">{sessao.aviso}</p>}

      {partida.status === "finished" && (
        <p className="surface mb-2 p-2 text-center font-bold">
          🏆 {partida.players.find((p) => p.id === partida.winnerId)?.name} venceu!
        </p>
      )}

      {painel && (
        <div className="surface mb-2 grid grid-cols-6 gap-2 p-2 screen-in">
          {reacoes.map((r) => (
            <button
              key={r}
              onClick={() => {
                agir({ tipo: "chat", texto: r });
                setPainel(false);
              }}
              className="btn-pop btn-ghost py-2 text-xl"
            >
              {r}
            </button>
          ))}
        </div>
      )}

      <div className="surface flex items-center gap-1.5 p-1.5">
        <button
          onClick={() => setConfirmarSaida(true)}
          aria-label="Sair da partida"
          className="btn-pop btn-ghost flex h-9 w-9 shrink-0 items-center justify-center text-lg"
        >
          🚪
        </button>
        {emRede && (
          <button
            onClick={alternarMicrofone}
            aria-label={sessao.microfone ? "Desligar microfone" : "Ligar microfone"}
            aria-pressed={sessao.microfone}
            className={`btn-pop flex h-9 w-9 shrink-0 items-center justify-center text-lg ${
              sessao.microfone ? "btn-primary" : "btn-ghost"
            }`}
          >
            {sessao.microfone ? "🎙️" : "🔇"}
          </button>
        )}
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
              {sessao.modo === "anfitriao"
                ? "Sair fecha a sala para todos. Queres sair?"
                : "Queres sair da partida?"}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmarSaida(false)}
                className="btn-pop btn-ghost flex-1 rounded-xl py-2 text-xs font-semibold"
              >
                Continuar a jogar
              </button>
              <button
                onClick={() => {
                  sair();
                  void navigate({ to: "/jogar" });
                }}
                className="btn-pop btn-primary flex-1 rounded-xl py-2 text-xs font-semibold"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
