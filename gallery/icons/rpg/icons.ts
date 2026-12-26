// Taken in lieu of coin: twenty-four things handed over at one toll bridge by people who had no money.
import * as arms from './arms.ts';
import * as vessels from './vessels.ts';
import * as living from './living.ts';
import type { Fill } from './pen.ts';

export const size = 512;
const make: Record<string, () => Fill[]> = {
  'sextons-sword': arms.sextonsSword, 'rooted-axe': arms.rootedAxe, 'bell-flail': arms.bellFlail, 'antler-bow': arms.antlerBow,
  'door-shield': arms.doorShield, 'candle-helm': arms.candleHelm, 'drowned-boot': arms.drownedBoot,
  'viper-cordial': vessels.viperCordial, 'bottled-tide': vessels.bottledTide,
  'nailed-verdict': vessels.nailedVerdict, 'bitten-grimoire': vessels.bittenGrimoire,
  'tooth-hourglass': vessels.toothHourglass, 'blinded-coin': vessels.blindedCoin, 'moth-lantern': vessels.mothLantern, 'nest-crown': vessels.nestCrown,
  'prison-loaf': living.prisonLoaf, 'two-headed-herring': living.twoHeadedHerring,
  'gagged-mandrake': living.gaggedMandrake, 'raven-skull': living.ravenSkull,
  'borrowed-fire': living.borrowedFire, 'frozen-swallow': living.frozenSwallow,
  poisoned: living.poisoned, cursed: living.cursed, bleeding: living.bleeding,
};
export const icons: Record<string, Fill[]> = Object.fromEntries(Object.entries(make).map(([name, f]) => [name, f()]));
