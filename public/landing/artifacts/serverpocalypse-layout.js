// All positions are in board space. Keep the grid pitch and the original
// clearances at each end when adding runway between the two installations.
const tileSize = .6;
const halfColumns = 25;
const baseOffset = (halfColumns - 5) * tileSize;

export const RUNWAY = Object.freeze({
  tileSize,
  halfColumns,
  baseOffset,
  boardWidth: (2 * halfColumns + 1) * tileSize + .64,
  homeX: -2.40 - baseOffset,
  coolingX: -12 * tileSize,
  frontX: 0,
  relayX: 12 * tileSize,
  enemyX: 2.54 + baseOffset,
});
