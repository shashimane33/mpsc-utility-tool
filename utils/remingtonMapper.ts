// utils/remingtonMapper.ts

const remingtonMap: Record<string, string> = {
  // Vowels
  'अ': 'v', 'आ': 'v k', 'इ': 'b', 'ई': 'b Z', 'उ': 'm', 'ऊ': 'm a', 
  'ए': ',', 'ऐ': ', S', 'ओ': 'v k s', 'औ': 'v k S',
  'ऑ': 'v k W', 'अं': 'v a', 'अः': 'v _',
  
  // Consonants (Updated with correct half-character keys from the chart)
  'क': 'd', 'ख': '[ k', 'ग': 'x', 'घ': '? k', 'च': 'p', 'छ': 'N', 'ज': 't', 'झ': '>', 
  'ट': 'V', 'ठ': 'B', 'ड': 'M', 'ढ': '<', 'ण': '. k', 'त': 'r', 'थ': 'F', 'द': 'n', 
  'ध': '/ k', 'न': 'u', 'प': 'i', 'फ': 'Q', 'ब': 'c', 'भ': 'H k', 'म': 'e', 'य': ';', 
  'र': 'j', 'ल': 'y', 'व': 'o', 'श': "' k", 'ष': '" k', 'स': 'l', 'ह': 'g', 'ळ': 'G',
  
  // Matras
  'ा': 'k', 'ि': 'f', 'ी': 'h', 'ु': 'q', 'ू': 'w', 'े': 's', 'ै': 'S', 
  'ो': 'k s', 'ौ': 'k S', 'ं': 'a', 'ँ': 'A', 'ः': '_', '्': '+', 'ॅ': 'W', 'ृ': '=',
  
  // Conjuncts / Specials
  'क्ष': '&', 'ज्ञ': 'K', 'त्र': '*', 'श्र': 'J'
};

// Helper to format keys cleanly for the UI
function formatKeyForDisplay(key: string): string {
  if (key.length === 1 && /[A-Z]/.test(key)) {
    return `Shift + ${key.toLowerCase()}`;
  }
  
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
  
  let processedWord = word.replace(/[\u200B-\u200D\uFEFF]/g, '');
  processedWord = processedWord.replace(/([क-हळक्षज्ञ])(ि)/g, '$2$1');

  const keystrokes: string[] = [];
  
  for (const char of processedWord) {
    const rawKeys = remingtonMap[char];
    
    if (rawKeys) {
      const keysArray = rawKeys.split(' ');
      for (const key of keysArray) {
         keystrokes.push(formatKeyForDisplay(key));
      }
    } else {
      keystrokes.push(char); 
    }
  }

  return keystrokes;
}