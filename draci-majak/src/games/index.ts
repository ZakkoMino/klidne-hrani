import { GameId } from '../core/logic';
import { Mini, RunCfg } from './base';
import { Hlidka } from './hlidka'; import { Let } from './let'; import { Jeskyne } from './jeskyne'; import { Trideni } from './trideni'; import { Koraly } from './koraly'; import { Sepot } from './sepot'; import { Dalekohled } from './dalekohled';
const T: Record<GameId, new (c: RunCfg) => Mini> = { hlidka: Hlidka, let: Let, jeskyne: Jeskyne, trideni: Trideni, koraly: Koraly, sepot: Sepot, dalekohled: Dalekohled };
export const make = (id: GameId, c: RunCfg): Mini => new T[id](c);
