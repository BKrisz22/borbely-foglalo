import en from '../../../../public/i18n/en.json';
import hu from '../../../../public/i18n/hu.json';

type Tree = { [key: string]: string | Tree };

/** A fordítási fa levelei pontozott kulccsal: { 'nav.home': 'Kezdőlap', … }. */
function flatten(tree: Tree, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    Object.assign(result, typeof value === 'string' ? { [path]: value } : flatten(value, path));
  }
  return result;
}

function placeholders(text: string): string[] {
  return (text.match(/\{\{\s*\w+\s*\}\}/g) ?? []).map((p) => p.replace(/\s/g, '')).sort();
}

describe('fordítások', () => {
  const hungarian = flatten(hu);
  const english = flatten(en);

  it('a két nyelvben ugyanazok a kulcsok vannak', () => {
    expect(Object.keys(english).sort()).toEqual(Object.keys(hungarian).sort());
  });

  it('a két nyelv ugyanazokat a helyőrzőket használja', () => {
    for (const [key, text] of Object.entries(hungarian)) {
      expect(placeholders(english[key] ?? ''), key).toEqual(placeholders(text));
    }
  });

  it('nincs üres fordítás', () => {
    const empty = [...Object.entries(hungarian), ...Object.entries(english)]
      .filter(([, text]) => text.trim() === '')
      .map(([key]) => key);
    expect(empty).toEqual([]);
  });
});
