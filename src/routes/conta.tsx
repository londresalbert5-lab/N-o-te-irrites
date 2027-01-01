import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { entrar, lerConta, registar, sairDaConta, type Conta } from "@/lib/conta";

export const Route = createFileRoute("/conta")({
  head: () => ({ meta: [{ title: "Conta — Não te Irrites" }] }),
  component: PaginaConta,
});

const campo =
  "w-full rounded-2xl border border-input bg-secondary px-4 py-3 font-semibold outline-none focus:ring-2 focus:ring-ring";

function PaginaConta() {
  const [conta, setConta] = useState<Conta | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => void lerConta().then(setConta), []);

  const enviar = async (novo: boolean) => {
    if (!email.trim() || password.length < 6) {
      setAviso("Escreve o email e uma palavra-passe com 6 ou mais caracteres.");
      return;
    }
    setOcupado(true);
    setAviso("");
    try {
      const c = await (novo ? registar : entrar)(email.trim(), password);
      if (c) {
        setConta(c);
        setPassword("");
      } else setAviso("Conta criada. Abre o teu email para confirmar e depois entra.");
    } catch (e) {
      setAviso((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Shell title="Conta" subtitle="Opcional — precisa de internet" back="/">
      {conta ? (
        <section className="surface flex flex-col gap-3 p-4">
          <p className="break-all font-bold">✅ {conta.email}</p>
          <button
            onClick={() => {
              void sairDaConta();
              setConta(null);
            }}
            className="btn-pop btn-ghost px-4 py-3 font-bold"
          >
            Sair da conta
          </button>
        </section>
      ) : (
        <form
          className="surface flex flex-col gap-3 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void enviar(false);
          }}
        >
          <input
            type="email"
            autoComplete="email"
            placeholder="Email"
            aria-label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={campo}
          />
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Palavra-passe"
            aria-label="Palavra-passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={campo}
          />
          <button disabled={ocupado} className="btn-pop btn-primary px-4 py-3 font-bold">
            Entrar
          </button>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => void enviar(true)}
            className="btn-pop btn-ghost px-4 py-3 font-bold"
          >
            Criar conta
          </button>
        </form>
      )}
      {aviso && (
        <p role="alert" className="mt-4 rounded-xl border border-border p-3 text-sm">
          {aviso}
        </p>
      )}
    </Shell>
  );
}
