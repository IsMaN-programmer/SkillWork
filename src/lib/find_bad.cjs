const fs = require('fs');
const content = fs.readFileSync('C:/Users/User/Downloads/Skillwork-fixed-v5-updated/src/lib/badwords_list.ts', 'utf8');

// Extract all words from the Set
const words = [...content.matchAll(/"([^"]+)"/g)].map(m => m[1].toLowerCase());

// Check which words are substrings of other words
const problems = [];
for (const w of words) {
  if (w.length < 3 || w.length > 5) continue;
  // Check if this word appears as a substring inside any other word (not itself)
  // We're looking for: "abcd" inside "abcdxyz" 
  for (const w2 of words) {
    if (w === w2) continue;
    if (w2.length >= w.length + 2 && w2.includes(w)) {
      problems.push({ short: w, long: w2 });
    }
  }
}

// Also check common English words
const commonWords = ['hello', 'anal', 'assignment', 'class', 'assume', 'assist', 'assessment', 'associate', 'assurance', 'assistant', 'access', 'assess', 'sex', 'sexton', 'essex', 'help', 'helping', 'hellenic', 'hemingway', 'homo', 'homogen', 'homeless', 'homosexual', 'cocktail', 'butter', 'butt', 'butte', 'butterfly', 'title', 'tit', 'candle', 'can', 'cant', 'canal', 'cunt', 'penis', 'pen', 'pencil', 'open', 'spread', 'spam', 'dickens', 'dick', 'piss', 'pissarro', 'finger', 'fuck', 'motherfucker', 'mother', 'fucker', 'tits', 'cocks', 'cocksucker', 'cockscomb', 'copper', 'ash', 'ashamed', 'crap', 'cradle', 'courage', 'nigga', 'niger', 'nigeria', 'damn', 'damnation', 'dammit', 'slut', 'sluttery', 'slutty', 'bitch', 'biotch', 'bastard', 'bastardize', 'master', 'masterbait', 'masterbate', 'minister', 'administer', 'mister', 'mass', 'massacre', 'massage', 'mast', 'masterpiece', 'masturbate'];

// For common English words
for (const bad of words) {
  if (bad.length < 3) continue;
  for (const common of commonWords) {
    if (common.includes(bad) && common !== bad) {
      problems.push({ short: bad, long: common });
    }
  }
}

// Deduplicate
const seen = new Set();
problems.forEach(p => {
  const key = p.short + '->' + p.long;
  if (!seen.has(key)) {
    seen.add(key);
    console.log(`"${p.short}" найдено внутри "${p.long}"`);
  }
});

console.log('\n--- Анализ завершён ---');
