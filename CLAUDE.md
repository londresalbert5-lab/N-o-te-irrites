# Claude instructions


## Mandatory review of local implementation before modifying
Read `docs/IMPLEMENTACAO_MOTOR_REGRAS_V1.md`, `src/game/engine.ts`, and `src/game/engine.test.ts` first. The game rules engine and a first local UI connection have already been implemented. Do not replace or rewrite them without proving a defect. Run `bun install` (or the package manager matching the lockfile), `bun run test`, `bun run lint`, and `bun run build`; update `bun.lock` as needed. Report test/build outcomes honestly. The board-piece rendering, real lobby, Android hotspot transport, reconnection, persistence, and Android packaging are explicitly unfinished. Do not claim offline multiplayer works until it has been implemented and tested on physical Android devices.
