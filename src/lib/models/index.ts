// All models, created once the kits are loaded: createModels(kits) -> { M, common, plants, tomato, sprouts, garden,
// animals, butterfly, cells }. One file per subject, so that each experiment can finish its own models in place.
import { createModelKit, TABLE_Y } from './kit';
import { createCommon } from './common';
import { createPlants } from './plants';
import { createTomato } from './tomato';
import { createSprouts } from './sprouts';
import { createGarden } from './garden';
import { createAnimals } from './animals';
import { createButterfly } from './butterfly';
import { createCells } from './cells';

export { TABLE_Y };

export function createModels(kits: any) {
  const M = createModelKit(kits);
  const plants = createPlants(M);
  return {
    M, common: createCommon(M), plants, tomato: createTomato(M, plants), sprouts: createSprouts(M, plants), garden: createGarden(M, plants),
    animals: createAnimals(M), butterfly: createButterfly(M), cells: createCells(M),
  };
}

export type Models = ReturnType<typeof createModels>;
