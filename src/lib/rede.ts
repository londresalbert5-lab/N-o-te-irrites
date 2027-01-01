import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

export type SalaEncontrada = { ip: string; nome: string };

export type RedePlugin = {
  hospedar(o: { nome: string }): Promise<{ ips: string[] }>;
  procurar(): Promise<{ salas: SalaEncontrada[] }>;
  ligar(o: { ip: string }): Promise<void>;
  enviar(o: { dados: string; para?: string }): Promise<void>;
  desligar(o: { id?: string }): Promise<void>;
  addListener(
    evento: "mensagem",
    f: (m: { de: string; dados: string }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(evento: "saiu", f: (m: { de: string }) => void): Promise<PluginListenerHandle>;
};

export const Rede = registerPlugin<RedePlugin>("Rede");

/** A rede local só existe na app Android. */
export const temRede = () => Capacitor.isNativePlatform();
