import { LOCAL_BAD_WORDS } from './badwords_list';

/**
 * 100% Local Content Moderation
 * Returns true if the text is SAFE.
 * Returns false if the text contains bad words.
 */
export function checkModeration(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true; // Empty text is safe

  let normalized = trimmed.toLowerCase();
  
  // 1. Basic Leetspeak replacements
  normalized = normalized
    .replace(/@/g, 'a')
    .replace(/0/g, 'o')
    .replace(/3/g, 'e')
    .replace(/1/g, 'i')
    .replace(/\$/g, 's')
    .replace(/\+/g, 't');
  
  // 2. Fully compressed version (no spaces or punctuation)
  // We use Unicode property escapes (\p{L} for letters, \p{N} for numbers)
  // This removes everything that is NOT a letter or number (e.g. spaces, symbols)
  const compressed = normalized.replace(/[^\p{L}\p{N}]+/gu, '');
  
  // 3. Mixed alphabet normalizations (visual lookalikes)
  // Do NOT transliterate if text is primarily Latin alphabet (English words)
  // Only do Cyrillic transliteration if the text has Cyrillic characters
  const hasCyrillic = /[а-яё]/i.test(trimmed);
  
  let toCyrillic = compressed;
  if (hasCyrillic) {
    const toCyrillicMap: Record<string, string> = {
      'a': 'а', 'b': 'в', 'c': 'с', 'e': 'е', 'h': 'н', 'k': 'к', 'm': 'м', 'o': 'о', 'p': 'р', 't': 'т', 'x': 'х', 'y': 'у'
    };
    toCyrillic = compressed.replace(/[abcehkmoptxy]/g, m => toCyrillicMap[m] || m);
  }
  
  let toLatin = compressed;
  if (hasCyrillic) {
    const toLatinMap: Record<string, string> = {
      'а': 'a', 'в': 'b', 'с': 'c', 'е': 'e', 'н': 'h', 'к': 'k', 'м': 'm', 'о': 'o', 'р': 'p', 'т': 't', 'х': 'x', 'у': 'y'
    };
    toLatin = compressed.replace(/[авсенкмортху]/g, m => toLatinMap[m] || m);
  }

  // Array of variations to check
  const textsToCheck = [normalized, compressed, toCyrillic, toLatin];

  // If any variation contains a known bad word, it's UNSAFE
  for (const badWord of LOCAL_BAD_WORDS) {
    if (badWord.length < 3 && !['хуй', 'хер', 'бля', 'тг', 'tg', 'fb'].includes(badWord)) continue;

    for (const variation of textsToCheck) {
      // Check for whole word match using Unicode-aware word boundaries
      // \b doesn't work with Cyrillic, so use \p{L} lookarounds instead
      // This ensures we match "hell" but not "hello", and also works with Cyrillic
      const escapedBadWord = badWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|[^\\p{L}])${escapedBadWord}(?:$|[^\\p{L}])`, 'u');
      
      if (regex.test(variation)) {
        console.warn(`[Moderation] Blocked by local filter. Trigger word: "${badWord}"`);
        return false; // UNSAFE
      }
    }
  }

  return true; // SAFE
}
