import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Não te Irrites — Jogo de tabuleiro social" },
      {
        name: "description",
        content:
          "Não te Irrites: jogo de tabuleiro divertido inspirado no Ludo, com salas, espectadores e reações.",
      },
      { property: "og:title", content: "Não te Irrites — Jogo de tabuleiro social" },
      {
        property: "og:description",
        content: "Cria salas, junta os amigos e joga sem te irritares.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center px-6 py-10 screen-in">
      <Link
        to="/definicoes"
        aria-label="Definições"
        className="absolute left-5 top-6 text-2xl text-foreground/80 transition-opacity hover:opacity-100 active:scale-95"
      >
        ⚙️
      </Link>

      <div className="mb-2 text-6xl wiggle" aria-hidden>
        🎲
      </div>
      <h1 className="text-center text-[2.75rem] font-bold leading-[1.05]">
        NÃO TE
        <br />
        IRRITES <span className="text-3xl">😂</span>
      </h1>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Quatro peças, muita sorte e zero paciência.
      </p>

      <nav className="mt-10 flex w-full flex-col gap-4">
        <Link to="/jogar" className="btn-pop btn-primary px-6 py-5 text-center text-xl font-bold">
          🎮 JOGAR
        </Link>
        <Link
          to="/como-jogar"
          className="btn-pop btn-ghost px-6 py-5 text-center text-xl font-bold"
        >
          ❓ COMO JOGAR
        </Link>
        <Link to="/conta" className="btn-pop btn-ghost px-6 py-4 text-center text-lg font-bold">
          👤 CONTA
        </Link>
      </nav>

    </main>
  );
}
