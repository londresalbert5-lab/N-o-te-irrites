/** Salas pela internet (Supabase Realtime), com a mesma interface da rede local. */
import type { RealtimeChannel } from "@supabase/supabase-js";
import { lerConta, supabase } from "./conta";
import type { RedePlugin } from "./rede";
import { ANFITRIAO } from "./sala";

type Envelope = { de: string; para?: string; dados: string };
type Ouvinte = (m: { de: string; dados: string }) => void;

const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ouvintes: Record<"mensagem" | "saiu", Set<Ouvinte>> = { mensagem: new Set(), saiu: new Set() };
let canal: RealtimeChannel | null = null;
let eu = "";

const aleatorio = (n: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => LETRAS[b % LETRAS.length]).join("");

async function fechar() {
  const antigo = canal;
  canal = null;
  if (antigo) await supabase.removeChannel(antigo);
}

/** Entra no canal da sala. Um convidado só fica ligado se o anfitrião lá estiver. */
async function abrir(codigo: string, id: string) {
  if (!(await lerConta())) throw new Error("Entra primeiro na tua conta (botão CONTA).");
  await fechar();
  await supabase.realtime.setAuth();
  eu = id;
  const c = supabase.channel(`sala:${codigo}`, {
    config: { private: true, presence: { key: id } },
  });
  canal = c;
  await new Promise<void>((resolve, reject) => {
    const prazo = setTimeout(() => {
      void fechar();
      reject(new Error(id === ANFITRIAO ? "Sem ligação à internet." : "Sala não encontrada."));
    }, 10000);
    const pronto = () => {
      clearTimeout(prazo);
      resolve();
    };
    c.on("broadcast", { event: "m" }, ({ payload }) => {
      const m = payload as Envelope;
      if (canal !== c || (m.para && m.para !== eu)) return;
      // Os convidados só obedecem ao anfitrião; o anfitrião só ouve o que é para ele.
      if (eu === ANFITRIAO ? m.para !== ANFITRIAO : m.de !== ANFITRIAO) return;
      ouvintes.mensagem.forEach((f) => f({ de: m.de, dados: m.dados }));
    })
      .on("presence", { event: "sync" }, () => {
        if (id !== ANFITRIAO && c.presenceState()[ANFITRIAO]) pronto();
      })
      .on("presence", { event: "leave" }, ({ key }) => {
        if (canal !== c || c.presenceState()[key]) return;
        if (eu === ANFITRIAO || key === ANFITRIAO) {
          ouvintes.saiu.forEach((f) => f({ de: key, dados: "" }));
        }
      })
      .subscribe((estado) => {
        if (estado !== "SUBSCRIBED") return;
        void c.track({ id }).then(() => {
          if (id === ANFITRIAO) pronto();
        });
      });
  });
}

export const RedeOnline: RedePlugin = {
  /** No modo online, o "endereço" é o código da sala. */
  async hospedar() {
    const codigo = aleatorio(6);
    await abrir(codigo, ANFITRIAO);
    return { ips: [codigo] };
  },
  async procurar() {
    return { salas: [] };
  },
  async ligar({ ip }) {
    await abrir(ip.trim().toUpperCase(), `c-${aleatorio(8)}`);
  },
  async enviar({ dados, para }) {
    const destino = para ?? (eu === ANFITRIAO ? undefined : ANFITRIAO);
    const payload: Envelope = { de: eu, dados, ...(destino ? { para: destino } : {}) };
    await canal?.send({ type: "broadcast", event: "m", payload });
  },
  async desligar({ id }) {
    // Um convidado removido sai sozinho ao receber a mensagem "fim".
    if (!id) await fechar();
  },
  async addListener(evento: "mensagem" | "saiu", f: Ouvinte) {
    ouvintes[evento].add(f);
    return { remove: async () => void ouvintes[evento].delete(f) };
  },
};
