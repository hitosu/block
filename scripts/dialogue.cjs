const fs = require("node:fs");
let total = 0;
for (const [name, count] of [
  ["stories", 64],
  ["bar", 24],
  ["fitting", 3],
  ["results", 17],
  ["duel", 3],
  ["reboot", 1],
  ["petting", 3],
  ["flowers", 10],
  ["greetings", 124],
  ["service", 31],
  ["skies", 6],
  ["mic", 32],
  ["street", 72],
  ["scuffle", 4],
  ["pairs", 64],
  ["trades", 50],
  ["cafe", 32],
]) {
  const lines = fs
    .readFileSync("dialogue/" + name + ".txt", "utf8")
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/)
    .map((row) => row.split("|"));
  const columns = name === "flowers" ? 1 : name === "stories" ? 7 : 4;
  if (
    lines.length !== count * 2 ||
    lines.some(
      (row) => row.length !== columns || row.some((text) => !text.trim()),
    )
  )
    throw Error(name + " invalid dialogue");
  total += lines.length * columns;
}
console.log("Validated", total, "lines");
