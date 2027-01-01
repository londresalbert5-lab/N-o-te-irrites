/** Voz por WebRTC. Na rede local não usa servidores; online usa um STUN público. */
export type Sinal = { sdp?: RTCSessionDescriptionInit; ice?: RTCIceCandidateInit };

type Par = { pc: RTCPeerConnection; audio: HTMLAudioElement; espera: RTCIceCandidateInit[] };

export function criarVoz(
  meuId: string,
  online: boolean,
  enviar: (para: string, sinal: Sinal) => void,
  aoFalhar: (erro: string) => void,
) {
  const pares = new Map<string, Par>();
  const silenciados = new Set<string>();
  let microfoneLigado = true;
  let fechada = false;
  let fluxo: MediaStream | null = null;

  // O microfone fica activo logo à entrada.
  let fila: Promise<unknown> = navigator.mediaDevices
    .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    .then((s) => {
      if (fechada) return s.getTracks().forEach((t) => t.stop());
      fluxo = s;
      s.getAudioTracks().forEach((t) => (t.enabled = microfoneLigado));
    })
    .catch(() => aoFalhar("Sem acesso ao microfone. Autoriza-o nas definições do Android."));

  /** Os sinais são tratados um de cada vez, por ordem de chegada. */
  const depois = (f: () => unknown) => {
    fila = fila.then(() => (fechada ? undefined : f())).catch(() => {});
  };

  function par(id: string): Par {
    let p = pares.get(id);
    if (p) return p;
    const pc = new RTCPeerConnection({
      iceServers: online ? [{ urls: "stun:stun.l.google.com:19302" }] : [],
    });
    const audio = new Audio();
    audio.autoplay = true;
    audio.muted = silenciados.has(id);
    p = { pc, audio, espera: [] };
    pares.set(id, p);
    if (fluxo) fluxo.getTracks().forEach((t) => pc.addTrack(t, fluxo!));
    else pc.addTransceiver("audio", { direction: "recvonly" });
    pc.onicecandidate = (e) => e.candidate && enviar(id, { ice: e.candidate.toJSON() });
    pc.ontrack = (e) => {
      audio.srcObject = e.streams[0] ?? new MediaStream([e.track]);
      void audio.play().catch(() => {});
    };
    return p;
  }

  function retirar(id: string) {
    const p = pares.get(id);
    if (!p) return;
    p.pc.close();
    p.audio.srcObject = null;
    pares.delete(id);
  }

  return {
    /** Liga a quem chegou e desliga de quem saiu. */
    participantes(ids: string[]) {
      depois(async () => {
        [...pares.keys()].filter((id) => !ids.includes(id)).forEach(retirar);
        for (const id of ids) {
          // Só um dos dois lados faz a oferta.
          if (id === meuId || pares.has(id) || meuId > id) continue;
          const { pc } = par(id);
          await pc.setLocalDescription(await pc.createOffer());
          enviar(id, { sdp: pc.localDescription!.toJSON() });
        }
      });
    },
    receber(de: string, sinal: Sinal) {
      depois(async () => {
        const p = par(de);
        if (sinal.sdp) {
          await p.pc.setRemoteDescription(sinal.sdp);
          if (sinal.sdp.type === "offer") {
            await p.pc.setLocalDescription(await p.pc.createAnswer());
            enviar(de, { sdp: p.pc.localDescription!.toJSON() });
          }
          for (const c of p.espera.splice(0)) await p.pc.addIceCandidate(c);
        } else if (sinal.ice) {
          if (p.pc.remoteDescription) await p.pc.addIceCandidate(sinal.ice);
          else p.espera.push(sinal.ice);
        }
      });
    },
    microfone(ligado: boolean) {
      microfoneLigado = ligado;
      fluxo?.getAudioTracks().forEach((t) => (t.enabled = ligado));
    },
    silenciar(id: string, sim: boolean) {
      if (sim) silenciados.add(id);
      else silenciados.delete(id);
      const p = pares.get(id);
      if (p) p.audio.muted = sim;
    },
    fechar() {
      fechada = true;
      [...pares.keys()].forEach(retirar);
      fluxo?.getTracks().forEach((t) => t.stop());
    },
  };
}
