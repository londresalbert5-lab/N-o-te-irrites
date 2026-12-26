import { createFileRoute, Link } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";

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
  return (
    <Shell title="Jogar" subtitle="Como queres começar?" back="/">
      <div className="flex flex-col gap-4">
        <Link
          to="/sala-espera"
          className="btn-pop btn-primary flex items-center gap-4 px-5 py-6 text-left"
        >
          <span className="text-3xl">➕</span>
          <span>
            <span className="block text-xl font-bold">CRIAR SALA</span>
            <span className="block text-sm opacity-80">Sê o anfitrião da partida</span>
          </span>
        </Link>
        <Link
          to="/encontrar-sala"
          className="btn-pop btn-accent flex items-center gap-4 px-5 py-6 text-left"
        >
          <span className="text-3xl">📶</span>
          <span>
            <span className="block text-xl font-bold">ENCONTRAR SALA</span>
            <span className="block text-sm opacity-80">Junta-te a uma sala existente</span>
          </span>
        </Link>
      </div>
    </Shell>
  );
}
