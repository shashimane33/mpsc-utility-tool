// utils/remingtonMapper.ts

const remingtonMap: Record<string, string> = {
  // Vowels
  'अ': 'v', 'आ': 'v k', 'इ': 'b', 'ई': 'b Z', 'उ': 'm', 'ऊ': 'm a', 
  'ए': ',', 'ऐ': ', S', 'ओ': 'v k s', 'औ': 'v k S',
  'ऑ': 'v k W', 'अं': 'v a', 'अः': 'v _',
  
  // Consonants
  'क': 'd', 'ख': '[', 'ग': 'x', 'घ': '?', 'च': 'p', 'छ': 'N', 'ज': 't', 'झ': '>', 
  'ट': 'V', 'ठ': 'B', 'ड': 'M', 'ढ': '<', 'ण': '.', 'त': 'r', 'थ': 'F', 'द': 'n', 
  'ध': '/', 'न': 'u', 'प': 'i', 'फ': 'Q', 'ब': 'c', 'भ': 'H', 'म': 'e', 'य': ';', 
  'र': 'j', 'ल': 'y', 'व': 'o', 'श': "'", 'ष': '" k', 'स': 'l', 'ह': 'g', 'ळ': 'G',
  
  // Matras (Crucial additions: o and au)
  'ा': 'k', 'ि': 'f', 'ी': 'h', 'ु': 'q', 'ू': 'w', 'े': 's', 'ै': 'S', 
  'ो': 'k s', 'ौ': 'k S', 'ं': 'a', 'ँ': 'A', 'ः': '_', '्': '+', 'ॅ': 'W', 'ृ': '=',
  
  // Conjuncts / Specials
  'क्ष': '&', 'ज्ञ': 'K', 'त्र': '*', 'श्र': 'J'
};

// Helper to make the UI look clean and instructional for beginners
function formatKeyForDisplay(key: string): string {
  // If it's a single uppercase letter, format as "Shift + [letter]"
  if (key.length === 1 && /[A-Z]/.test(key)) {
    return `Shift + ${key.toLowerCase()}`;
  }
  
  // Map special shifted characters to their literal keyboard actions
  const specialShiftMaps: Record<string, string> = {
    '?': 'Shift + /',
    '>': 'Shift + .',
    '<': 'Shift + ,',
    '"': "Shift + '",
    ':': 'Shift + ;',
    '{': 'Shift + [',
    '}': 'Shift + ]',
    '+': 'Shift + =',
    '_': 'Shift + -',
    '&': 'Shift + 7',
    '*': 'Shift + 8'
  };

  return specialShiftMaps[key] || key;
}

export function getRemingtonKeystrokes(word: string): string[] {
  if (!word) return [];
  
  // 1. Strip invisible Zero-Width Joiners (ZWJ/ZWNJ) that cause blank spaces in the UI
  let processedWord = word.replace(/[\u200B-\u200D\uFEFF]/g, '');

  // 2. Remington Rule: Swap short 'i' matra (ि) to appear BEFORE the consonant
  processedWord = processedWord.replace(/([क-हळक्षज्ञ])(ि)/g, '$2$1');

  const keystrokes: string[] = [];
  
  for (const char of processedWord) {
    const rawKeys = remingtonMap[char];
    
    if (rawKeys) {
      // Split by space for characters that require multiple keystrokes (like 'ो' -> 'k s')
      const keysArray = rawKeys.split(' ');
      for (const key of keysArray) {
         keystrokes.push(formatKeyForDisplay(key));
      }
    } else {
      // Fallback for punctuation, numbers, or spaces
      keystrokes.push(char); 
    }
  }

  return keystrokes;
}