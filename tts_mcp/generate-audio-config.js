import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { parseBuffer } from 'music-metadata';

const audioDir = '/mnt/h/이북나라 작업/002 전자책작업 주문제작/디자인 아트/고졸채용 2025/pdf-mcp/1/audio';
const extfileDir = '/mnt/h/이북나라 작업/002 전자책작업 주문제작/디자인 아트/고졸채용 2025/pdf-mcp/1/ebook/files/editor/files/extfile';
const configOutputPath = '/mnt/h/이북나라 작업/002 전자책작업 주문제작/디자인 아트/고졸채용 2025/pdf-mcp/1/ebook/files/editor/files/audio-config.json';

// 오디오 파일 → 페이지 매핑 규칙
// 1.mp3 → 1p (표지)
// X-Y.mp3 → Yp (우측 페이지)
// 40.mp3 → 40p (뒤표지)
function getTargetPage(filename) {
  const baseName = path.basename(filename, '.mp3');
  if (baseName === '1') return 1;
  if (baseName === '40') return 40;
  const match = baseName.match(/^(\d+)-(\d+)$/);
  if (match) {
    return parseInt(match[2], 10); // 우측 페이지 번호
  }
  return null;
}

// MD5 해시 생성
function generateMD5(buffer) {
  return crypto.createHash('md5').update(buffer).digest('hex');
}

async function main() {
  console.log('Scanning audio directory...');
  const files = await fs.readdir(audioDir);
  const mp3Files = files.filter(f => f.endsWith('.mp3')).sort((a, b) => {
    const aNum = parseInt(a.split('-')[0].replace('.mp3', ''), 10);
    const bNum = parseInt(b.split('-')[0].replace('.mp3', ''), 10);
    return aNum - bNum;
  });

  console.log(`Found ${mp3Files.length} audio files\n`);

  const audioMappings = [];

  for (const filename of mp3Files) {
    const filePath = path.join(audioDir, filename);
    const targetPage = getTargetPage(filename);

    if (targetPage === null) {
      console.log(`Skipping ${filename} - cannot determine target page`);
      continue;
    }

    console.log(`Processing: ${filename} → Page ${targetPage}`);

    // 파일 읽기
    const buffer = await fs.readFile(filePath);

    // MD5 해시 생성
    const md5Hash = generateMD5(buffer);
    const hashFileName = `${md5Hash}.mp3`;

    // 오디오 duration 가져오기
    let duration = 0;
    try {
      const metadata = await parseBuffer(buffer, { mimeType: 'audio/mpeg' });
      duration = metadata.format.duration || 0;
    } catch (e) {
      console.log(`  Warning: Could not read duration for ${filename}`);
    }

    // extfile 폴더로 복사
    const destPath = path.join(extfileDir, hashFileName);
    await fs.copyFile(filePath, destPath);
    console.log(`  Copied to: ${hashFileName}`);
    console.log(`  Duration: ${duration.toFixed(3)}s`);

    audioMappings.push({
      originalName: filename,
      hashFileName: hashFileName,
      targetPage: targetPage,
      duration: parseFloat(duration.toFixed(3)),
      position: targetPage === 1 || targetPage === 40 ? 'cover' : 'right'
    });
  }

  // audio-config.json 생성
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
    mappings: audioMappings
  };

  await fs.writeFile(configOutputPath, JSON.stringify(config, null, 2), 'utf-8');
  console.log(`\nGenerated audio-config.json with ${audioMappings.length} entries`);
  console.log(`Config saved to: ${configOutputPath}`);
}

main().catch(console.error);
