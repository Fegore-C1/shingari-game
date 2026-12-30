// Numbers shared by the simulation and the instruments. Seconds unless noted.
const TIME_LIMIT = 90;
// Missions with a boss from the first second have a field "limit" of their own.
export const timeLimit = mission => mission.limit ?? TIME_LIMIT;
export const POST_TIMES = [8, 23, 48];
export const RELAY_KILLS = 25;
export const STEP = 1 / 60;
export const DELIVERY_COOLDOWN = 18;
// Of a delivery at normal speed: the flight, and from one soldier to the next.
export const FLIGHT = 2, LANDING = .72;
export const deliveryTime = (count, speed) => (FLIGHT + (count - 1) * LANDING) / speed;
// Gun, Overdrive and combat helicopter.
export const SUPPORT_TIME = [16, 8, 12];

// Mobile infantry only. Snipers and mounted guns retain their warning windows.
export const infantryFire = Object.freeze({ chance: .98, cooldown: 1.75, aim: .19, burst: 4, interval: .15, speed: 390 });
