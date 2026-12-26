import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";

export const Route = createFileRoute("/como-jogar")({
  head: () => ({ meta: [{ title: "Como jogar — Não te Irrites" }, { name: "description", content: "Regras completas do Não te Irrites." }] }),
  component: ComoJogar,
});
const regras = [
  ["Preparação", "Cada jogador escolhe uma cor e começa com quatro peças na base. A partida aceita de 2 a 4 jogadores."],
  ["Sair da base", "É necessário obter 6 para colocar uma peça na casa inicial da sua cor. Se tiver peças na base e sair 6, pode escolher entre tirar uma peça ou mover uma peça que já esteja no percurso."],
  ["Movimento", "Depois de escolher uma peça, avance exactamente o número indicado pelo dado, no sentido horário. Não pode ultrapassar a casa final: é necessário obter o número exacto para chegar à meta."],
  ["Jogar novamente", "Quem obtém 6 joga novamente. Capturar uma peça adversária também concede uma jogada extra. Três resultados 6 consecutivos fazem perder a vez e anulam a terceira jogada."],
  ["Capturas", "Ao terminar o movimento numa casa ocupada por uma peça adversária, essa peça regressa à sua base. Não há captura nas casas seguras."],
  ["Casas seguras", "As casas de saída e as casas assinaladas com estrela são seguras. Peças adversárias nessas casas não podem ser capturadas."],
  ["Corredor final", "Depois de completar uma volta, cada peça entra no corredor final da sua cor. Só pode entrar na meta com uma contagem exacta."],
  ["Vitória", "Vence o primeiro jogador que levar as quatro peças à meta. A partida termina imediatamente."],
  ["Sem jogadas possíveis", "Se o resultado do dado não permitir mover nenhuma peça, a vez passa ao próximo jogador, excepto quando saiu 6: nesse caso, o jogador mantém a vez e pode lançar novamente."],
];
function ComoJogar() { return <Shell title="Como jogar" subtitle="Regras da partida" back="/"><ol className="flex flex-col gap-3">{regras.map(([t,d],i)=><li key={t} className="surface flex items-start gap-3 p-4"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold">{i+1}</span><div><h2 className="font-bold">{t}</h2><p className="text-sm text-muted-foreground">{d}</p></div></li>)}</ol><p className="mt-4 rounded-xl border border-border p-3 text-xs text-muted-foreground">Regulamento inicial da V1. As regras serão usadas pelo motor do jogo e validadas nos testes automatizados.</p></Shell>; }
