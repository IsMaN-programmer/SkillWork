import fs from 'fs';

const content = fs.readFileSync('src/lib/badwords_list.ts', 'utf8');
const words = new Set<string>();

const matches = content.match(/"[^"]+"/g);
if (matches) {
  matches.forEach(m => {
    const word = m.replace(/"/g, '').toLowerCase();
    if (/^[a-z]/.test(word)) {
      words.add(word);
    }
  });
}

const prefixes: Record<string, string[]> = {};

words.forEach(word => {
  if (word.length >= 3 && word.length <= 8) {
    words.forEach(other => {
      if (word !== other && other.length > word.length && other.startsWith(word)) {
        if (!prefixes[word]) {
          prefixes[word] = [];
        }
        if (!prefixes[word].includes(other)) {
          prefixes[word].push(other);
        }
      }
    });
  }
});

console.log('Words that are prefixes of other words in list:\n');
for (const [prefix, related] of Object.entries(prefixes).sort()) {
  console.log(prefix + ' -> ' + related.sort().join(', '));
}

console.log('\nTotal: ' + Object.keys(prefixes).length + ' problematic prefixes found.\n');
