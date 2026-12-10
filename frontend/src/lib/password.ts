/**
 * Local-only password analysis. This module never imports the API client and
 * never makes a network request. Nothing is stored or logged.
 */

const COMMON = new Set([
  "123456", "password", "12345678", "qwerty", "123456789", "12345", "1234", "111111",
  "1234567", "dragon", "123123", "baseball", "abc123", "football", "monkey", "letmein",
  "696969", "shadow", "master", "666666", "qwertyuiop", "123321", "mustang", "1234567890",
  "michael", "654321", "pussy", "superman", "1qaz2wsx", "7777777", "fuckyou", "121212",
  "000000", "qazwsx", "123qwe", "killer", "trustno1", "jordan", "jennifer", "zxcvbnm",
  "asdfgh", "hunter", "buster", "soccer", "harley", "batman", "andrew", "tigger",
  "sunshine", "iloveyou", "fuckme", "2000", "charlie", "robert", "thomas", "hockey",
  "ranger", "daniel", "starwars", "klaster", "112233", "george", "asshole", "computer",
  "michelle", "jessica", "pepper", "1111", "zxcvbn", "555555", "11111111", "131313",
  "freedom", "777777", "pass", "fuck", "maggie", "159753", "aaaaaa", "ginger", "princess",
  "joshua", "cheese", "amanda", "summer", "love", "ashley", "6969", "nicole", "chelsea",
  "biteme", "matthew", "access", "yankees", "987654321", "dallas", "austin", "thunder",
  "taylor", "matrix", "william", "corvette", "hello", "martin", "heather", "secret",
  "fucker", "merlin", "diamond", "1234qwer", "gfhjkm", "hammer", "silver", "222222",
  "88888888", "anthony", "justin", "test", "bailey", "q1w2e3r4t5", "patrick", "internet",
  "scooter", "orange", "11111", "golfer", "cookie", "richard", "samantha", "bigdog",
  "guitar", "jackson", "whatever", "mickey", "chicken", "sparky", "snoopy", "maverick",
  "phoenix", "camaro", "sexy", "peanut", "morgan", "welcome", "falcon", "cowboy",
  "ferrari", "samsung", "andrea", "smokey", "steelers", "joseph", "mercedes", "dakota",
  "arsenal", "eagles", "melissa", "boomer", "booboo", "spider", "nascar", "monster",
  "tigers", "yellow", "xxxxxx", "123123123", "gateway", "marina", "diablo", "bulldog",
  "qwer1234", "compaq", "purple", "hardcore", "banana", "junior", "hannah", "123654",
  "porsche", "lakers", "iceman", "money", "cowboys", "987654", "london", "tennis",
  "999999", "ncc1701", "coffee", "scooby", "0000", "miller", "boston", "q1w2e3r4",
  "fuckoff", "brandon", "yamaha", "chester", "mother", "forever", "johnny", "edward",
  "333333", "oliver", "redsox", "player", "nikita", "knight", "fender", "barney",
  "midnight", "please", "brandy", "chicago", "badboy", "iwantu", "slayer", "rangers",
  "charles", "angel", "flower", "bigdaddy", "rabbit", "wizard", "bigdick", "jasper",
  "enter", "rachel", "chris", "steven", "winner", "adidas", "victoria", "natasha",
  "1q2w3e4r", "jasmine", "winter", "prince", "panties", "marine", "ghbdtn", "fishing",
  "cocacola", "casper", "james", "232323", "raiders", "888888", "marlboro", "gandalf",
  "asdfasdf", "crystal", "87654321", "12344321", "golden", "fire", "sophie", "pumpkin",
]);

const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];

const LEET: Record<string, string> = { "@": "a", "3": "e", "1": "i", "0": "o", "$": "s", "5": "s", "7": "t", "4": "a", "!": "i" };

export interface PasswordCheck {
  label: string;
  passed: boolean;
  hint: string;
}

export interface PasswordAnalysis {
  length: number;
  entropyBits: number;
  charsetSize: number;
  score: number;
  strength: string;
  verdict: string;
  checks: PasswordCheck[];
  suggestions: string[];
  crackTimes: { online: string; offline: string };
  uniqueChars: number;
  hasCommonPattern: boolean;
}

function humanTime(seconds: number): string {
  if (seconds < 1) return "instant";
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  const days = seconds / 86400;
  if (days < 365) return `${Math.round(days)} days`;
  const years = days / 365;
  if (years < 1000) return `${Math.round(years)} years`;
  if (years < 1e6) return `${Math.round(years / 1000)}k years`;
  if (years < 1e9) return `${Math.round(years / 1e6)}M years`;
  return "longer than the age of the universe";
}

function hasSequence(value: string): boolean {
  const lower = value.toLowerCase();
  for (const row of KEYBOARD_ROWS) {
    for (let i = 0; i <= row.length - 4; i += 1) {
      const chunk = row.slice(i, i + 4);
      const reversed = [...chunk].reverse().join("");
      if (lower.includes(chunk) || lower.includes(reversed)) return true;
    }
  }
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  for (let i = 0; i < alphabet.length - 3; i += 1) {
    const chunk = alphabet.slice(i, i + 4);
    const reversed = [...chunk].reverse().join("");
    if (lower.includes(chunk) || lower.includes(reversed)) return true;
  }
  return false;
}

function hasRepeatRun(value: string): boolean {
  return /(.)\1{2,}/.test(value) || /(.{2,4})\1{2,}/.test(value.toLowerCase());
}

function hasDate(value: string): boolean {
  return /(19|20)\d{2}/.test(value) || /(0[1-9]|[12]\d|3[01])[./-](0[1-9]|1[0-2])/.test(value);
}

function normalizeLeet(value: string): string {
  return [...value.toLowerCase()].map((ch) => LEET[ch] ?? ch).join("");
}

export function analyzePassword(password: string): PasswordAnalysis {
  const length = password.length;
  const lower = /[a-z]/.test(password);
  const upper = /[A-Z]/.test(password);
  const digit = /\d/.test(password);
  const symbol = /[^A-Za-z0-9]/.test(password);
  const classes = [lower, upper, digit, symbol].filter(Boolean).length;

  let charsetSize = 0;
  if (lower) charsetSize += 26;
  if (upper) charsetSize += 26;
  if (digit) charsetSize += 10;
  if (symbol) charsetSize += 33;
  const uniqueChars = new Set(password).size;
  const entropyBits = length > 0 ? Math.round(length * Math.log2(Math.max(charsetSize, 2)) * 10) / 10 : 0;

  const normalized = normalizeLeet(password);
  const asLower = password.toLowerCase();
  const isCommon = COMMON.has(asLower) || COMMON.has(normalized);
  const containsCommonWord = [...COMMON].some((word) => word.length >= 6 && normalized.includes(word));
  const sequence = hasSequence(password);
  const repeat = hasRepeatRun(password);
  const date = hasDate(password);

  let score = 0;
  if (length >= 6) score += 6;
  if (length >= 8) score += 8;
  if (length >= 10) score += 8;
  if (length >= 12) score += 8;
  if (length >= 14) score += 6;
  if (length >= 16) score += 8;
  if (length >= 20) score += 6;
  score += classes * 5;
  if (uniqueChars >= 10) score += 5;
  if (uniqueChars >= 16) score += 4;

  if (isCommon) score = Math.min(score, 6);
  if (containsCommonWord) score -= 14;
  if (sequence) score -= 10;
  if (repeat) score -= 8;
  if (date) score -= 8;
  if (classes === 1) score -= 12;
  if (length < 8) score -= 10;
  if (/^\d+$/.test(password)) score -= 12;
  if (length >= 16 && classes >= 3 && !isCommon) score += 4;

  score = Math.max(0, Math.min(100, Math.round(score)));

  let strength = "Very weak";
  let verdict = "This password would break almost instantly.";
  if (score >= 85) {
    strength = "Excellent";
    verdict = "Strong, long and varied. Keep it unique to this account.";
  } else if (score >= 70) {
    strength = "Strong";
    verdict = "Good password. A longer passphrase would be even safer.";
  } else if (score >= 50) {
    strength = "Fair";
    verdict = "Usable but predictable. Length and variety need work.";
  } else if (score >= 30) {
    strength = "Weak";
    verdict = "Weak. Attackers try patterns like this first.";
  }

  // Pattern-aware entropy: a dictionary word, a keyboard walk or a birth year
  // removes far more guessing work than raw character entropy suggests.
  let effectiveBits = entropyBits;
  if (isCommon) effectiveBits = Math.min(effectiveBits, 12);
  if (containsCommonWord) effectiveBits *= 0.55;
  if (sequence) effectiveBits *= 0.7;
  if (repeat) effectiveBits *= 0.6;
  if (date) effectiveBits *= 0.65;
  effectiveBits = Math.round(effectiveBits * 10) / 10;

  const guesses = Math.pow(2, effectiveBits);
  const crackTimes = {
    online: humanTime(guesses / 10),
    offline: humanTime(guesses / 1e10),
  };

  const checks: PasswordCheck[] = [
    { label: "At least 12 characters", passed: length >= 12, hint: "Use 16+ characters when possible." },
    { label: "Upper and lower case", passed: upper && lower, hint: "Mix letter cases." },
    { label: "Contains a number", passed: digit, hint: "Add digits, but not only at the end." },
    { label: "Contains a symbol", passed: symbol, hint: "Add a symbol such as - _ ! ? %." },
    { label: "Not a known common password", passed: !isCommon, hint: "This appears in public breach lists." },
    { label: "No keyboard or alphabet sequence", passed: !sequence, hint: "Avoid 'qwerty', 'abcd' and '1234'." },
    { label: "No repeated runs", passed: !repeat, hint: "Avoid 'aaa' or 'abcabcabc'." },
    { label: "No obvious year or date", passed: !date, hint: "Dates are easy to guess." },
    { label: "At least 10 unique characters", passed: uniqueChars >= 10, hint: "Repeating the same letters adds little." },
  ];

  const suggestions: string[] = [];
  if (isCommon) suggestions.push("Change this immediately. It is one of the most common passwords in the world.");
  if (length < 12) suggestions.push("Make it longer: join four unrelated words into a passphrase.");
  if (!upper || !lower) suggestions.push("Mix upper and lower case letters.");
  if (!digit) suggestions.push("Add a number that is not part of a year.");
  if (!symbol) suggestions.push("Add one or two symbols in the middle, not only at the end.");
  if (sequence) suggestions.push("Replace sequences such as 'qwerty' or 'abcd' with unrelated words.");
  if (repeat) suggestions.push("Break up repeated characters and repeated blocks.");
  if (date) suggestions.push("Remove birth years and dates.");
  if (containsCommonWord && !isCommon) suggestions.push("A common word inside the password makes it easier to crack.");
  if (suggestions.length === 0) suggestions.push("Store this in a password manager and turn on two-factor authentication.");

  return {
    length,
    entropyBits: effectiveBits,
    charsetSize,
    score,
    strength,
    verdict,
    checks,
    suggestions,
    crackTimes,
    uniqueChars,
    hasCommonPattern: isCommon || containsCommonWord || sequence || repeat || date,
  };
}

export const STRENGTH_SAMPLES = [
  { label: "Weak demo", value: "Summer2024!", note: "Common word plus a year" },
  { label: "Medium demo", value: "BlueTiger42-Rain", note: "Mixed but still guessable" },
  { label: "Strong demo", value: "violet-harbor-canvas-otter-91", note: "Five unrelated words" },
];
