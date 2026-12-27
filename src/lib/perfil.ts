const CHAVE = "nti:foto-perfil";

/** Lê a foto de perfil guardada (data URL) ou null. Só no browser. */
export function lerFotoPerfil(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

export function guardarFotoPerfil(dataUrl: string) {
  try {
    window.localStorage.setItem(CHAVE, dataUrl);
  } catch {
    /* ignora */
  }
}

export function removerFotoPerfil() {
  try {
    window.localStorage.removeItem(CHAVE);
  } catch {
    /* ignora */
  }
}

export type Formato = "classico" | "circular" | "moderno" | "compacto";
export type Preferencias = { nome: string; pecas: string[]; formato: Formato };

const CHAVE_PREFS = "nti:preferencias";
const PADRAO: Preferencias = {
  nome: "",
  pecas: ["Peça 1", "Peça 2", "Peça 3", "Peça 4"],
  formato: "classico",
};

export function lerPreferencias(): Preferencias {
  try {
    return { ...PADRAO, ...JSON.parse(window.localStorage.getItem(CHAVE_PREFS) ?? "{}") };
  } catch {
    return PADRAO;
  }
}

export function guardarPreferencias(p: Preferencias) {
  try {
    window.localStorage.setItem(CHAVE_PREFS, JSON.stringify(p));
  } catch {
    /* ignora */
  }
}

/** Reduz a foto para poder ser enviada aos outros telemóveis. */
export async function miniatura(dataUrl: string | null): Promise<string | null> {
  if (!dataUrl) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const tela = document.createElement("canvas");
      tela.width = tela.height = 96;
      const lado = Math.min(img.width, img.height);
      tela
        .getContext("2d")!
        .drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 96, 96);
      resolve(tela.toDataURL("image/jpeg", 0.7));
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}
