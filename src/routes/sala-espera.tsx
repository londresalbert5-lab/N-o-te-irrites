import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import {
  agir,
  alternarMicrofone,
  alternarSilencio,
  remover,
  useSessao,
  vibrar,
} from "@/lib/sessao";
import { ANFITRIAO, podeComecar, type Pessoa } from "@/lib/sala";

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
  component: SalaEspera,
});

const FUNDO = { verde: "bg-p3", vermelho: "bg-p1", azul: "bg-p2", amarelo: "bg-p4" };

function SalaEspera() {
  const navigate = useNavigate();
  const sessao = useSessao();
  const { sala, meuId, modo } = sessao;
  const [contagem, setContagem] = useState<number | null>(null);
  const souAnfitriao = modo === "anfitriao";
  const jogadores = sala.pessoas.filter((p) => p.papel === "jogador");
  const espectadores = sala.pessoas.filter((p) => p.papel === "espectador");
  const eu = sala.pessoas.find((p) => p.id === meuId);
  const pronta = podeComecar(sala);

  useEffect(() => {
    if (modo === "nenhum") void navigate({ to: "/jogar" });
    else if (sala.partida) void navigate({ to: "/tabuleiro" });
  }, [modo, sala.partida, navigate]);

  useEffect(() => setContagem(pronta ? 3 : null), [pronta]);
  useEffect(() => {
    if (contagem === null) return;
    if (contagem === 0) {
      if (souAnfitriao) agir({ tipo: "comecar" });
      return;
    }
    const t = setTimeout(() => setContagem(contagem - 1), 1000);
    return () => clearTimeout(t);
  }, [contagem, souAnfitriao]);

  const linha = (p: Pessoa) => (
    <li key={p.id} className="rounded-2xl bg-secondary px-3 py-3">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full ${p.cor ? FUNDO[p.cor] : "bg-muted"}`}
        >
          {p.foto ? <img src={p.foto} alt="" className="h-full w-full object-cover" /> : null}
        </span>
        <p className="min-w-0 truncate font-semibold">
          {p.nome} {p.id === meuId && <span className="text-xs text-muted-foreground">(tu)</span>}
          {p.id === ANFITRIAO && " 👑"}
        </p>
        <div className="ml-auto flex items-center gap-2">
          {p.id !== meuId && (
            <>
              <button
                onClick={() => alternarSilencio(p.id)}
                aria-label={`Silenciar ${p.nome}`}
                className="btn-pop btn-ghost h-8 w-8 text-sm"
              >
                {sessao.silenciados[p.id] ? "🔇" : "🔊"}
              </button>
              <button
                onClick={() => vibrar(p.id)}
                aria-label={`Vibrar ${p.nome}`}
                className="btn-pop btn-ghost h-8 w-8 text-sm"
              >
                📳
              </button>
            </>
          )}
          {p.papel === "jogador" && (
            <span className="rounded-full bg-muted px-2 py-1 text-xs font-bold">
              {p.pronto ? "PRONTO ✓" : "…"}
            </span>
          )}
        </div>
      </div>
      {souAnfitriao && p.id !== ANFITRIAO && (
        <div className="mt-2 flex gap-2">
          <button onClick={() => agir({ tipo: "papel", alvo: p.id })} className="btn-pop btn-ghost px-3 py-2 text-xs font-bold">
            {p.papel === "jogador" ? "👀 Tornar espectador" : "🎮 Tornar jogador"}
          </button>
          <button onClick={() => remover(p.id)} className="btn-pop btn-ghost px-3 py-2 text-xs font-bold text-destructive">
            ✕ Remover
          </button>
        </div>
      )}
    </li>
  );

  const anfitriao = sala.pessoas.find((p) => p.id === ANFITRIAO);
  return (
    <Shell title="Sala de espera" subtitle={anfitriao ? `Sala de ${anfitriao.nome} 👑` : "A entrar…"} back="/jogar">
      {souAnfitriao && (
        <p className="surface mb-4 p-3 text-center text-sm">
          {sessao.online ? "Código da sala: " : "Endereço da sala: "}
          <b className={sessao.online ? "select-all text-2xl tracking-widest" : ""}>
            {sessao.ips.join(" ou ") || "liga o hotspot e cria a sala de novo"}
          </b>
        </p>
      )}
      <section className="surface mb-4 p-4">
        <h2 className="mb-3 text-lg font-bold">Jogadores {jogadores.length}/4</h2>
        <ul className="flex flex-col gap-2">{jogadores.map(linha)}</ul>
        {jogadores.length < 2 && (
          <p className="mt-2 text-sm text-muted-foreground">São precisos pelo menos 2 jogadores.</p>
        )}
      </section>
      {espectadores.length > 0 && (
        <section className="surface mb-4 p-4">
          <h2 className="mb-3 text-lg font-bold">Espectadores {espectadores.length}</h2>
          <ul className="flex flex-col gap-2">{espectadores.map(linha)}</ul>
        </section>
      )}
      {sessao.aviso && <p className="surface mb-3 p-3 text-center text-sm">{sessao.aviso}</p>}
      {contagem !== null && (
        <p className="mb-3 rounded-2xl bg-primary/20 p-4 text-center text-lg font-bold">
          Todos prontos! A começar em {contagem}…
        </p>
      )}
      <button onClick={alternarMicrofone} className="btn-pop btn-ghost mb-3 py-3 font-bold">
        {sessao.microfone ? "🎙️ Microfone ligado" : "🔇 Microfone desligado"}
      </button>
      {eu?.papel === "jogador" && (
        <button
          onClick={() => agir({ tipo: "pronto" })}
          className={`btn-pop px-6 py-5 text-xl font-bold ${eu.pronto ? "btn-ghost" : "btn-primary"}`}
        >
          {eu.pronto ? "PRONTO ✓" : "PRONTO"}
        </button>
      )}
    </Shell>
  );
}
