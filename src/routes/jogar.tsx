import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { temRede } from "@/lib/rede";
import { criarSala, entrarSala, jogarLocal, sair } from "@/lib/sessao";
import type { Papel } from "@/lib/sala";
import { guardarPreferencias, lerPreferencias } from "@/lib/perfil";

export const Route = createFileRoute("/jogar")({
  head: () => ({
    meta: [
      { title: "Jogar — Não te Irrites" },
      { name: "description", content: "Cria uma sala nova ou encontra uma sala perto de ti." },
      { property: "og:title", content: "Jogar — Não te Irrites" },
      { property: "og:description", content: "Cria uma sala nova ou encontra uma sala perto de ti." },
    ],
  }),
  component: Jogar,
});

function Jogar() {
  const navigate = useNavigate();
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  // Voltar a este ecrã termina a sala ou partida anterior.
  useEffect(() => {
    sair();
    setNome(lerPreferencias().nome);
  }, []);

  const mudarNome = (n: string) => {
    setNome(n);
    guardarPreferencias({ ...lerPreferencias(), nome: n });
  };

  const criar = async () => {
    if (!temRede()) return setErro("Criar sala só funciona na app Android.");
    try {
      await criarSala();
      await navigate({ to: "/sala-espera" });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível criar a sala.");
    }
  };

  const online = async (ligar: () => Promise<void>) => {
    setErro(null);
    setOcupado(true);
    try {
      await ligar();
      await navigate({ to: "/sala-espera" });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível ligar.");
    } finally {
      setOcupado(false);
    }
  };
  const entrarComCodigo = (papel: Papel) => online(() => entrarSala(codigo, papel, true));

  return (
    <Shell title="Jogar" subtitle="Como queres começar?" back="/">
      <div className="flex flex-col gap-4">
        <label className="surface flex flex-col gap-2 p-4 text-sm font-bold">
          O teu nome
          <input
            value={nome}
            maxLength={20}
            onChange={(e) => mudarNome(e.target.value)}
            placeholder="Jogador"
            className="w-full rounded-2xl border border-input bg-secondary px-4 py-3 text-base outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <button onClick={criar} className="btn-pop btn-primary flex items-center gap-4 px-5 py-6 text-left">
          <span className="text-3xl">➕</span>
          <span>
            <span className="block text-xl font-bold">CRIAR SALA</span>
            <span className="block text-sm opacity-80">Liga o hotspot e sê o anfitrião</span>
          </span>
        </button>
        <Link to="/encontrar-sala" className="btn-pop btn-accent flex items-center gap-4 px-5 py-6 text-left">
          <span className="text-3xl">📶</span>
          <span>
            <span className="block text-xl font-bold">ENCONTRAR SALA</span>
            <span className="block text-sm opacity-80">Liga-te primeiro ao hotspot do anfitrião</span>
          </span>
        </Link>
        <section className="surface flex flex-col gap-3 p-4">
          <h2 className="text-lg font-bold">🌍 Jogar online</h2>
          <button
            disabled={ocupado}
            onClick={() => online(() => criarSala(true))}
            className="btn-pop btn-primary py-4 font-bold"
          >
            Criar sala online
          </button>
          <input
            value={codigo}
            maxLength={6}
            autoCapitalize="characters"
            aria-label="Código da sala"
            placeholder="Código da sala"
            onChange={(e) => setCodigo(e.target.value.toUpperCase().trim())}
            className="w-full rounded-2xl border border-input bg-secondary px-4 py-3 text-center text-xl font-bold tracking-widest outline-none focus:ring-2 focus:ring-ring"
          />
          {codigo.length === 6 && (
            <div className="flex gap-2">
              <button
                disabled={ocupado}
                onClick={() => entrarComCodigo("jogador")}
                className="btn-pop btn-primary flex-1 py-3 font-bold"
              >
                🎮 Jogar
              </button>
              <button
                disabled={ocupado}
                onClick={() => entrarComCodigo("espectador")}
                className="btn-pop btn-accent flex-1 py-3 font-bold"
              >
                👀 Assistir
              </button>
            </div>
          )}
        </section>
        <button
          onClick={async () => {
            await jogarLocal();
            await navigate({ to: "/tabuleiro" });
          }}
          className="btn-pop btn-ghost px-5 py-4 font-bold"
        >
          📱 Jogar neste telemóvel
        </button>
        {erro && <p className="surface p-3 text-center text-sm">{erro}</p>}
      </div>
    </Shell>
  );
}
