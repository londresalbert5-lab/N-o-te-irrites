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
