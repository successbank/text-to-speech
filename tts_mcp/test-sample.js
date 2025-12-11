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

async function generateSample() {
  const filePath = '/mnt/h/이북나라 작업/002 전자책작업 주문제작/디자인 아트/고졸채용 2025/pdf-mcp/1/22-23.txt';

  console.log('Reading file...');
  const rawText = await textProcessor.readTextFile(filePath);

  console.log('Preprocessing text...');
  const processedText = textProcessor.preprocessText(rawText);

  console.log('--- Processed Text Preview ---');
  console.log(processedText.substring(0, 1000));
  console.log('--- End Preview ---');

  console.log('Generating audio with volume boost...');
  const chunks = textProcessor.splitIntoChunks(processedText);

  const results = await ttsClient.synthesizeChunks(
    chunks,
    { model: 'tts-1-hd', voice: 'alloy', speed: 0.85, format: 'mp3' },
    '22-23_sample_v7'
  );

  console.log('Done!');
  console.log('Output files:');
  for (const r of results) {
    console.log(`  - ${r.outputPath}`);
  }
}

generateSample().catch(console.error);
