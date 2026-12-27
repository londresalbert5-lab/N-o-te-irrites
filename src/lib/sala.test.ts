import { describe, expect, it } from 'vitest';
import { ANFITRIAO, aplicar, podeComecar, salaVazia, type Sala } from './sala';
const perfil=(nome:string)=>({nome,pecas:['a','b','c','d'],foto:null});
const duas=():Sala=>{let s=aplicar(salaVazia(),ANFITRIAO,{tipo:'entrar',perfil:perfil('Ana'),papel:'jogador'});return aplicar(s,'c1',{tipo:'entrar',perfil:perfil('Beto'),papel:'jogador'});};
const emJogo=()=>{let s=aplicar(duas(),ANFITRIAO,{tipo:'pronto'});s=aplicar(s,'c1',{tipo:'pronto'});return aplicar(s,ANFITRIAO,{tipo:'comecar'});};
describe('sala partilhada',()=>{
 it('dá cores diferentes e só começa com todos prontos',()=>{const s=duas();expect(s.pessoas.map(p=>p.cor)).toEqual(['verde','vermelho']);expect(podeComecar(s)).toBe(false);expect(emJogo().partida?.players.length).toBe(2);});
 it('só o anfitrião começa e troca papéis',()=>{let s=aplicar(duas(),'c1',{tipo:'papel',alvo:ANFITRIAO});expect(s.pessoas[0]!.papel).toBe('jogador');s=aplicar(duas(),ANFITRIAO,{tipo:'papel',alvo:'c1'});expect(s.pessoas[1]!.cor).toBeNull();});
 it('recusa jogadas fora da vez',()=>{const s=emJogo();expect(aplicar(s,'c1',{tipo:'lancar'})).toBe(s);expect(aplicar(s,ANFITRIAO,{tipo:'lancar'},()=>0.99).dado).toBe(6);});
 it('o anfitrião joga por quem saiu',()=>{let s=aplicar(emJogo(),ANFITRIAO,{tipo:'lancar'},()=>0);s=aplicar(s,'c1',{tipo:'sair'});expect(aplicar(s,ANFITRIAO,{tipo:'lancar'},()=>0).lancamento).toBe(2);});
});
