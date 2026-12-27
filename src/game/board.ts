/** Posições das peças na grelha 15x15 do tabuleiro. Sem dependências de UI. */
import { trackPosition, type Color } from "./engine";

export type Cell = readonly [row: number, col: number];

/** As 52 casas do percurso, no sentido horário, a começar na saída verde. */
export const TRACK_CELLS: readonly Cell[] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0],
];

/** Corredor final: progresso 51..56. A última casa já fica à entrada do centro. */
const HOME_CELLS: Record<Color, readonly Cell[]> = {
  verde: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
  vermelho: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
  azul: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
  amarelo: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
};

/** Na meta (57) cada cor fica no seu triângulo do centro. */
const FINISH_CELLS: Record<Color, Cell> = {
  verde: [7, 6.5],
  vermelho: [6.5, 7],
  azul: [7, 7.5],
  amarelo: [7.5, 7],
};

/** Casa onde desenhar uma peça fora da base; `null` se estiver na base. */
export function tokenCell(color: Color, progress: number): Cell | null {
  if (progress < 0) return null;
  if (progress >= 57) return FINISH_CELLS[color];
  if (progress > 50) return HOME_CELLS[color][progress - 51]!;
  return TRACK_CELLS[trackPosition(color, progress)!]!;
}
