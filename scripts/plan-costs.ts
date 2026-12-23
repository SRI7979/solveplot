// Run with node_modules/.bin/tsx scripts/plan-costs.ts. Forecast only, USD.
import { daily } from "../src/lib/billing/preview";
import { passBands } from "../src/lib/billing/offers";
// Luna Fast replay of historical Terra tokens, rounded up for retries and overhead.
// Override with actual costs as the Luna sample grows.
const solve = Number(process.env.COST_SOLVE ?? 0.008);
const reply = Number(process.env.COST_REPLY ?? 0.0005);
const advanced = Number(process.env.COST_ADVANCED ?? 0.005);
const utilization = Number(process.env.UTILIZATION ?? 1);
const freeUsers = Number(process.env.FREE_PER_PAID ?? 0);
const dailyCost = (k: keyof typeof daily) => {
  const { solves, replies, advanced: n } = daily[k];
  const standard = replies === null ? Number(process.env.PRO_STANDARD_PER_DAY ?? 100) : replies - n;
  return (solve * solves + reply * standard + advanced * n) * utilization;
};
function row(plan: string, price: number, days: number, recurring: boolean, cost: number) {
  const net = price * (1 - 0.029 - (recurring ? 0.007 : 0.004)) - 0.3;
  const ai = days * (cost + dailyCost("free") * freeUsers);
  return {
    plan,
    price,
    days,
    net: net.toFixed(3),
    ai: ai.toFixed(3),
    remaining: (net - ai).toFixed(3),
    maxUsageFor10PercentReserve: Math.floor((100 * (net - price * 0.1)) / ai) + "%",
  };
}
console.log("Pro standard replies/day scenario (no daily cap)", process.env.PRO_STANDARD_PER_DAY ?? 100);
console.log("Free cost for 31 days", dailyCost("free") * 31);
console.table([
  row("Plus", 1.99, 31, true, dailyCost("plus")),
  row("Pro", 4.99, 31, true, dailyCost("monthly")),
  ...passBands.map((b) =>
    row(
      "SAT",
      b.cents / 100,
      (b.through ?? Number(process.env.PASS_DAYS ?? 180)) + 1,
      false,
      dailyCost("monthly"),
    ),
  ),
]);
