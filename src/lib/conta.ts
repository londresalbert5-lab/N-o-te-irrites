/** Conta opcional (Supabase). Só é precisa para as salas online. */
import { createClient } from "@supabase/supabase-js";

// Chave pública: pode estar na app. Nunca colocar aqui a chave secreta.
export const supabase = createClient(
  "https://evtkigxfvugjfadctuon.supabase.co",
  "sb_publishable_Dt6TJ03bRnNf9o41V85KIA_QzPlyFNg",
);

export type Conta = { email: string };

const erros: Record<string, string> = {
  invalid_credentials: "Email ou palavra-passe errados.",
  user_already_exists: "Já existe uma conta com este email.",
  weak_password: "A palavra-passe é demasiado fraca (mínimo 6 caracteres).",
  email_not_confirmed: "Confirma o teu email antes de entrar.",
  over_email_send_rate_limit: "Demasiados pedidos. Tenta mais tarde.",
};

const falha = (e: { code?: string | undefined; message: string }) =>
  new Error(erros[e.code ?? ""] ?? e.message);

export async function lerConta(): Promise<Conta | null> {
  const { data } = await supabase.auth.getSession();
  const email = data.session?.user.email;
  return email ? { email } : null;
}

export async function entrar(email: string, password: string): Promise<Conta> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw falha(error);
  return { email };
}

/** Devolve null se o Supabase pedir confirmação do email. */
export async function registar(email: string, password: string): Promise<Conta | null> {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw falha(error);
  return data.session ? { email } : null;
}

export async function sairDaConta() {
  await supabase.auth.signOut({ scope: "local" });
}
