// A clutch disengages the neighbouring wheels when turning from noon.
export function turnTrain(marks, i) {
  return marks.map(
    (v, j) =>
      v + (i === j ? 1 : marks[i] % 4 && Math.abs(i - j) === 1 ? -1 : 0),
  );
}
export const dialCode = (marks) =>
  marks.reduce((n, v, i) => n | ((v & 3) << (2 * i)), 0);
export const decodeDial = (n) => [n & 3, (n >> 2) & 3, n >> 4];

// Directed edges: releasing the clutch makes move order matter.
const incoming = Array.from({ length: 64 }, () => []);
for (let n = 0; n < 64; n++)
  for (let i = 0; i < 3; i++)
    incoming[dialCode(turnTrain(decodeDial(n), i))].push([n, i]);
export const solutions = [{ distance: 0 }];
const queue = [0];
for (const n of queue)
  for (const [from, move] of incoming[n])
    if (!solutions[from]) {
      solutions[from] = { move, distance: solutions[n].distance + 1 };
      queue.push(from);
    }
export const starts = queue.filter((n) => solutions[n].distance >= 4);
