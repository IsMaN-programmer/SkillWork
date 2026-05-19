import { checkModeration } from './src/lib/moderation.ts';

const testWords = ['hello', 'hell', 'hells', 'ass', 'asshole', ' fuck ', 'fuck'];

testWords.forEach(word => {
  const result = checkModeration(word);
  console.log(`"${word}": ${result ? 'SAFE ✓' : 'BLOCKED ✗'}`);
});
