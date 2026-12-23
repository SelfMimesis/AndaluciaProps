import { normalize } from "./model";

// Each family describes the same kind of prop in the inventory.
const families = [
  ["butaca", "sillon", "armchair", "fauteuil", "sessel", "poltrona"],
  ["sofa", "canape", "divan", "couch"],
  ["lampara", "luminaria", "lamp", "lampe", "lampada"],
  ["espejo", "mirror", "miroir", "spiegel", "specchio"],
  ["silla", "chair", "chaise", "stuhl", "sedia", "cadeira"],
  ["maleta", "valija", "suitcase", "valise"],
  ["botella", "bottle", "bouteille", "flasche", "bottiglia"],
  ["frigorifico", "nevera", "refrigerador"],
  ["ordenador", "computadora", "computador"],
];
const stopWords = new Set("a al de del el la las lo los en con un una y para".split(" "));
const words = (value: string): string[] => normalize(value).match(/[\p{L}\p{N}]+/gu) ?? [];

// One missing, doubled, replaced or transposed letter. Keep short words and numbers exact.
function nearby(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b)) return false;
  let i = 0;
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.length > b.length
    ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i+1] && a[i+1] === b[i] && a.slice(i+2) === b.slice(i+2));
}

export function searchWords(term: string) {
  const tokens = [...new Set(words(term))];
  const significant = tokens.filter(word => !stopWords.has(word));
  return (significant.length ? significant : tokens).map(word => {
    const forms = [word, word.replace(/es$/, ""), word.replace(/s$/, "")];
    const exact = families.find(group => group.some(alias => forms.includes(alias)));
    const family = exact ?? families.find(group => group.some(alias => nearby(word, alias)));
    return [...new Set([word, ...(family ?? [])])];
  });
}

export function sampleSearchScore(term: string, groups: string[][], text: string) {
  if (!term) return 0;
  const document = normalize(text);
  if (document.includes(term)) return 4;
  const tokens = words(document);
  if (!groups.length) return -1;
  let score = 0;
  for (const [original, ...aliases] of groups) {
    if (tokens.includes(original)) score += 3;
    else if (aliases.some(alias => tokens.includes(alias))) score += 2;
    else if (tokens.some(token => nearby(token, original) || aliases.includes(token.replace(/(?:es|s)$/, "")))) score++;
    else return -1;
  }
  return score / groups.length;
}
