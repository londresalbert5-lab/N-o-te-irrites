import { describe, expect, it } from 'vitest';
import { createGame, legalMoves, moveToken, rollDice, type GameState } from './engine';
const game=()=>createGame([{id:'a',name:'Ana',color:'verde'},{id:'b',name:'Beto',color:'vermelho'}]);
const withProgress=(s:GameState,player:number,index:number,progress:number):GameState=>{const n=structuredClone(s);n.players[player]!.tokens[index]!.progress=progress;return n;};
describe('motor de regras',()=>{
 it('exige seis para sair da base',()=>{const s=game();expect(rollDice(s,5).legalTokenIndexes).toEqual([]);expect(rollDice(s,6).legalTokenIndexes).toEqual([0,1,2,3]);});
 it('permite entrada no percurso com seis',()=>{const r=rollDice(game(),6);const m=moveToken(r.state,0);expect(m.state.players[0]!.tokens[0]!.progress).toBe(0);expect(m.state.currentPlayer).toBe(0);});
 it('não permite ultrapassar a chegada',()=>{const s=withProgress(game(),0,0,55);expect(legalMoves({...s,dice:3})).toEqual([]);expect(legalMoves({...s,dice:2})).toEqual([0]);});
 it('três seis consecutivos fazem perder a vez',()=>{let s=game();s=rollDice(s,6).state;s=moveToken(s,0).state;s=rollDice(s,6).state;s=moveToken(s,1).state;const r=rollDice(s,6);expect(r.state.currentPlayer).toBe(1);expect(r.state.consecutiveSixes).toBe(0);});
 it('captura adversário numa casa não segura',()=>{let s=withProgress(game(),0,0,4);s=withProgress(s,1,0,44);s.dice=1;const r=moveToken(s,0);expect(r.state.players[1]!.tokens[0]!.progress).toBe(-1);expect(r.captured).toContain('b');});
 it('termina quando as quatro peças chegam',()=>{let s=game();s.players[0]!.tokens.forEach(t=>t.progress=57);s.players[0]!.tokens[0]!.progress=56;s.dice=1;const r=moveToken(s,0);expect(r.state.status).toBe('finished');expect(r.state.winnerId).toBe('a');});
});
