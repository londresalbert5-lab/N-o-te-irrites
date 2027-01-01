/** Estado da sessão neste telemóvel. O anfitrião manda; os convidados só pedem. */
import { useSyncExternalStore } from "react";
import { COLORS, createGame } from "@/game/engine";
import { Rede, type RedePlugin } from "./rede";
import { RedeOnline } from "./rede-online";
import { lerFotoPerfil, lerPreferencias, miniatura } from "./perfil";
import {
  ANFITRIAO,
  aplicar,
  comMensagem,
  jogar,
  salaVazia,
  type Acao,
  type Papel,
  type Perfil,
  type Sala,
} from "./sala";
import { criarVoz, type Sinal } from "./voz";

export type Sessao = {
  modo: "nenhum" | "local" | "anfitriao" | "convidado";
  meuId: string;
  sala: Sala;
  ips: string[];
  /** Sala pela internet: `ips` guarda o código. */
  online: boolean;
  aviso: string | null;
  microfone: boolean;
  silenciados: Record<string, boolean>;
};

const inicial: Sessao = {
  modo: "nenhum",
  meuId: "",
  sala: salaVazia(),
  ips: [],
  online: false,
  aviso: null,
  microfone: true,
  silenciados: {},
};

type Pacote =
  | { t: "acao"; acao: Acao }
  | { t: "bemvindo"; id: string; sala: Sala }
  | { t: "estado"; sala: Sala }
  | { t: "voz"; para: string; de?: string; sinal: Sinal }
  | { t: "vibrar"; para?: string }
  | { t: "fim"; motivo: string };

let sessao = inicial;
let voz: ReturnType<typeof criarVoz> | null = null;
const aOuvir = new Set<RedePlugin>();
let rede: RedePlugin = Rede;
let meuPerfil: Perfil | null = null;
let meuPapel: Papel = "jogador";
const ouvintes = new Set<() => void>();

function mudar(m: Partial<Sessao>) {
  sessao = { ...sessao, ...m };
  ouvintes.forEach((f) => f());
}

export function useSessao() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => sessao,
    () => inicial,
  );
}

let avisoTimer: ReturnType<typeof setTimeout> | undefined;
export function avisar(aviso: string) {
  clearTimeout(avisoTimer);
  mudar({ aviso });
  avisoTimer = setTimeout(() => mudar({ aviso: null }), 3500);
}

const enviar = (p: Pacote, para?: string) =>
  void rede.enviar({ dados: JSON.stringify(p), ...(para ? { para } : {}) });

function ligarVoz() {
  voz = criarVoz(
    sessao.meuId,
    sessao.online,
    (para, sinal) => {
      if (sessao.modo === "anfitriao") enviar({ t: "voz", para, de: ANFITRIAO, sinal }, para);
      else enviar({ t: "voz", para, sinal });
    },
    avisar,
  );
  voz.microfone(sessao.microfone);
}

/** O anfitrião guarda o novo estado e envia-o a todos. */
function publicar(sala: Sala) {
  if (sala === sessao.sala) return;
  mudar({ sala });
  enviar({ t: "estado", sala });
  voz?.participantes(sala.pessoas.map((p) => p.id));
}

function receber(de: string, p: Pacote) {
  if (sessao.modo === "anfitriao") {
    if (p.t === "acao") {
      const nova = aplicar(sessao.sala, de, p.acao);
      if (p.acao.tipo === "entrar") enviar({ t: "bemvindo", id: de, sala: nova }, de);
      publicar(nova);
    } else if (p.t === "voz") {
      if (p.para === ANFITRIAO) voz?.receber(de, p.sinal);
      else enviar({ ...p, de }, p.para);
    } else if (p.t === "vibrar" && p.para) {
      if (p.para === ANFITRIAO) navigator.vibrate?.(500);
      else enviar({ t: "vibrar" }, p.para);
    }
  } else if (sessao.modo === "convidado") {
    if (p.t === "bemvindo") {
      mudar({ meuId: p.id, sala: p.sala });
      ligarVoz();
      voz!.participantes(p.sala.pessoas.map((x) => x.id));
    } else if (p.t === "estado") {
      mudar({ sala: p.sala });
      voz?.participantes(p.sala.pessoas.map((x) => x.id));
    } else if (p.t === "voz" && p.de) voz?.receber(p.de, p.sinal);
    else if (p.t === "vibrar") navigator.vibrate?.(500);
    else if (p.t === "fim") terminar(p.motivo);
  }
}

async function ouvir(online: boolean) {
  rede = online ? RedeOnline : Rede;
  if (aOuvir.has(rede)) return;
  aOuvir.add(rede);
  await rede.addListener("mensagem", ({ de, dados }) => {
    try {
      receber(de, JSON.parse(dados) as Pacote);
    } catch (e) {
      console.error(e);
    }
  });
  await rede.addListener("saiu", ({ de }) => {
    if (sessao.modo === "anfitriao") publicar(aplicar(sessao.sala, de, { tipo: "sair" }));
    else if (sessao.modo === "convidado") terminar("A ligação ao anfitrião caiu.");
  });
}

function terminar(motivo?: string) {
  voz?.fechar();
  voz = null;
  if (sessao.modo === "anfitriao" || sessao.modo === "convidado") void rede.desligar({});
  mudar({ ...inicial, aviso: null });
  if (motivo) avisar(motivo);
}

export const sair = () => {
  if (sessao.modo !== "nenhum") terminar();
};

async function lerPerfil(): Promise<Perfil> {
  const p = lerPreferencias();
  return { nome: p.nome.trim() || "Jogador", pecas: p.pecas, foto: await miniatura(lerFotoPerfil()) };
}

export async function criarSala(online = false) {
  terminar();
  await ouvir(online);
  meuPerfil = await lerPerfil();
  const { ips } = await rede.hospedar({ nome: meuPerfil.nome });
  const sala = aplicar(salaVazia(), ANFITRIAO, {
    tipo: "entrar",
    perfil: meuPerfil,
    papel: "jogador",
  });
  mudar({ modo: "anfitriao", meuId: ANFITRIAO, sala, ips, online });
  ligarVoz();
}

export async function entrarSala(ip: string, papel: Papel, online = false) {
  terminar();
  await ouvir(online);
  meuPerfil = await lerPerfil();
  meuPapel = papel;
  await rede.ligar({ ip });
  mudar({ modo: "convidado", sala: salaVazia(), online });
  enviar({ t: "acao", acao: { tipo: "entrar", perfil: meuPerfil, papel: meuPapel } });
}

/** Partida num só telemóvel, passado de mão em mão. */
export async function jogarLocal() {
  terminar();
  const eu = await lerPerfil();
  const nomes = { verde: eu.nome, vermelho: "Vermelho", azul: "Azul", amarelo: "Amarelo" };
  const partida = createGame(COLORS.map((c) => ({ id: c, name: nomes[c], color: c })));
  const pessoa = { ...eu, id: "local", papel: "jogador", pronto: true, cor: "verde" } as const;
  mudar({ modo: "local", meuId: "local", sala: { ...salaVazia(), pessoas: [pessoa], partida } });
}

export function agir(acao: Acao) {
  if (sessao.modo === "convidado") enviar({ t: "acao", acao });
  else if (sessao.modo === "anfitriao") publicar(aplicar(sessao.sala, ANFITRIAO, acao));
  else if (sessao.modo === "local") {
    if (acao.tipo === "lancar" || acao.tipo === "mover")
      mudar({ sala: jogar(sessao.sala, null, acao) });
    else if (acao.tipo === "chat" && acao.texto.trim())
      mudar({ sala: comMensagem(sessao.sala, sessao.sala.pessoas[0]!.nome, acao.texto.trim()) });
  }
}

/** Só o anfitrião: tira alguém da sala. */
export function remover(id: string) {
  if (sessao.modo !== "anfitriao" || id === ANFITRIAO) return;
  enviar({ t: "fim", motivo: "O anfitrião removeu-te da sala." }, id);
  publicar(aplicar(sessao.sala, id, { tipo: "sair" }));
  setTimeout(() => void rede.desligar({ id }), 500);
}

export function vibrar(id: string) {
  enviar({ t: "vibrar", para: id }, sessao.modo === "anfitriao" ? id : undefined);
}

export function alternarMicrofone() {
  voz?.microfone(!sessao.microfone);
  mudar({ microfone: !sessao.microfone });
}

export function alternarSilencio(id: string) {
  const sim = !sessao.silenciados[id];
  voz?.silenciar(id, sim);
  mudar({ silenciados: { ...sessao.silenciados, [id]: sim } });
}
