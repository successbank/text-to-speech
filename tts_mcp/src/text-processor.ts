import * as fs from 'fs/promises';
import * as path from 'path';
import { glob } from 'glob';
import { TextChunk, DEFAULTS } from './types.js';

export class TextProcessor {
  static readonly MAX_CHARS = DEFAULTS.maxChars;

  // Circled number mappings (①②③... → 1, 2, 3...)
  private static readonly CIRCLED_NUMBERS: Record<string, string> = {
    '①': '1', '②': '2', '③': '3', '④': '4', '⑤': '5',
    '⑥': '6', '⑦': '7', '⑧': '8', '⑨': '9', '⑩': '10',
    '⑪': '11', '⑫': '12', '⑬': '13', '⑭': '14', '⑮': '15',
    '⑯': '16', '⑰': '17', '⑱': '18', '⑲': '19', '⑳': '20',
    '㉑': '21', '㉒': '22', '㉓': '23', '㉔': '24', '㉕': '25',
    '㉖': '26', '㉗': '27', '㉘': '28', '㉙': '29', '㉚': '30',
    '㉛': '31', '㉜': '32', '㉝': '33', '㉞': '34', '㉟': '35',
    '㊱': '36', '㊲': '37', '㊳': '38', '㊴': '39', '㊵': '40',
    '㊶': '41', '㊷': '42', '㊸': '43', '㊹': '44', '㊺': '45',
    '㊻': '46', '㊼': '47', '㊽': '48', '㊾': '49', '㊿': '50',
    // Negative circled numbers
    '❶': '1', '❷': '2', '❸': '3', '❹': '4', '❺': '5',
    '❻': '6', '❼': '7', '❽': '8', '❾': '9', '❿': '10',
    // Parenthesized numbers
    '⑴': '1', '⑵': '2', '⑶': '3', '⑷': '4', '⑸': '5',
    '⑹': '6', '⑺': '7', '⑻': '8', '⑼': '9', '⑽': '10',
    '⑾': '11', '⑿': '12', '⒀': '13', '⒁': '14', '⒂': '15',
    '⒃': '16', '⒄': '17', '⒅': '18', '⒆': '19', '⒇': '20'
  };

  /**
   * Preprocess text for TTS - convert special characters to readable format
   */
  preprocessText(text: string): string {
    let processed = text;

    // Convert circled/special numbers to regular numbers
    for (const [special, regular] of Object.entries(TextProcessor.CIRCLED_NUMBERS)) {
      processed = processed.split(special).join(regular);
    }

    // Remove asterisks (*) - ignore footnote markers
    processed = processed.replace(/\*/g, '');

    // Convert table of contents format (목차 형식 변환)
    processed = this.convertTableOfContents(processed);

    // Convert phone numbers to Korean readable format
    processed = this.convertPhoneNumbersToKorean(processed);

    // Convert dates to readable format
    processed = this.convertDatesToKorean(processed);

    // Convert URLs to readable format
    processed = this.convertUrlsToReadable(processed);

    // Convert mixed Korean/English/numbers for clearer pronunciation
    processed = this.convertMixedTextForClarity(processed);

    // Separate Korean and English for clearer pronunciation
    processed = this.separateKoreanEnglish(processed);

    // Convert table separators for clearer reading
    processed = this.convertTableSeparators(processed);

    // Add line break pauses - 줄바꿈 시 휴지 추가
    processed = this.addLineBreakPauses(processed);

    // Break long sentences for clearer pronunciation
    processed = this.breakLongSentences(processed);

    return processed;
  }

  /**
   * Convert table of contents format for TTS
   * 1-1. 고교 취업연계 장려금 ··· 17 → 1다시1. 고교 취업연계 장려금, 17.
   * - 하이픈을 "다시"로 변환
   * - ··· 페이지번호 뒤에 휴지 추가
   */
  private convertTableOfContents(text: string): string {
    let processed = text;

    // Pattern: 번호-번호. 제목 ··· 페이지 (예: 1-1. 고교 취업연계 장려금 ··· 17)
    processed = processed.replace(
      /(\d+)-(\d+)\.\s*([^·\n]+)\s*·+\s*(\d+)/g,
      (_, num1, num2, title, page) => `${num1}다시${num2}. ${title.trim()}, ${page}페이지.`
    );

    // Pattern: 번호. 제목 ··· 페이지 (예: 머리말 ··· 8)
    processed = processed.replace(
      /([가-힣]+)\s*·+\s*(\d+)/g,
      (_, title, page) => `${title}, ${page}페이지.`
    );

    return processed;
  }

  /**
   * Convert table separators (|) to readable format
   * 일반지원 | 신속지원 → 일반지원, 그리고 신속지원
   */
  private convertTableSeparators(text: string): string {
    // | 구분자를 쉼표와 휴지로 변환
    return text.replace(/\s*\|\s*/g, ', 그리고 ');
  }

  /**
   * Separate Korean and English text for clearer pronunciation
   * 신속지원(Quick-pass) → 신속지원, Quick-pass
   * 한글(English) 패턴을 분리하여 각각 명확하게 발음
   */
  private separateKoreanEnglish(text: string): string {
    let processed = text;

    // Pattern: 한글(English) or 한글(English-text) - 괄호 안 영어를 분리
    // 예: 신속지원(Quick-pass) → 신속지원, Quick-pass
    processed = processed.replace(
      /([가-힣]+)\(([A-Za-z][A-Za-z\-\s]+)\)/g,
      (_, korean, english) => `${korean}, ${english},`
    );

    // Pattern: English(한글) - 영어 뒤 괄호 안 한글
    // 예: TTS(텍스트 음성 변환) → TTS, 텍스트 음성 변환
    processed = processed.replace(
      /([A-Za-z]+)\(([가-힣\s]+)\)/g,
      (_, english, korean) => `${english}, ${korean},`
    );

    // Pattern: 한글English한글 (괄호 없이 붙어있는 경우)
    // 예: 클린사업장clean → 클린사업장, clean
    processed = processed.replace(
      /([가-힣]+)([A-Za-z]{2,})([가-힣]*)/g,
      (match, korean1, english, korean2) => {
        if (korean2) {
          return `${korean1}, ${english}, ${korean2}`;
        }
        return `${korean1}, ${english}`;
      }
    );

    return processed;
  }

  /**
   * Add pauses at line breaks for clear paragraph separation
   */
  private addLineBreakPauses(text: string): string {
    // 연속 줄바꿈(문단 구분)에 더 긴 휴지
    let processed = text.replace(/\n\n+/g, '.\n\n');
    // 단일 줄바꿈에 짧은 휴지
    processed = processed.replace(/\n/g, '.\n');
    // 중복 마침표 정리
    processed = processed.replace(/\.+/g, '.');
    return processed;
  }

  /**
   * Break long sentences at comma positions for clearer pronunciation
   * 긴 문장을 쉼표 위치에서 끊어서 뭉개짐 방지
   */
  private breakLongSentences(text: string): string {
    const lines = text.split('\n');
    const processedLines = lines.map(line => {
      // 50자 이상이고 쉼표가 있는 문장 처리
      if (line.length > 50 && line.includes(',')) {
        // 쉼표 뒤에 짧은 휴지 추가
        return line.replace(/,\s*/g, ',\n');
      }
      return line;
    });
    return processedLines.join('\n');
  }

  /**
   * Convert dates to Korean readable format
   * 2025. 1. 13. ~ 2. 12. → 2025년 1월 13일에서 2월 12일
   * '24. 12. 31. → 24년 12월 31일
   * 2025. 8. → 2025년 8월
   */
  private convertDatesToKorean(text: string): string {
    let processed = text;

    // Pattern: 날짜 범위 - 2025. 1. 13. ~ 2. 12. (년도. 월. 일. ~ 월. 일.)
    processed = processed.replace(
      /(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.\s*~\s*(\d{1,2})\.\s*(\d{1,2})\./g,
      (_, year, month1, day1, month2, day2) => `${year}년 ${month1}월 ${day1}일에서 ${month2}월 ${day2}일`
    );

    // Pattern: 날짜 범위 - 2025. 1. 13. ~ 2025. 2. 12. (년도. 월. 일. ~ 년도. 월. 일.)
    processed = processed.replace(
      /(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.\s*~\s*(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\./g,
      (_, year1, month1, day1, year2, month2, day2) => `${year1}년 ${month1}월 ${day1}일에서 ${year2}년 ${month2}월 ${day2}일`
    );

    // Pattern: '24. 12. 31. (2자리년도. 월. 일.)
    processed = processed.replace(
      /'(\d{2})\.\s*(\d{1,2})\.\s*(\d{1,2})\./g,
      (_, year, month, day) => `${year}년 ${month}월 ${day}일`
    );

    // Pattern: 2025. 12. 31. (4자리년도. 월. 일.)
    processed = processed.replace(
      /(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\./g,
      (_, year, month, day) => `${year}년 ${month}월 ${day}일`
    );

    // Pattern: 2025. 8. or 2025.8. (년도. 월.)
    processed = processed.replace(
      /(\d{4})\.\s*(\d{1,2})\./g,
      (_, year, month) => `${year}년 ${month}월`
    );

    // Pattern: '24. 12. (2자리년도. 월.)
    processed = processed.replace(
      /'(\d{2})\.\s*(\d{1,2})\./g,
      (_, year, month) => `${year}년 ${month}월`
    );

    // Pattern: 나이/숫자 범위 - 19 ~ 34세, 19~34세 → 19에서 34세
    processed = processed.replace(
      /(\d+)\s*~\s*(\d+)(세|살|명|개|원|만원|억원|%|퍼센트)/g,
      (_, num1, num2, unit) => `${num1}에서 ${num2}${unit}`
    );

    return processed;
  }

  /**
   * Convert mixed Korean/English/numbers text for clearer TTS pronunciation
   * TOEIC 730점 → TOEIC, 730점
   * TOEFL IBT 82점 → TOEFL IBT, 82점
   * OPIcIM2 → OPIc IM2
   * 공인어학성적(영어) → 공인어학성적, 영어,
   */
  private convertMixedTextForClarity(text: string): string {
    let processed = text;

    // Pattern: 한글 뒤 괄호 안 짧은 한글 (공인어학성적(영어), 지원대상(청년) 등)
    // 괄호 앞뒤에 휴지 추가하여 또박또박 읽기
    processed = processed.replace(
      /([가-힣]+)\(([가-힣]{1,5})\)/g,
      (_, before, inside) => `${before}, ${inside},`
    );

    // Pattern: 영어약어 + 숫자 + 단위 (TOEIC 730점, TOEFL IBT 82점)
    // 영어와 숫자 사이에 휴지 추가
    processed = processed.replace(
      /([A-Z]{2,}(?:\s+[A-Z]+)?)\s+(\d+)(점|점수|급|등급)/g,
      (_, abbr, num, unit) => `${abbr}, ${num}${unit}`
    );

    // Pattern: OPIc 등급 (OPIcIM2, OPIc IM2 등)
    processed = processed.replace(
      /OPIc\s*([A-Z]+)(\d*)/gi,
      (_, level, num) => `OPIc, ${level}${num}`
    );

    // Pattern: 괄호 안의 여러 항목들 - 쉼표로 구분된 항목들 사이에 휴지
    // (TOEFL IBT 82점, NEW TEPS 277점, ...)
    processed = processed.replace(
      /\(([^)]+)\)/g,
      (match, content) => {
        // 이미 처리된 짧은 한글 괄호는 스킵
        if (/^[가-힣]{1,5}$/.test(content)) {
          return match;
        }
        // 괄호 안 내용의 쉼표 뒤에 휴지 추가
        const processedContent = content.replace(/,\s*/g, '. ');
        return `, ${processedContent},`;
      }
    );

    // Pattern: 영어 대문자 약어 뒤 숫자가 바로 붙은 경우 (VFX2, ICT3 등)
    processed = processed.replace(
      /([A-Z]{2,})(\d+)/g,
      (_, abbr, num) => `${abbr} ${num}`
    );

    return processed;
  }

  /**
   * Convert URLs to readable format
   * clean.kosha.or.kr → clean 점 kosha 점 or 점 kr
   */
  private convertUrlsToReadable(text: string): string {
    let processed = text;

    // Pattern: 괄호 안의 URL - 괄호 제거하고 읽기 쉽게 변환
    processed = processed.replace(
      /\(([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+)\)/g,
      (_, url) => {
        const readable = url.replace(/\./g, ' 점 ');
        return `, ${readable},`;
      }
    );

    // Pattern: 일반 URL (http:// 또는 https:// 포함)
    processed = processed.replace(
      /https?:\/\/([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+)/g,
      (_, domain) => {
        const readable = domain.replace(/\./g, ' 점 ');
        return readable;
      }
    );

    // Pattern: 괄호 없는 도메인 (xxx.xxx.xxx 형식, 최소 2개의 점)
    processed = processed.replace(
      /([a-zA-Z0-9-]+\.[a-zA-Z0-9-]+\.[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*)/g,
      (match) => {
        return match.replace(/\./g, ' 점 ');
      }
    );

    return processed;
  }

  /**
   * Convert year to Korean (2025 → 이천이십오년)
   */
  private yearToKorean(year: string): string {
    const y = parseInt(year);
    const thousands = Math.floor(y / 1000);
    const hundreds = Math.floor((y % 1000) / 100);
    const tens = Math.floor((y % 100) / 10);
    const ones = y % 10;

    let result = '';

    const numKorean = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];

    if (thousands > 0) {
      result += (thousands === 1 ? '' : numKorean[thousands]) + '천';
    }
    if (hundreds > 0) {
      result += (hundreds === 1 ? '' : numKorean[hundreds]) + '백';
    }
    if (tens > 0) {
      result += (tens === 1 ? '' : numKorean[tens]) + '십';
    }
    if (ones > 0) {
      result += numKorean[ones];
    }

    return result + '년';
  }

  /**
   * Convert month to Korean (8 → 팔월)
   */
  private monthToKorean(month: string): string {
    const m = parseInt(month);
    const monthNames = ['', '일월', '이월', '삼월', '사월', '오월', '유월', '칠월', '팔월', '구월', '시월', '십일월', '십이월'];
    return monthNames[m] || month + '월';
  }

  /**
   * Convert digit to Korean pronunciation
   */
  private digitToKorean(digit: string): string {
    const koreanDigits: Record<string, string> = {
      '0': '공',
      '1': '일',
      '2': '이',
      '3': '삼',
      '4': '사',
      '5': '오',
      '6': '육',
      '7': '칠',
      '8': '팔',
      '9': '구'
    };
    return koreanDigits[digit] || digit;
  }

  /**
   * Convert 4-digit number to Korean with natural grouping (2+2)
   * 1599 → 일오 구구, 8297 → 팔이 구칠
   */
  private fourDigitToKorean(numStr: string): string {
    if (numStr.length !== 4) return this.simpleNumberToKorean(numStr);

    const first = numStr.substring(0, 2);
    const second = numStr.substring(2, 4);

    const firstKorean = first.split('').map(d => this.digitToKorean(d)).join('');
    const secondKorean = second.split('').map(d => this.digitToKorean(d)).join('');

    return `${firstKorean}에 ${secondKorean}`;
  }

  /**
   * Simple number to Korean (each digit)
   */
  private simpleNumberToKorean(numStr: string): string {
    return numStr.split('').map(d => this.digitToKorean(d)).join(' ');
  }

  /**
   * Convert phone numbers to Korean readable format with natural pauses
   * 1544-3088 → 일오사사, 삼공팔팔
   * 괄호 안 전화번호는 괄호를 제거하고 앞에 쉼표로 연결
   */
  private convertPhoneNumbersToKorean(text: string): string {
    let processed = text;

    // Pattern: 괄호 안의 4자리-4자리 전화번호 (대표번호)
    // 대표번호(1544-3088) → 대표번호, 일오사사, 삼공팔팔
    processed = processed.replace(
      /\((\d{4})-(\d{4})\)/g,
      (_, p1, p2) => {
        const part1 = this.fourDigitToKoreanSimple(p1);
        const part2 = this.fourDigitToKoreanSimple(p2);
        return `, ${part1}, ${part2}`;
      }
    );

    // Pattern: 괄호 안의 02-1234-5678, 010-1234-5678
    processed = processed.replace(
      /\((\d{2,3})-(\d{3,4})-(\d{4})\)/g,
      (_, p1, p2, p3) => {
        const part1 = this.simpleNumberToKorean(p1);
        const part2 = this.fourDigitToKoreanSimple(p2.padStart(4, '0').slice(-4));
        const part3 = this.fourDigitToKoreanSimple(p3);
        return `, ${part1}, ${part2}, ${part3}`;
      }
    );

    // Pattern: 괄호 없는 02-1234-5678, 010-1234-5678 (2~3자리-3~4자리-4자리)
    // 텍스트와 전화번호 사이에 휴지(pause) 추가
    processed = processed.replace(
      /([가-힣]+)\s+(\d{2,3})-(\d{3,4})-(\d{4})/g,
      (_, text, p1, p2, p3) => {
        const part1 = this.simpleNumberToKorean(p1);
        const part2 = this.fourDigitToKoreanSimple(p2.padStart(4, '0').slice(-4));
        const part3 = this.fourDigitToKoreanSimple(p3);
        return `${text}. ${part1}, ${part2}, ${part3}`;
      }
    );

    // Pattern: 괄호 없는 02-1234-5678 (텍스트 없이 전화번호만)
    processed = processed.replace(
      /(?<![가-힣]\s)(\d{2,3})-(\d{3,4})-(\d{4})/g,
      (_, p1, p2, p3) => {
        const part1 = this.simpleNumberToKorean(p1);
        const part2 = this.fourDigitToKoreanSimple(p2.padStart(4, '0').slice(-4));
        const part3 = this.fourDigitToKoreanSimple(p3);
        return `${part1}, ${part2}, ${part3}`;
      }
    );

    // Pattern: 괄호 없는 1599-8297 (4자리-4자리) - 대표번호
    processed = processed.replace(
      /(\d{4})-(\d{4})/g,
      (_, p1, p2) => {
        const part1 = this.fourDigitToKoreanSimple(p1);
        const part2 = this.fourDigitToKoreanSimple(p2);
        return `${part1}, ${part2}`;
      }
    );

    return processed;
  }

  /**
   * Convert 4-digit number to Korean (simple, no separator)
   * 1544 → 일오사사
   */
  private fourDigitToKoreanSimple(numStr: string): string {
    return numStr.split('').map(d => this.digitToKorean(d)).join('');
  }

  /**
   * Read text content from a file
   */
  async readTextFile(filePath: string): Promise<string> {
    try {
      // Resolve absolute path
      const absolutePath = path.isAbsolute(filePath)
        ? filePath
        : path.resolve(process.cwd(), filePath);

      const content = await fs.readFile(absolutePath, 'utf-8');
      return content;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(`File not found: ${filePath}`);
      }
      throw error;
    }
  }

  /**
   * Split text into chunks that fit within the API limit
   * Tries to split at sentence boundaries when possible
   */
  splitIntoChunks(text: string, maxLength: number = TextProcessor.MAX_CHARS): TextChunk[] {
    if (text.length <= maxLength) {
      return [{
        content: text,
        index: 0,
        isLast: true
      }];
    }

    const chunks: TextChunk[] = [];
    let remainingText = text;
    let index = 0;

    while (remainingText.length > 0) {
      let chunk: string;

      if (remainingText.length <= maxLength) {
        chunk = remainingText;
        remainingText = '';
      } else {
        // Try to find a good split point (sentence end, paragraph, or space)
        let splitIndex = this.findSplitPoint(remainingText, maxLength);
        chunk = remainingText.substring(0, splitIndex).trim();
        remainingText = remainingText.substring(splitIndex).trim();
      }

      chunks.push({
        content: chunk,
        index: index,
        isLast: remainingText.length === 0
      });
      index++;
    }

    return chunks;
  }

  /**
   * Find the best point to split text
   */
  private findSplitPoint(text: string, maxLength: number): number {
    const searchText = text.substring(0, maxLength);

    // Try to split at paragraph (double newline)
    const paragraphEnd = searchText.lastIndexOf('\n\n');
    if (paragraphEnd > maxLength * 0.5) {
      return paragraphEnd + 2;
    }

    // Try to split at sentence end (. ! ?)
    const sentenceEndRegex = /[.!?]\s+/g;
    let lastSentenceEnd = -1;
    let match;
    while ((match = sentenceEndRegex.exec(searchText)) !== null) {
      if (match.index + match[0].length <= maxLength) {
        lastSentenceEnd = match.index + match[0].length;
      }
    }
    if (lastSentenceEnd > maxLength * 0.5) {
      return lastSentenceEnd;
    }

    // Try to split at newline
    const newlineEnd = searchText.lastIndexOf('\n');
    if (newlineEnd > maxLength * 0.5) {
      return newlineEnd + 1;
    }

    // Try to split at space
    const spaceEnd = searchText.lastIndexOf(' ');
    if (spaceEnd > maxLength * 0.5) {
      return spaceEnd + 1;
    }

    // Fall back to hard split at maxLength
    return maxLength;
  }

  /**
   * Get all text files in a directory matching a pattern
   */
  async getTextFilesInDirectory(directory: string, pattern: string = '*.txt'): Promise<string[]> {
    try {
      const absoluteDir = path.isAbsolute(directory)
        ? directory
        : path.resolve(process.cwd(), directory);

      // Check if directory exists
      const stat = await fs.stat(absoluteDir);
      if (!stat.isDirectory()) {
        throw new Error(`Not a directory: ${directory}`);
      }

      const fullPattern = path.join(absoluteDir, pattern);
      const files = await glob(fullPattern, { nodir: true });

      // Sort files naturally (handles numeric filenames like 2-3.txt, 4-5.txt)
      return files.sort((a, b) => {
        const nameA = path.basename(a);
        const nameB = path.basename(b);
        return nameA.localeCompare(nameB, undefined, { numeric: true });
      });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(`Directory not found: ${directory}`);
      }
      throw error;
    }
  }

  /**
   * Validate text for TTS
   */
  validateText(text: string): { valid: boolean; message?: string; charCount: number } {
    if (!text || text.trim().length === 0) {
      return {
        valid: false,
        message: 'Text is empty or contains only whitespace',
        charCount: 0
      };
    }

    const charCount = text.length;

    if (charCount > TextProcessor.MAX_CHARS) {
      return {
        valid: true, // Still valid, but will need chunking
        message: `Text exceeds ${TextProcessor.MAX_CHARS} characters (${charCount}). Will be split into multiple parts.`,
        charCount
      };
    }

    return {
      valid: true,
      charCount
    };
  }

  /**
   * Get filename without extension
   */
  getBaseName(filePath: string): string {
    return path.basename(filePath, path.extname(filePath));
  }
}
