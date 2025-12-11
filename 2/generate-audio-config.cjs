/**
 * Generate audio-config.json for FlipHTML5 audiobook
 * Scans audio folder, extracts duration, creates hash filenames
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Try to use music-metadata if available, otherwise use simple approach
let parseFile;
try {
  const mm = require('music-metadata');
  parseFile = mm.parseFile;
} catch (e) {
  parseFile = null;
}

const AUDIO_DIR = path.join(__dirname, 'audio');
const OUTPUT_DIR = path.join(__dirname, 'ebook', 'files', 'editor', 'files');
const EXTFILE_DIR = path.join(OUTPUT_DIR, 'extfile');

// Generate MD5 hash for filename
function generateHash(filename) {
  return crypto.createHash('md5').update(filename + Date.now() + Math.random()).digest('hex');
}

// Extract target page from filename (e.g., "38-39.mp3" -> 39)
function extractTargetPage(filename) {
  const match = filename.match(/^(\d+)(?:-(\d+))?\.mp3$/i);
  if (match) {
    return match[2] ? parseInt(match[2]) : parseInt(match[1]);
  }
  return null;
}

// Determine position (cover for single page numbers, right for ranges)
function determinePosition(filename) {
  const match = filename.match(/^(\d+)(?:-(\d+))?\.mp3$/i);
  if (match && !match[2]) {
    return 'cover'; // Single page (e.g., 1.mp3)
  }
  return 'right'; // Page range (e.g., 2-3.mp3)
}

// Get MP3 duration using ffprobe or simple estimation
async function getDuration(filePath) {
  if (parseFile) {
    try {
      const metadata = await parseFile(filePath);
      return metadata.format.duration || 0;
    } catch (e) {
      console.warn(`Failed to parse ${filePath}: ${e.message}`);
    }
  }

  // Fallback: estimate based on file size (rough approximation for 128kbps MP3)
  const stats = fs.statSync(filePath);
  const sizeInBits = stats.size * 8;
  const bitrateKbps = 128000; // Assume 128kbps
  return sizeInBits / bitrateKbps;
}

async function main() {
  console.log('Scanning audio directory:', AUDIO_DIR);

  // Get all MP3 files
  const files = fs.readdirSync(AUDIO_DIR)
    .filter(f => f.toLowerCase().endsWith('.mp3'))
    .sort((a, b) => {
      const numA = parseInt(a.match(/\d+/)?.[0] || '0');
      const numB = parseInt(b.match(/\d+/)?.[0] || '0');
      return numA - numB;
    });

  console.log(`Found ${files.length} MP3 files`);

  // Create output directories if they don't exist
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  if (!fs.existsSync(EXTFILE_DIR)) {
    fs.mkdirSync(EXTFILE_DIR, { recursive: true });
  }

  const mappings = [];

  for (const file of files) {
    const filePath = path.join(AUDIO_DIR, file);
    const duration = await getDuration(filePath);
    const hashFileName = generateHash(file) + '.mp3';
    const targetPage = extractTargetPage(file);
    const position = determinePosition(file);

    if (targetPage === null) {
      console.warn(`Skipping ${file}: cannot extract page number`);
      continue;
    }

    mappings.push({
      originalName: file,
      hashFileName: hashFileName,
      targetPage: targetPage,
      duration: Math.round(duration * 1000) / 1000, // Round to 3 decimal places
      position: position
    });

    // Copy file with hash name to extfile directory
    const destPath = path.join(EXTFILE_DIR, hashFileName);
    fs.copyFileSync(filePath, destPath);
    console.log(`Copied: ${file} -> ${hashFileName} (${duration.toFixed(2)}s, page ${targetPage})`);
  }

  // Create audio-config.json
  const config = {
    version: '1.0',
    generated: new Date().toISOString(),
    playerStyle: {
      left: '337px',
      top: '36px',
      width: '205px',
      height: '31px'
    },
    coverPlayerStyle: {
      left: '360px',
      top: '79px',
      width: '205px',
      height: '31px'
    },
    skinId: 13,
    mappings: mappings
  };

  const configPath = path.join(OUTPUT_DIR, 'audio-config.json');
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  console.log(`\nGenerated: ${configPath}`);
  console.log(`Total mappings: ${mappings.length}`);

  // Calculate total duration
  const totalDuration = mappings.reduce((sum, m) => sum + m.duration, 0);
  const mins = Math.floor(totalDuration / 60);
  const secs = Math.floor(totalDuration % 60);
  console.log(`Total duration: ${mins}:${secs < 10 ? '0' : ''}${secs}`);
}

main().catch(console.error);
