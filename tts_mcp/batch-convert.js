import { TTSClient } from './dist/tts-client.js';
import { TextProcessor } from './dist/text-processor.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.error('OPENAI_API_KEY not found');
  process.exit(1);
}

const outputDir = path.resolve(__dirname, 'output');
const ttsClient = new TTSClient(OPENAI_API_KEY, outputDir, 1.3); // 30% 볼륨 증폭
const textProcessor = new TextProcessor();

const inputDir = '/mnt/h/이북나라 작업/002 전자책작업 주문제작/디자인 아트/고졸채용 2025/pdf-mcp/1';

async function batchConvert() {
  console.log('Getting text files...');
  const files = await textProcessor.getTextFilesInDirectory(inputDir, '*.txt');

  console.log(`Found ${files.length} files to convert\n`);

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < files.length; i++) {
    const filePath = files[i];
    const baseName = textProcessor.getBaseName(filePath);

    console.log(`[${i + 1}/${files.length}] Converting: ${baseName}.txt`);

    try {
      const rawText = await textProcessor.readTextFile(filePath);
      const processedText = textProcessor.preprocessText(rawText);
      const chunks = textProcessor.splitIntoChunks(processedText);

      const results = await ttsClient.synthesizeChunks(
        chunks,
        { model: 'tts-1-hd', voice: 'alloy', speed: 0.85, format: 'mp3' },
        baseName
      );

      console.log(`  ✓ Done: ${results.map(r => path.basename(r.outputPath)).join(', ')}`);
      successCount++;
    } catch (error) {
      console.error(`  ✗ Error: ${error.message}`);
      failCount++;
    }
  }

  console.log(`\n========================================`);
  console.log(`Batch conversion complete!`);
  console.log(`Success: ${successCount} / ${files.length}`);
  console.log(`Failed: ${failCount}`);
  console.log(`Output directory: ${outputDir}`);
}

batchConvert().catch(console.error);
