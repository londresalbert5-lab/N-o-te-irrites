import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { Rede, temRede, type SalaEncontrada } from "@/lib/rede";
import { entrarSala } from "@/lib/sessao";
import type { Papel } from "@/lib/sala";

export const Route = createFileRoute("/encontrar-sala")({
  head: () => ({
    meta: [
      { title: "Encontrar sala — Não te Irrites" },
      { name: "description", content: "Vê as salas disponíveis e entra como jogador ou espectador." },
      { property: "og:title", content: "Encontrar sala — Não te Irrites" },
      {
        property: "og:description",
        content: "Vê as salas disponíveis e entra como jogador ou espectador.",
      },
    ],
  }),
  component: EncontrarSala,
});

function EncontrarSala() {
  const navigate = useNavigate();
  const [salas, setSalas] = useState<SalaEncontrada[]>([]);
  const [aProcurar, setAProcurar] = useState(false);
  const [ip, setIp] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const procurar = useCallback(async () => {
    if (!temRede()) return setErro("Só funciona na app Android.");
    setAProcurar(true);
    setErro(null);
    try {
      setSalas((await Rede.procurar()).salas);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha na procura.");
    }
    setAProcurar(false);
  }, []);

  useEffect(() => {
    void procurar();
  }, [procurar]);

  const entrar = async (destino: string, papel: Papel) => {
    setErro(null);
    try {
      await entrarSala(destino, papel);
      await navigate({ to: "/sala-espera" });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível entrar.");
    }
  };

  const botoes = (destino: string) => (
    <div className="mt-2 flex gap-2">
      <button onClick={() => entrar(destino, "jogador")} className="btn-pop btn-primary flex-1 py-3 font-bold">
        🎮 Jogar
      </button>
      <button onClick={() => entrar(destino, "espectador")} className="btn-pop btn-accent flex-1 py-3 font-bold">
        👀 Assistir
      </button>
    </div>
  );

  return (
    <Shell title="Encontrar sala" subtitle="Salas na mesma rede" back="/jogar">
      <ul className="flex flex-col gap-3">
        {salas.map((s) => (
          <li key={s.ip} className="surface p-4">
            <p className="font-bold">🎮 Sala de {s.nome}</p>
            {botoes(s.ip)}
          </li>
        ))}
      </ul>
      {!salas.length && (
        <p className="surface p-4 text-center text-sm">
          {aProcurar ? "A procurar…" : "Nenhuma sala encontrada. Confirma que estás no hotspot do anfitrião."}
        </p>
      )}
      <button onClick={procurar} disabled={aProcurar} className="btn-pop btn-ghost mt-3 py-3 font-bold">
        🔄 Procurar de novo
      </button>
      <div className="surface mt-4 p-4">
        <p className="mb-2 text-sm font-bold">Ou escreve o endereço que o anfitrião vê</p>
        <input
          value={ip}
          inputMode="decimal"
          onChange={(e) => setIp(e.target.value.replace(",", ".").trim())}
          placeholder="192.168.43.1"
          className="w-full rounded-2xl border border-input bg-secondary px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
        />
        {ip && botoes(ip)}
      </div>
      {erro && <p className="surface mt-3 p-3 text-center text-sm">{erro}</p>}
    </Shell>
  );
}
