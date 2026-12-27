package ao.naoteirrites.app;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

/** Rede local por TCP (mensagens de uma linha) com descoberta de salas por UDP. */
@CapacitorPlugin(name = "Rede")
public class RedePlugin extends Plugin {
    private static final int PORTA = 47800;
    private static final int PORTA_PROCURA = 47801;
    private static final String PERGUNTA = "NTI?";
    private static final int MAX_LINHA = 200_000;

    private final class Ligacao {
        final String id;
        final Socket socket;
        final ExecutorService saida = Executors.newSingleThreadExecutor();

        Ligacao(String id, Socket socket) {
            this.id = id;
            this.socket = socket;
        }

        void enviar(String linha) {
            if (saida.isShutdown()) return;
            saida.execute(() -> {
                try {
                    OutputStream o = socket.getOutputStream();
                    o.write((linha + "\n").getBytes(StandardCharsets.UTF_8));
                    o.flush();
                } catch (IOException e) {
                    fecharSocket();
                }
            });
        }

        void fecharSocket() {
            try { socket.close(); } catch (IOException ignorado) { }
        }

        /** Lê até a ligação cair. */
        void ler() {
            try {
                BufferedReader r = new BufferedReader(
                    new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
                StringBuilder linha = new StringBuilder();
                int c;
                while ((c = r.read()) != -1) {
                    if (c == '\n') {
                        JSObject m = new JSObject();
                        m.put("de", id);
                        m.put("dados", linha.toString());
                        notifyListeners("mensagem", m);
                        linha.setLength(0);
                    } else if (linha.length() < MAX_LINHA) {
                        linha.append((char) c);
                    } else {
                        break;
                    }
                }
            } catch (IOException ignorado) {
            } finally {
                fecharSocket();
                saida.shutdown();
                if (ligacoes.remove(id, this)) {
                    JSObject m = new JSObject();
                    m.put("de", id);
                    notifyListeners("saiu", m);
                }
            }
        }
    }

    private final Map<String, Ligacao> ligacoes = new ConcurrentHashMap<>();
    private ServerSocket servidor;
    private DatagramSocket procura;
    private int contador = 0;

    private synchronized void fecharTudo() {
        try { if (servidor != null) servidor.close(); } catch (IOException ignorado) { }
        if (procura != null) procura.close();
        servidor = null;
        procura = null;
        List<Ligacao> antigas = new ArrayList<>(ligacoes.values());
        ligacoes.clear();
        for (Ligacao l : antigas) l.fecharSocket();
    }

    @PluginMethod
    public void hospedar(PluginCall call) {
        final String nome = call.getString("nome", "Sala");
        fecharTudo();
        try {
            final ServerSocket s = new ServerSocket();
            s.setReuseAddress(true);
            s.bind(new InetSocketAddress(PORTA));
            final DatagramSocket d = new DatagramSocket(null);
            d.setReuseAddress(true);
            d.bind(new InetSocketAddress(PORTA_PROCURA));
            servidor = s;
            procura = d;
            new Thread(() -> aceitar(s)).start();
            new Thread(() -> responder(d, nome)).start();
            JSArray ips = new JSArray();
            for (InterfaceAddress a : enderecos()) ips.put(a.getAddress().getHostAddress());
            JSObject r = new JSObject();
            r.put("ips", ips);
            call.resolve(r);
        } catch (IOException e) {
            fecharTudo();
            call.reject("Não foi possível criar a sala: " + e.getMessage());
        }
    }

    private void aceitar(ServerSocket s) {
        while (!s.isClosed()) {
            try {
                Socket socket = s.accept();
                if (ligacoes.size() >= 7) {
                    socket.close();
                    continue;
                }
                socket.setTcpNoDelay(true);
                Ligacao l = new Ligacao("c" + (++contador), socket);
                ligacoes.put(l.id, l);
                new Thread(l::ler).start();
            } catch (IOException e) {
                return;
            }
        }
    }

    private void responder(DatagramSocket d, String nome) {
        byte[] dados = new byte[64];
        byte[] resposta = ("NTI!" + nome).getBytes(StandardCharsets.UTF_8);
        while (!d.isClosed()) {
            try {
                DatagramPacket p = new DatagramPacket(dados, dados.length);
                d.receive(p);
                if (new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8).equals(PERGUNTA)) {
                    d.send(new DatagramPacket(resposta, resposta.length, p.getSocketAddress()));
                }
            } catch (IOException e) {
                return;
            }
        }
    }

    @PluginMethod
    public void procurar(PluginCall call) {
        new Thread(() -> {
            Map<String, String> salas = new LinkedHashMap<>();
            try (DatagramSocket d = new DatagramSocket()) {
                d.setBroadcast(true);
                d.setSoTimeout(300);
                byte[] pergunta = PERGUNTA.getBytes(StandardCharsets.UTF_8);
                List<InetAddress> destinos = new ArrayList<>();
                destinos.add(InetAddress.getByName("255.255.255.255"));
                for (InterfaceAddress a : enderecos()) {
                    if (a.getBroadcast() != null) destinos.add(a.getBroadcast());
                }
                for (InetAddress destino : destinos) {
                    try {
                        d.send(new DatagramPacket(pergunta, pergunta.length, destino, PORTA_PROCURA));
                    } catch (IOException ignorado) { }
                }
                long fim = System.currentTimeMillis() + 1800;
                byte[] dados = new byte[256];
                while (System.currentTimeMillis() < fim) {
                    try {
                        DatagramPacket p = new DatagramPacket(dados, dados.length);
                        d.receive(p);
                        String texto = new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8);
                        if (texto.startsWith("NTI!")) {
                            salas.put(p.getAddress().getHostAddress(), texto.substring(4));
                        }
                    } catch (SocketTimeoutException ignorado) { }
                }
            } catch (IOException e) {
                call.reject("Não foi possível procurar salas: " + e.getMessage());
                return;
            }
            JSArray lista = new JSArray();
            for (Map.Entry<String, String> s : salas.entrySet()) {
                JSObject o = new JSObject();
                o.put("ip", s.getKey());
                o.put("nome", s.getValue());
                lista.put(o);
            }
            JSObject r = new JSObject();
            r.put("salas", lista);
            call.resolve(r);
        }).start();
    }

    @PluginMethod
    public void ligar(PluginCall call) {
        final String ip = call.getString("ip", "");
        fecharTudo();
        new Thread(() -> {
            try {
                Socket socket = new Socket();
                socket.connect(new InetSocketAddress(ip, PORTA), 5000);
                socket.setTcpNoDelay(true);
                Ligacao l = new Ligacao("anfitriao", socket);
                ligacoes.put(l.id, l);
                new Thread(l::ler).start();
                call.resolve();
            } catch (IOException e) {
                call.reject("Não foi possível entrar na sala.");
            }
        }).start();
    }

    /** Envia a um destino ("para") ou a todos. */
    @PluginMethod
    public void enviar(PluginCall call) {
        String dados = call.getString("dados", "");
        String para = call.getString("para");
        for (Ligacao l : ligacoes.values()) {
            if (para == null || para.equals(l.id)) l.enviar(dados);
        }
        call.resolve();
    }

    @PluginMethod
    public void desligar(PluginCall call) {
        final String id = call.getString("id");
        if (id == null) {
            fecharTudo();
        } else {
            Ligacao l = ligacoes.get(id);
            if (l != null) l.fecharSocket();
        }
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        fecharTudo();
    }

    private static List<InterfaceAddress> enderecos() {
        List<InterfaceAddress> lista = new ArrayList<>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                for (InterfaceAddress a : n.getInterfaceAddresses()) {
                    if (a.getAddress() instanceof Inet4Address && a.getAddress().isSiteLocalAddress()) {
                        lista.add(a);
                    }
                }
            }
        } catch (SocketException ignorado) { }
        return lista;
    }
}
