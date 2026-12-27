/** Motor determinístico do Não te Irrites. Sem dependências de UI ou rede. */
export const COLORS = ['verde', 'vermelho', 'azul', 'amarelo'] as const;
export type Color = typeof COLORS[number];
export type Token = { progress: number }; // -1 base; 0..50 percurso; 51..55 corredor final; 56 chegada
export type Player = { id: string; name: string; color: Color; tokens: Token[] };
export type GameState = {
  players: Player[]; currentPlayer: number; dice: number | null; consecutiveSixes: number;
  status: 'waiting' | 'playing' | 'finished'; winnerId: string | null; turn: number;
  message: string;
};
export type MoveResult = { state: GameState; legalTokenIndexes: number[]; captured: string[] };
export const SAFE_TRACK_POSITIONS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const START: Record<Color, number> = { verde: 0, vermelho: 13, azul: 26, amarelo: 39 };
const HOME_ENTRY: Record<Color, number> = { verde: 50, vermelho: 11, azul: 24, amarelo: 37 };
const clone = <T,>(v:T):T => JSON.parse(JSON.stringify(v)) as T;
export function createGame(input: {id:string; name:string; color:Color}[]): GameState {
  if (input.length < 2 || input.length > 4) throw new Error('A partida precisa de 2 a 4 jogadores.');
  if (new Set(input.map(p=>p.color)).size !== input.length) throw new Error('Cada jogador precisa de uma cor diferente.');
  return { players: input.map(p=>({...p,tokens:Array.from({length:4},()=>({progress:-1}))})), currentPlayer:0, dice:null, consecutiveSixes:0, status:'playing', winnerId:null, turn:1, message:'Partida iniciada.' };
}
export function trackPosition(color:Color, progress:number):number|null {
  if (progress < 0 || progress > 50) return null;
  return (START[color] + progress) % 52;
}
export function legalMoves(state:GameState, roll=state.dice):number[] {
  if (state.status !== 'playing' || roll === null || roll < 1 || roll > 6) return [];
  const p=state.players[state.currentPlayer]!;
  return p.tokens.map((t,i)=>({t,i})).filter(({t})=> t.progress===-1 ? roll===6 : t.progress<=55 && t.progress+roll<=56).map(x=>x.i);
}
export function rollDice(state:GameState, value:number):MoveResult {
  if (state.status!=='playing' || state.dice!==null) throw new Error('Não é possível lançar o dado neste momento.');
  if (!Number.isInteger(value)||value<1||value>6) throw new Error('Valor do dado inválido.');
  const s=clone(state); s.dice=value;
  if(value===6) s.consecutiveSixes++; else s.consecutiveSixes=0;
  if(s.consecutiveSixes===3){ s.dice=null; s.consecutiveSixes=0; advance(s); s.message='Três seis consecutivos: perdeu a vez.'; return {state:s,legalTokenIndexes:[],captured:[]}; }
  const moves=legalMoves(s);
  if(!moves.length){ const extra=value===6; s.dice=null; if(!extra) advance(s); s.message=extra?'Saiu 6, mas não há jogada possível. Lança novamente.':'Sem movimentos possíveis. Vez do próximo jogador.'; return {state:s,legalTokenIndexes:[],captured:[]}; }
  s.message=`Saiu ${value}. Escolha uma peça.`;
  return {state:s,legalTokenIndexes:moves,captured:[]};
}
function advance(s:GameState){ s.currentPlayer=(s.currentPlayer+1)%s.players.length; s.turn++; }
export function moveToken(state:GameState, tokenIndex:number):MoveResult {
  const moves=legalMoves(state); if(!moves.includes(tokenIndex)) throw new Error('Movimento inválido.');
  const s=clone(state); const p=s.players[s.currentPlayer]!; const token=p.tokens[tokenIndex]!; const roll=s.dice!;
  token.progress=token.progress===-1?0:token.progress+roll;
  const captured:string[]=[];
  const landed=trackPosition(p.color,token.progress);
  if(landed!==null && !SAFE_TRACK_POSITIONS.has(landed)){
    for(const opponent of s.players){ if(opponent.id===p.id) continue; for(const enemy of opponent.tokens){ if(trackPosition(opponent.color,enemy.progress)===landed){ enemy.progress=-1; captured.push(opponent.id); } } }
  }
  const won=p.tokens.every(t=>t.progress===56);
  s.dice=null;
  if(won){s.status='finished';s.winnerId=p.id;s.message=`${p.name} venceu a partida!`;}
  else if(roll===6 || captured.length){s.message=captured.length?`${p.name} capturou uma peça! Joga novamente.`:'Saiu 6: joga novamente.';}
  else {advance(s);s.message=`Vez de ${s.players[s.currentPlayer]!.name}.`;}
  return {state:s,legalTokenIndexes:[],captured};
}
export function getTurnPlayer(state:GameState):Player{return state.players[state.currentPlayer]!;}
