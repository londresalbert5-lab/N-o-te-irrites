# Irritate Less

Pedido 1 — Criar a estrutura inicial do jogo "Não te Irrites"



Quero criar uma aplicação/jogo mobile chamada “Não te Irrites”, inspirada no jogo clássico Ludo.



Neste primeiro passo, não implemente ainda multiplayer real, conexão Wi-Fi, microfone, chat de voz ou lógica completa do jogo. Quero apenas criar uma primeira versão visual, navegável e organizada da aplicação.



Objetivo



Criar uma interface mobile moderna, divertida e intuitiva, com as seguintes telas:



1. Tela Inicial



Exibir o título principal:



NÃO TE IRRITES 😂



Adicionar três botões principais:



- 🎮 JOGAR

- ⚙️ DEFINIÇÕES

- ❓ COMO JOGAR



O visual deve transmitir um jogo social, divertido e competitivo.



---



2. Menu Jogar



Ao clicar em JOGAR, apresentar duas opções:



- ➕ CRIAR SALA

- 📶 ENCONTRAR SALA



Por enquanto, os botões podem apenas navegar entre telas. Não implementar ainda a descoberta real de salas por Wi-Fi.



---



3. Tela Criar Sala



Criar uma tela representando uma nova sala.



Exibir:



- Nome da sala.

- Identificação visual do anfitrião com o símbolo 👑.

- Lista de participantes.

- Capacidade máxima: 4 jogadores e 4 espectadores.

- Botão INICIAR PARTIDA.



Por enquanto, utilizar participantes fictícios apenas para demonstração visual.



O anfitrião deve aparecer destacado.



---



4. Tela Encontrar Sala



Criar uma interface que mostre uma lista de salas disponíveis fictícias.



Exemplo:



- 🎮 Sala do Dário — 2/4 jogadores

- 🎮 Sala do João — 4/4 jogadores

- 🎮 Sala do Carlos — 1/4 jogadores



Cada sala deve possuir um botão ou ação para ENTRAR.



Ao selecionar uma sala, mostrar uma escolha:



Como deseja entrar?



- 🎮 Entrar como Jogador

- 👀 Entrar como Espectador



Por enquanto, isto será apenas uma demonstração de navegação, sem conexão real.



---



5. Sala de Espera



Criar uma sala de espera antes do início da partida.



Mostrar separadamente:



JOGADORES



Até 4 posições.



Cada jogador deve mostrar:



- Nome.

- Tema/clube selecionado.

- Estado: PRONTO ✓ ou AGUARDANDO.



ESPECTADORES



Até 4 posições.



Cada espectador deve mostrar:



- Nome.

- Estado na sala.



Adicionar um botão:



PRONTO



Criar uma demonstração visual onde o estado possa mudar entre AGUARDANDO e PRONTO ✓.



Adicionar também um pequeno botão 📳 junto aos jogadores que estão aguardando, representando a função futura de enviar uma vibração para lembrar o jogador de clicar em PRONTO.



---



6. Tela do Tabuleiro



Criar uma primeira versão visual de um tabuleiro inspirado no Ludo.



O tabuleiro deve possuir:



- Quatro áreas principais para jogadores.

- Quatro conjuntos de peças.

- Um percurso central.

- Área de chegada.

- Dado visível.

- Indicação do jogador da vez.



Ainda não implementar a lógica real dos movimentos. Esta tela será inicialmente apenas visual e navegável.



Adicionar:



- Um botão para abrir reações rápidas 😀.

- Uma pequena área para mostrar mensagens do jogo.



Exemplo:



😂 NÃO TE IRRITES, RONALDO!



As reações devem aparecer apenas como demonstração visual por enquanto.



---



7. Tela Definições



Criar uma tela de definições contendo:



Minhas 4 peças



Permitir editar quatro nomes.



Exemplo:



- Peça 1: Ronaldo

- Peça 2: Messi

- Peça 3: Neymar

- Peça 4: Mbappé



Formato do Tabuleiro



Criar opções visuais:



- Clássico

- Circular

- Moderno

- Compacto



Por enquanto, a seleção pode ser apenas guardada visualmente. Não é necessário alterar realmente o formato do tabuleiro nesta primeira etapa.



---



Diretrizes importantes de design



- Desenvolver primeiro para telemóveis Android, mas manter o layout responsivo.

- Interface em português.

- Botões grandes e fáceis de tocar.

- Visual moderno, limpo e divertido.

- Utilizar animações suaves e rápidas nas transições.

- Não copiar diretamente a aparência de nenhuma aplicação existente.

- O jogo deve ter uma identidade própria, social e humorística.

- Usar emojis apenas como elementos complementares, sem exagerar.



Importante



Nesta primeira etapa, quero apenas uma estrutura visual e navegável funcional.



Não implementar ainda:



- Conexão Wi-Fi real.

- Descoberta real de salas.

- Multiplayer.

- Sincronização entre dispositivos.

- Chat de voz.

- Microfone.

- Sistema real de vibração.

- Regras completas do Ludo.

- Movimentação real das peças.



Depois de concluir esta primeira versão, vamos desenvolver cada funcionalidade gradualmente, sem alterar desnecessariamente a estrutura visual criada agora.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/12e8f982-4884-4b1d-a51a-7a7f63a6fea5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
