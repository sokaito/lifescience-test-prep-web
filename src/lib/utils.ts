/**
 * Utility function to shuffle an array in place (returns a new shuffled array)
 */
export function shuffleArray<T>(array: T[]): T[] {
  if (!array || !Array.isArray(array)) return [];
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Standardizes a string for comparison by trimming and converting to lowercase.
 */
export function normalizeString(val: string | null | undefined): string {
  return (val || "").toString().trim().toLowerCase();
}

/**
 * Compares a user's answer with the correct answer, supporting wildcards (*), case-insensitivity, and numerical equivalence.
 */
export function compareAnswers(user: string | null | undefined, correct: string | null | undefined): boolean {
  const normUser = (user || "").toString().trim().toLowerCase();
  const normCorrect = (correct || "").toString().trim().toLowerCase();
  
  if (!normCorrect) return false;
  if (normCorrect === "*") return normUser !== "";
  if (normUser === normCorrect) return true;

  // Support multiple valid answers (e.g. "Option A || Option B" or "(A) ... ; (D) ...")
  if (normCorrect.includes("||")) {
    return normCorrect.split("||").some((part) => compareAnswers(user, part.trim()));
  }
  if (normCorrect.includes(" ; ")) {
    return normCorrect.split(" ; ").some((part) => compareAnswers(user, part.trim()));
  }
  
  // Try strict numerical comparison ONLY when both entire strings are pure numbers
  const numRegex = /^-?(?:\d+\.?\d*|\.\d+)$/;
  if (numRegex.test(normUser) && numRegex.test(normCorrect)) {
    return Number(normUser) === Number(normCorrect);
  }
  
  return false;
}

function parseLetteredItems(str: string): string[] {
  const items: string[] = [];
  const regex = /(?:^|\s)\(?([P-Zp-z])[\.\-\)]\s*(.+?)(?=\s*\(?[P-Zp-z][\.\-\)]\s*|\s*(?:Column|Group|List|Medium|Table)[\s\-]*(?:II|B|2|Y)\b|\s*\(?1[\.\-\)]\s*|$)/gi;
  let match;
  while ((match = regex.exec(str)) !== null) {
    let content = match[2].trim();
    if (content.endsWith(',') || content.endsWith('.')) {
      content = content.slice(0, -1).trim();
    }
    if (content) items.push(content);
  }
  return items;
}

function parseNumberedItems(str: string): string[] {
  const items: string[] = [];
  const regex = /(?:^|\s)\(?(\d+)[\.\-\)]\s*(.+?)(?=\s*\(?\d+[\.\-\)]\s*|$)/gi;
  let match;
  while ((match = regex.exec(str)) !== null) {
    let content = match[2].trim();
    if (content.endsWith(',') || content.endsWith('.')) {
      content = content.slice(0, -1).trim();
    }
    if (content) items.push(content);
  }
  return items;
}

function parseRomanItems(str: string): string[] {
  const items: string[] = [];
  const regex = /(?:^|\s)\(?((?:iv|iii|ii|i|v|IV|III|II|I|V))[\.\-\)]\s*(.+?)(?=\s*\(?(?:iv|iii|ii|i|v|IV|III|II|I|V)[\.\-\)]\s*|$)/g;
  let match;
  while ((match = regex.exec(str)) !== null) {
    let content = match[2].trim();
    if (content.endsWith(',') || content.endsWith('.')) {
      content = content.slice(0, -1).trim();
    }
    if (content) items.push(content);
  }
  return items;
}

export interface ParsedMatchQuestion {
  preamble: string;
  list_1: string[];
  list_2: string[];
  col1Header?: string;
  col2Header?: string;
}

/**
 * Automatically formats statement-based questions (P., Q., R., S.) and 
 * matching columns into clean point-by-point lines at runtime for future questions.
 */
export function formatQuestionStatements(qText: string): string {
  if (!qText || typeof qText !== "string") return qText;

  let text = qText.replace(/\r\n/g, "\n").trim();

  // 0. Heal accidental mid-sentence OCR line breaks (line ends with word/comma and next line starts with lowercase word)
  text = text.replace(/([a-zA-Z0-9,;])\n([a-z])/g, "$1 $2");

  // 1. Separate Group / Column / Medium / List headers with double newlines
  text = text.replace(/([^\n])\s*((?:Group|Column|Medium|List|Table)\s*I(?:\s*\([^)]+\))?\s*:)/gi, "$1\n\n$2");
  text = text.replace(/([^\n])\s*((?:Group|Column|Medium|List|Table)\s*II(?:\s*\([^)]+\))?\s*:)/gi, "$1\n\n$2");

  // 2. Format P. Q. R. S. (T. U.) items onto separate lines if clustered together
  if (/\bP\.\s+.+?\bQ\.\s+.+?\bR\.\s+.+?\bS\.\s+/.test(text)) {
    text = text.replace(/([^\n])\s*\bP\.\s+/g, "$1\n\nP. ");
    text = text.replace(/([^\n])\s*\bQ\.\s+/g, "$1\nQ. ");
    text = text.replace(/([^\n])\s*\bR\.\s+/g, "$1\nR. ");
    text = text.replace(/([^\n])\s*\bS\.\s+/g, "$1\nS. ");
    text = text.replace(/([^\n])\s*\bT\.\s+/g, "$1\nT. ");
    text = text.replace(/([^\n])\s*\bU\.\s+/g, "$1\nU. ");
  }

  // 3. Format A. B. C. D. statement items onto separate lines when clustered
  if (/\bA\.\s+.+?\bB\.\s+.+?\bC\.\s+/.test(text)) {
    text = text.replace(/([^\n])\s*\bA\.\s+/g, "$1\n\nA. ");
    text = text.replace(/([^\n])\s*\bB\.\s+/g, "$1\nB. ");
    text = text.replace(/([^\n])\s*\bC\.\s+/g, "$1\nC. ");
    text = text.replace(/([^\n])\s*\bD\.\s+/g, "$1\nD. ");
    text = text.replace(/([^\n])\s*\bE\.\s+/g, "$1\nE. ");
  }

  // 4. Format (i) (ii) (iii) (iv) items onto separate lines when clustered
  if (/\(i\)\s+.+?\(ii\)\s+.+?\(iii\)\s+/.test(text)) {
    text = text.replace(/([^\n])\s*\(i\)\s+/g, "$1\n\n(i) ");
    text = text.replace(/([^\n])\s*\(ii\)\s+/g, "$1\n(ii) ");
    text = text.replace(/([^\n])\s*\(iii\)\s+/g, "$1\n(iii) ");
    text = text.replace(/([^\n])\s*\(iv\)\s+/g, "$1\n(iv) ");
  }

  // 5. Format 1. 2. 3. 4. items onto separate lines if clustered in matching / statement lists
  if (/(?:Group\s*II|Column\s*II|Medium\s*II|List\s*II|statements|features|properties|below|following)[\s\S]*?\b1\.\s+[\s\S]+?\b2\.\s+[\s\S]+?\b3\.\s+/i.test(text)) {
    text = text.replace(/([^\n])\s*\b1\.\s+/g, "$1\n1. ");
    text = text.replace(/([^\n])\s*\b2\.\s+/g, "$1\n2. ");
    text = text.replace(/([^\n])\s*\b3\.\s+/g, "$1\n3. ");
    text = text.replace(/([^\n])\s*\b4\.\s+/g, "$1\n4. ");
    text = text.replace(/([^\n])\s*\b5\.\s+/g, "$1\n5. ");
    text = text.replace(/([^\n])\s*\b6\.\s+/g, "$1\n6. ");
    text = text.replace(/([^\n])\s*\b7\.\s+/g, "$1\n7. ");
  }

  return text.replace(/\n{3,}/g, "\n\n").trim();
}

function stripLayoutHtml(str: string): string {
  return str
    .replace(/<div[^>]*>/gi, "\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<span[^>]*>/gi, " ")
    .replace(/<\/span>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/ {2,}/g, " ")
    .trim();
}

/**
 * Parses Column/Group/Medium/List I and II match questions at runtime into dynamic list components.
 */
export function parseColumnMatchQuestion(rawText: string): ParsedMatchQuestion | null {
  if (!rawText) return null;
  const qText = stripLayoutHtml(rawText);

  const col1Regex = /((?:Column|Group|Medium|List|Table)[\s\-]*(?:I|A|1|X)(?:\s*\([^)]+\))?)\s*(?::|\s+)/i;
  const col2Regex = /((?:Column|Group|Medium|List|Table)[\s\-]*(?:II|B|2|Y)(?:\s*\([^)]+\))?)\s*(?::|\s+)/i;

  const col1Match = qText.match(col1Regex);
  const col2Match = qText.match(col2Regex);

  if (col1Match && col2Match) {
    const col1Idx = col1Match.index;
    const col2Idx = col2Match.index;

    if (col1Idx !== undefined && col2Idx !== undefined && col1Idx < col2Idx) {
      const preamble = qText.substring(0, col1Idx).trim();
      const col1Header = col1Match[1]?.trim() || "List I";
      const col2Header = col2Match[1]?.trim() || "List II";
      const betweenHeaders = qText.substring(col1Idx + col1Match[0].length, col2Idx).trim();
      const afterCol2 = qText.substring(col2Idx + col2Match[0].length).trim();

      // Case A: Side-by-side headers ("Group-I  Group-II  (P) ... (i) ... (Q) ... (ii) ...")
      if (betweenHeaders.length === 0 && afterCol2.length > 0) {
        const list_1: string[] = [];
        const list_2: string[] = [];
        const interleavedRegex = /\(?([P-Zp-z])[\.\)\-]\s*([^\n]+?)\s+\(?((?:iv|iii|ii|i|v|IV|III|II|I|V|\d+))[\.\)\-]\s*([^\n]+?)(?=\s*\(?[P-Zp-z][\.\)\-]|\s*$)/g;
        let m;
        while ((m = interleavedRegex.exec(afterCol2)) !== null) {
          list_1.push(m[2].trim().replace(/[,\.]$/, ""));
          list_2.push(m[4].trim().replace(/[,\.]$/, ""));
        }
        if (list_1.length >= 2 && list_2.length >= 2) {
          return { preamble, list_1, list_2, col1Header, col2Header };
        }
      }

      // Case B: Sequential blocks ("Group-I: P. ... Q. ... Group-II: 1. ... 2. ...")
      const col1Str = qText.substring(col1Idx, col2Idx).trim();
      const col2Str = qText.substring(col2Idx).trim();

      let list_1 = parseLetteredItems(col1Str);
      if (list_1.length < 2) list_1 = parseNumberedItems(col1Str);
      let list_2 = parseNumberedItems(col2Str);
      if (list_2.length < 2) list_2 = parseRomanItems(col2Str);

      if (list_1.length >= 2 && list_2.length >= 2) {
        return { preamble, list_1, list_2, col1Header, col2Header };
      }
    }
  }

  // Fallback: match "Header1: P. ... Q. ... R. ... S. ... Header2: 1. ... 2. ... 3. ... 4. ..."
  const pMatch = qText.match(/(?:([A-Z][A-Za-z0-9\s\-()]{2,45}):\s*)?(?:\(P\)|P[\.\)])\s+/);
  if (pMatch && pMatch.index !== undefined) {
    const afterP = qText.substring(pMatch.index);
    const numMatch = afterP.match(/(?:([A-Z][A-Za-z0-9\s\-()]{2,45}):\s*)?(?:\(1\)|1[\.\)]|\(i\)|i[\.\)])\s+/);
    if (numMatch && numMatch.index !== undefined && /(?:\(Q\)|Q[\.\)])\s+/.test(afterP.substring(0, numMatch.index))) {
      const col1Start = pMatch.index;
      const col2Start = col1Start + numMatch.index;
      const preamble = qText.substring(0, col1Start).trim();
      const col1Str = qText.substring(col1Start, col2Start).trim();
      const col2Str = qText.substring(col2Start).trim();

      const col1Header = pMatch[1]?.trim() || "List I";
      const col2Header = numMatch[1]?.trim() || "List II";

      const list_1 = parseLetteredItems(col1Str);
      let list_2 = parseNumberedItems(col2Str);
      if (list_2.length < 2) list_2 = parseRomanItems(col2Str);

      if (list_1.length >= 2 && list_2.length >= 2) {
        return { preamble, list_1, list_2, col1Header, col2Header };
      }
    }
  }

  return null;
}


