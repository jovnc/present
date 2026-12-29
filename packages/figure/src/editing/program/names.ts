export function freeName(stem: string, taken: { has: (name: string) => boolean }): string {
  let name = stem;
  for (let count = 2; taken.has(name); count += 1) name = `${stem}${count}`;
  return name;
}
