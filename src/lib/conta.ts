/** Conta opcional (Supabase Auth). O jogo continua a funcionar sem internet. */
const URL_BASE = "https://evtkigxfvugjfadctuon.supabase.co";
// Chave pública: pode estar na app. Nunca colocar aqui a chave secreta.
const CHAVE_PUBLICA = "sb_publishable_Dt6TJ03bRnNf9o41V85KIA_QzPlyFNg";
const GUARDADA = "nti:conta";

export type Conta = { email: string; access_token: string; refresh_token: string };

type Resposta = {
  access_token?: string;
  refresh_token?: string;
  user?: { email?: string };
  error_code?: string;
  msg?: string;
};

const erros: Record<string, string> = {
  invalid_credentials: "Email ou palavra-passe errados.",
  user_already_exists: "Já existe uma conta com este email.",
  weak_password: "A palavra-passe é demasiado fraca (mínimo 6 caracteres).",
  email_not_confirmed: "Confirma o teu email antes de entrar.",
  over_email_send_rate_limit: "Demasiados pedidos. Tenta mais tarde.",
};

async function pedir(caminho: string, corpo: object): Promise<Resposta> {
  let r: Response;
  try {
    r = await fetch(`${URL_BASE}/auth/v1/${caminho}`, {
      method: "POST",
      headers: { apikey: CHAVE_PUBLICA, "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
  } catch {
    throw new Error("Sem ligação à internet.");
  }
  const dados = (await r.json().catch(() => ({}))) as Resposta;
  if (!r.ok) {
    throw new Error(erros[dados.error_code ?? ""] ?? dados.msg ?? "Não foi possível concluir.");
  }
  return dados;
}

function guardar(d: Resposta, email: string): Conta {
  const conta = {
    email: d.user?.email ?? email,
    access_token: d.access_token!,
    refresh_token: d.refresh_token!,
  };
  window.localStorage.setItem(GUARDADA, JSON.stringify(conta));
  return conta;
}

export function lerConta(): Conta | null {
  try {
    return JSON.parse(window.localStorage.getItem(GUARDADA) ?? "null");
  } catch {
    return null;
  }
}

export async function entrar(email: string, password: string): Promise<Conta> {
  return guardar(await pedir("token?grant_type=password", { email, password }), email);
}

/** Devolve null se o Supabase pedir confirmação do email. */
export async function registar(email: string, password: string): Promise<Conta | null> {
  const d = await pedir("signup", { email, password });
  return d.access_token ? guardar(d, email) : null;
}

export function sairDaConta() {
  window.localStorage.removeItem(GUARDADA);
}
