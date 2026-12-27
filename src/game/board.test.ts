import { describe, expect, it } from 'vitest';
import { TRACK_CELLS, tokenCell } from './board';
describe('posições no tabuleiro',()=>{
 it('o percurso tem 52 casas diferentes e contíguas',()=>{expect(new Set(TRACK_CELLS.map(String)).size).toBe(52);TRACK_CELLS.forEach(([r,c],i)=>{const [nr,nc]=TRACK_CELLS[(i+1)%52]!;expect(Math.max(Math.abs(r-nr),Math.abs(c-nc))).toBe(1);});});
 it('cada cor começa na sua casa de saída',()=>{expect(tokenCell('verde',0)).toEqual([6,1]);expect(tokenCell('vermelho',0)).toEqual([1,8]);expect(tokenCell('azul',0)).toEqual([8,13]);expect(tokenCell('amarelo',0)).toEqual([13,6]);});
 it('as casas seguras coincidem com as estrelas',()=>{expect([8,21,34,47].map(i=>TRACK_CELLS[i])).toEqual([[2,6],[6,12],[12,8],[8,2]]);});
 it('a base não tem casa',()=>{expect(tokenCell('verde',-1)).toBeNull();});
});
