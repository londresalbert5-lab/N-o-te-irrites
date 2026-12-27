/** Regras da sala e da partida partilhada. Puro: só o anfitrião o executa. */
import { COLORS, createGame, moveToken, rollDice, type Color, type GameState } from "../game/engine";

export type Papel = "jogador" | "espectador";
export type Perfil = { nome: string; pecas: string[]; foto: string | null };
export type Pessoa = Perfil & { id: string; papel: Papel; pronto: boolean; cor: Color | null };
export type Msg = { id: number; autor: string; texto: string };
export type Estatistica = { ataques: number; mortes: number };

export type Sala = {
  pessoas: Pessoa[];
  partida: GameState | null;
  jogadas: number[];
  dado: number;
  lancamento: number;
  mensagens: Msg[];
  estatisticas: Partial<Record<Color, Estatistica>>;
};

export type Acao =
  | { tipo: "entrar"; perfil: Perfil; papel: Papel }
  | { tipo: "sair" }
  | { tipo: "pronto" }
  | { tipo: "papel"; alvo: string }
  | { tipo: "comecar" }
  | { tipo: "lancar" }
  | { tipo: "mover"; peca: number }
  | { tipo: "chat"; texto: string };

export const ANFITRIAO = "anfitriao";

export const salaVazia = (): Sala => ({
  pessoas: [],
  partida: null,
  jogadas: [],
  dado: 1,
  lancamento: 0,
  mensagens: [],
  estatisticas: {},
});

const corLivre = (pessoas: Pessoa[]) =>
  COLORS.find((c) => !pessoas.some((p) => p.cor === c)) ?? null;

export function comMensagem(sala: Sala, autor: string, texto: string): Sala {
  const id = (sala.mensagens.at(-1)?.id ?? 0) + 1;
  return { ...sala, mensagens: [...sala.mensagens, { id, autor, texto }].slice(-30) };
}

export const podeComecar = (sala: Sala) => {
  const jogadores = sala.pessoas.filter((p) => p.papel === "jogador");
  return !sala.partida && jogadores.length >= 2 && jogadores.every((p) => p.pronto);
};

export function iniciarPartida(sala: Sala): Sala {
  const jogadores = COLORS.flatMap((c) =>
    sala.pessoas.filter((p) => p.cor === c && p.papel === "jogador"),
  );
  const partida = createGame(jogadores.map((p) => ({ id: p.cor!, name: p.nome, color: p.cor! })));
  return { ...sala, partida, jogadas: [], estatisticas: {} };
}

/** Quem pode jogar por uma cor: o dono ou, se ele saiu, o anfitrião. */
export function controla(sala: Sala, id: string, cor: Color) {
  const dono = sala.pessoas.find((p) => p.cor === cor);
  return dono ? dono.id === id : id === ANFITRIAO;
}

/** Aplica um pedido de `de`. Pedidos inválidos deixam a sala como está. */
export function aplicar(sala: Sala, de: string, acao: Acao, sorteio = Math.random): Sala {
  const eu = sala.pessoas.find((p) => p.id === de);
  if (acao.tipo === "entrar") {
    if (eu) return sala;
    const cor = acao.papel === "jogador" && !sala.partida ? corLivre(sala.pessoas) : null;
    const nome = String(acao.perfil.nome).slice(0, 20) || "Jogador";
    const pessoa: Pessoa = {
      id: de,
      nome,
      pecas: acao.perfil.pecas.slice(0, 4).map((n) => String(n).slice(0, 14)),
      foto: acao.perfil.foto,
      papel: cor ? "jogador" : "espectador",
      pronto: false,
      cor,
    };
    return comMensagem({ ...sala, pessoas: [...sala.pessoas, pessoa] }, "Sala", `${nome} entrou.`);
  }
  if (!eu) return sala;
  const trocar = (id: string, mudanca: Partial<Pessoa>) => ({
    ...sala,
    pessoas: sala.pessoas.map((p) => (p.id === id ? { ...p, ...mudanca } : p)),
  });
  switch (acao.tipo) {
    case "sair":
      return comMensagem(
        { ...sala, pessoas: sala.pessoas.filter((p) => p.id !== de) },
        "Sala",
        sala.partida && eu.cor ? `${eu.nome} saiu. O anfitrião joga por ele.` : `${eu.nome} saiu.`,
      );
    case "pronto":
      return sala.partida || eu.papel !== "jogador" ? sala : trocar(de, { pronto: !eu.pronto });
    case "papel": {
      const alvo = sala.pessoas.find((p) => p.id === acao.alvo);
      if (de !== ANFITRIAO || sala.partida || !alvo || alvo.id === ANFITRIAO) return sala;
      if (alvo.papel === "jogador")
        return trocar(alvo.id, { papel: "espectador", cor: null, pronto: false });
      const cor = corLivre(sala.pessoas);
      return cor ? trocar(alvo.id, { papel: "jogador", cor }) : sala;
    }
    case "comecar":
      return de === ANFITRIAO && podeComecar(sala) ? iniciarPartida(sala) : sala;
    case "chat": {
      const texto = String(acao.texto).trim().slice(0, 200);
      return texto ? comMensagem(sala, eu.nome, texto) : sala;
    }
    case "lancar":
    case "mover":
      return jogar(sala, de, acao, sorteio);
  }
}

/** Lançar o dado ou mover, só para quem controla a cor da vez. */
export function jogar(
  sala: Sala,
  de: string | null,
  acao: { tipo: "lancar" } | { tipo: "mover"; peca: number },
  sorteio = Math.random,
): Sala {
  const partida = sala.partida;
  if (!partida || partida.status !== "playing") return sala;
  const atual = partida.players[partida.currentPlayer]!;
  // `null`: partida num só telemóvel, todos jogam no mesmo ecrã.
  if (de !== null && !controla(sala, de, atual.color)) return sala;
  if (acao.tipo === "lancar") {
    if (partida.dice !== null) return sala;
    const v = 1 + Math.floor(sorteio() * 6);
    const r = rollDice(partida, v);
    const nova = {
      ...sala,
      partida: r.state,
      jogadas: r.legalTokenIndexes,
      dado: v,
      lancamento: sala.lancamento + 1,
    };
    return comMensagem(
      nova,
      atual.name,
      r.legalTokenIndexes.length ? `jogou ${v}` : `jogou ${v}. ${r.state.message}`,
    );
  }
  if (!sala.jogadas.includes(acao.peca)) return sala;
  const r = moveToken(partida, acao.peca);
  let nova: Sala = { ...sala, partida: r.state, jogadas: [] };
  if (r.captured.length) {
    const estatisticas = { ...sala.estatisticas };
    const somar = (cor: Color, ataques: number, mortes: number) => {
      const e = estatisticas[cor] ?? { ataques: 0, mortes: 0 };
      estatisticas[cor] = { ataques: e.ataques + ataques, mortes: e.mortes + mortes };
    };
    somar(atual.color, r.captured.length, 0);
    r.captured.forEach((id) => somar(id as Color, 0, 1));
    nova = { ...nova, estatisticas };
  }
  return r.captured.length || r.state.status === "finished"
    ? comMensagem(nova, "Jogo", r.state.message)
    : nova;
}
