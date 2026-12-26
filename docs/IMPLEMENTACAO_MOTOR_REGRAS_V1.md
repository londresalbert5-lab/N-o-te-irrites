# Implementação do motor de regras — Não te Irrites V1

## Implementado nesta preparação
- Motor de regras puro em `src/game/engine.ts`, separado da interface.
- Partidas com 2 a 4 jogadores, quatro peças por jogador e cores únicas.
- Exige 6 para sair da base.
- Movimento no percurso circular de 52 casas e corredor final individual.
- Exige contagem exacta para chegar à meta.
- Casas seguras: posições globais 0, 8, 13, 21, 26, 34, 39 e 47.
- Captura de peças adversárias em casas não seguras.
- Jogada extra por 6 e por captura.
- Terceiro 6 consecutivo faz perder a vez.
- Sem jogada possível: passa a vez, excepto se saiu 6, quando mantém a vez.
- Vitória ao colocar as quatro peças na meta.
- Interface de tabuleiro ligada ao motor para lançar dado e escolher uma peça por índice.
- Página Como Jogar substituída pelo regulamento detalhado.
- Testes automatizados em `src/game/engine.test.ts`.

## Regras e pressupostos adoptados
São regras de uma variante clássica comum, escolhidas para a V1: três seis consecutivos penalizam; capturar concede jogada extra; saída inicial e casas marcadas como seguras protegem peças; entrada na meta requer número exacto. As posições seguras devem ser comparadas com o desenho final do tabuleiro antes de publicar.

## Limitações ainda abertas — não declarar como concluído
1. O tabuleiro gráfico ainda desenha as peças decorativas nas bases; falta ligar cada peça visual à posição calculada pelo motor e animar os movimentos no percurso/corredor.
2. A sala de espera e os jogadores ainda usam dados fictícios locais; não há criação/entrada real de salas.
3. Não existe servidor local no Android, descoberta do anfitrião, transporte de mensagens ou sincronização por hotspot.
4. Não existe reconexão, persistência de partida, validação de mensagens de rede nem gestão de anfitrião desconectado.
5. Não existe ainda projecto Android/Capacitor nem APK.
6. O teste de instalação de dependências nesta preparação excedeu o tempo limite; `npm install` não terminou. Os testes Vitest foram escritos, mas não executados neste ambiente.

## Próximas tarefas antes do Claude
- Renderizar posições de peças no tabuleiro a partir de `GameState`.
- Acrescentar testes de integração da interface e cenários adicionais de regras.
- Implementar e testar transporte local Android (hotspot) com anfitrião autoritativo; não simular rede com dados fictícios.
- Definir empates, abandono, substituição de anfitrião e retoma de partida.
- Só depois preparar o pacote final de compilação Android.
