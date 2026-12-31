import { data } from "./data.mjs";
const record = (year, mm) => ({
  start: year + "-01",
  mm,
  jump: 20,
  budget: 4,
  gap: 36,
  levels: 2,
  anchors: [mm.length - 1],
});
const artificial = Array.from({ length: 144 }, (_, i) =>
  (i >= 57 && i <= 66) || i % 29 === 8
    ? null
    : [28, 10, 5, -18, -33, -47, -19, 4, 10, 16, 18, 26][i % 12] +
      Math.floor(i / 12) +
      (i >= 36 && i < 96 ? 25 : 0),
);
export const examples = {
  bay: record(1980, data.slice(80 * 12)),
  century: { ...record(1900, data), gap: 120, budget: 6, anchors: [0, 599, 1511] },
  synthetic: { ...record(2000, artificial), jump: 25, budget: 2, gap: 12 },
};
