#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool
} from '@modelcontextprotocol/sdk/types.js';
import * as path from 'path';
import dotenv from 'dotenv';
import { TTSClient } from './tts-client.js';
import { TextProcessor } from './text-processor.js';
import {
  TTSModel,
  TTSVoice,
  AudioFormat,
  BatchResult,
  VOICE_DESCRIPTIONS,
  DEFAULTS,
  VALID_MODELS,
  VALID_VOICES,
  VALID_FORMATS
} from './types.js';

// Load environment variables
dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.error('Error: OPENAI_API_KEY environment variable is required');
  process.exit(1);
}

// Get the directory where the script is located
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outputDir = path.resolve(__dirname, '..', 'output');

// Initialize components
const ttsClient = new TTSClient(OPENAI_API_KEY, outputDir);
const textProcessor = new TextProcessor();

// Define MCP tools
const tools: Tool[] = [
  {
    name: 'text_to_speech',
    description: 'Convert text to speech audio using OpenAI TTS API. Supports multiple voices and models.',
    inputSchema: {
      type: 'object',
      properties: {
        text: {
          type: 'string',
          description: 'Text to convert to speech (max 4096 characters)'
        },
        voice: {
          type: 'string',
          enum: VALID_VOICES,
          description: 'Voice to use: alloy (neutral), echo (warm), fable (expressive), onyx (deep), nova (energetic), shimmer (clear)',
          default: DEFAULTS.voice
        },
        model: {
          type: 'string',
          enum: VALID_MODELS,
          description: 'TTS model: tts-1 (fast, lower quality) or tts-1-hd (slower, higher quality)',
          default: DEFAULTS.model
        },
        speed: {
          type: 'number',
          description: 'Speech speed (0.25 to 4.0, default: 1.0)',
          default: DEFAULTS.speed,
          minimum: 0.25,
          maximum: 4.0
        },
        format: {
          type: 'string',
          enum: VALID_FORMATS,
          description: 'Audio output format',
          default: DEFAULTS.format
        },
        output_filename: {
          type: 'string',
          description: 'Output filename without extension. If not provided, generates timestamp-based name'
        }
      },
      required: ['text']
    }
  },
  {
    name: 'file_to_speech',
    description: 'Read a text file and convert its content to speech audio. Automatically handles long texts by splitting into multiple files.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the text file (absolute or relative)'
        },
        voice: {
          type: 'string',
          enum: VALID_VOICES,
          description: 'Voice to use for speech generation',
          default: DEFAULTS.voice
        },
        model: {
          type: 'string',
          enum: VALID_MODELS,
          description: 'TTS model: tts-1 (fast) or tts-1-hd (high quality)',
          default: DEFAULTS.model
        },
        speed: {
          type: 'number',
          description: 'Speech speed (0.25 to 4.0)',
          default: DEFAULTS.speed
        },
        format: {
          type: 'string',
          enum: VALID_FORMATS,
          description: 'Audio output format',
          default: DEFAULTS.format
        },
        output_filename: {
          type: 'string',
          description: 'Output filename without extension. Defaults to input filename'
        }
      },
      required: ['path']
    }
  },
  {
    name: 'batch_files_to_speech',
    description: 'Convert multiple text files in a directory to speech audio files.',
    inputSchema: {
      type: 'object',
      properties: {
        directory: {
          type: 'string',
          description: 'Path to directory containing text files'
        },
        file_pattern: {
          type: 'string',
          description: 'File pattern to match (e.g., "*.txt")',
          default: '*.txt'
        },
        voice: {
          type: 'string',
          enum: VALID_VOICES,
          description: 'Voice to use for all files',
          default: DEFAULTS.voice
        },
        model: {
          type: 'string',
          enum: VALID_MODELS,
          description: 'TTS model to use',
          default: DEFAULTS.model
        },
        speed: {
          type: 'number',
          description: 'Speech speed (0.25 to 4.0)',
          default: DEFAULTS.speed
        },
        format: {
          type: 'string',
          enum: VALID_FORMATS,
          description: 'Audio output format',
          default: DEFAULTS.format
        }
      },
      required: ['directory']
    }
  },
  {
    name: 'list_voices',
    description: 'List all available TTS voices with their characteristics and descriptions.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'generate_voice_samples',
    description: 'Generate audio samples for all 6 voices to help you choose. Creates one MP3 file per voice with the same sample text.',
    inputSchema: {
      type: 'object',
      properties: {
        sample_text: {
          type: 'string',
          description: 'Custom text for voice samples. If not provided, uses default Korean sample text.',
          default: '안녕하세요. 저는 OpenAI의 TTS 음성입니다. 이 샘플을 들으시고 마음에 드는 목소리를 선택해 주세요.'
        },
        model: {
          type: 'string',
          enum: VALID_MODELS,
          description: 'TTS model to use for samples',
          default: DEFAULTS.model
        }
      },
      required: []
    }
  }
];

// Create MCP server
const server = new Server(
  {
    name: 'tts-mcp',
    version: '1.0.0'
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

// Handle list_tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Handle call_tool request
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'text_to_speech': {
        const {
          text: rawText,
          voice = DEFAULTS.voice,
          model = DEFAULTS.model,
          speed = DEFAULTS.speed,
          format = DEFAULTS.format,
          output_filename
        } = args as {
          text: string;
          voice?: TTSVoice;
          model?: TTSModel;
          speed?: number;
          format?: AudioFormat;
          output_filename?: string;
        };

        // Preprocess text (convert circled numbers to regular numbers)
        const text = textProcessor.preprocessText(rawText);

        // Check if text needs chunking
        const validation = textProcessor.validateText(text);
        if (!validation.valid) {
          return {
            content: [{ type: 'text', text: `Error: ${validation.message}` }],
            isError: true
          };
        }

        const chunks = textProcessor.splitIntoChunks(text);

        if (chunks.length === 1) {
          const result = await ttsClient.synthesize(text, { model, voice, speed, format }, output_filename);
          return {
            content: [{
              type: 'text',
              text: `Audio generated successfully!\n\nOutput: ${result.outputPath}\nVoice: ${result.voice}\nModel: ${result.model}\nFormat: ${result.format}\nText length: ${result.textLength} characters`
            }]
          };
        } else {
          const baseFilename = output_filename || `tts_${Date.now()}`;
          const results = await ttsClient.synthesizeChunks(chunks, { model, voice, speed, format }, baseFilename);

          const outputFiles = results.map(r => r.outputPath).join('\n  - ');
          return {
            content: [{
              type: 'text',
              text: `Audio generated successfully! (Split into ${results.length} parts due to length)\n\nOutput files:\n  - ${outputFiles}\nVoice: ${voice}\nModel: ${model}\nFormat: ${format}\nTotal text length: ${text.length} characters`
            }]
          };
        }
      }

      case 'file_to_speech': {
        const {
          path: filePath,
          voice = DEFAULTS.voice,
          model = DEFAULTS.model,
          speed = DEFAULTS.speed,
          format = DEFAULTS.format,
          output_filename
        } = args as {
          path: string;
          voice?: TTSVoice;
          model?: TTSModel;
          speed?: number;
          format?: AudioFormat;
          output_filename?: string;
        };

        const rawText = await textProcessor.readTextFile(filePath);
        // Preprocess text (convert circled numbers to regular numbers)
        const text = textProcessor.preprocessText(rawText);
        const validation = textProcessor.validateText(text);

        if (!validation.valid) {
          return {
            content: [{ type: 'text', text: `Error: ${validation.message}` }],
            isError: true
          };
        }

        const baseFilename = output_filename || textProcessor.getBaseName(filePath);
        const chunks = textProcessor.splitIntoChunks(text);

        if (chunks.length === 1) {
          const result = await ttsClient.synthesize(text, { model, voice, speed, format }, baseFilename);
          return {
            content: [{
              type: 'text',
              text: `Audio generated from file!\n\nInput: ${filePath}\nOutput: ${result.outputPath}\nVoice: ${result.voice}\nModel: ${result.model}\nFormat: ${result.format}\nText length: ${result.textLength} characters`
            }]
          };
        } else {
          const results = await ttsClient.synthesizeChunks(chunks, { model, voice, speed, format }, baseFilename);

          const outputFiles = results.map(r => r.outputPath).join('\n  - ');
          return {
            content: [{
              type: 'text',
              text: `Audio generated from file! (Split into ${results.length} parts due to length)\n\nInput: ${filePath}\nOutput files:\n  - ${outputFiles}\nVoice: ${voice}\nModel: ${model}\nFormat: ${format}\nTotal text length: ${text.length} characters`
            }]
          };
        }
      }

      case 'batch_files_to_speech': {
        const {
          directory,
          file_pattern = '*.txt',
          voice = DEFAULTS.voice,
          model = DEFAULTS.model,
          speed = DEFAULTS.speed,
          format = DEFAULTS.format
        } = args as {
          directory: string;
          file_pattern?: string;
          voice?: TTSVoice;
          model?: TTSModel;
          speed?: number;
          format?: AudioFormat;
        };

        const files = await textProcessor.getTextFilesInDirectory(directory, file_pattern);

        if (files.length === 0) {
          return {
            content: [{
              type: 'text',
              text: `No files found matching pattern "${file_pattern}" in directory: ${directory}`
            }]
          };
        }

        const batchResult: BatchResult = {
          totalFiles: files.length,
          successCount: 0,
          failedCount: 0,
          results: []
        };

        for (const file of files) {
          try {
            const rawText = await textProcessor.readTextFile(file);
            // Preprocess text (convert circled numbers to regular numbers)
            const text = textProcessor.preprocessText(rawText);
            const baseFilename = textProcessor.getBaseName(file);
            const chunks = textProcessor.splitIntoChunks(text);

            const results = await ttsClient.synthesizeChunks(chunks, { model, voice, speed, format }, baseFilename);

            batchResult.successCount++;
            batchResult.results.push({
              inputFile: file,
              outputFile: results.map(r => r.outputPath).join(', ')
            });
          } catch (error) {
            batchResult.failedCount++;
            batchResult.results.push({
              inputFile: file,
              error: error instanceof Error ? error.message : 'Unknown error'
            });
          }
        }

        const successResults = batchResult.results
          .filter(r => !r.error)
          .map(r => `  - ${path.basename(r.inputFile)} -> ${r.outputFile}`)
          .join('\n');

        const failedResults = batchResult.results
          .filter(r => r.error)
          .map(r => `  - ${path.basename(r.inputFile)}: ${r.error}`)
          .join('\n');

        let resultText = `Batch processing complete!\n\nTotal: ${batchResult.totalFiles} files\nSuccess: ${batchResult.successCount}\nFailed: ${batchResult.failedCount}\n\nVoice: ${voice}\nModel: ${model}\nFormat: ${format}\nOutput directory: ${ttsClient.getOutputDir()}`;

        if (successResults) {
          resultText += `\n\nSuccessful conversions:\n${successResults}`;
        }
        if (failedResults) {
          resultText += `\n\nFailed conversions:\n${failedResults}`;
        }

        return {
          content: [{ type: 'text', text: resultText }]
        };
      }

      case 'list_voices': {
        const voiceList = Object.values(VOICE_DESCRIPTIONS)
          .map(v => `- **${v.id}**: ${v.description}\n  ${v.characteristics}`)
          .join('\n\n');

        return {
          content: [{
            type: 'text',
            text: `Available TTS Voices:\n\n${voiceList}\n\nAvailable Models:\n- **tts-1**: Fast, optimized for real-time use (lower quality)\n- **tts-1-hd**: High definition, best for audio production (higher quality)\n\nAvailable Formats:\n- mp3 (default), opus, aac, flac, wav, pcm\n\nTip: Use 'generate_voice_samples' tool to create audio samples for all voices!`
          }]
        };
      }

      case 'generate_voice_samples': {
        const {
          sample_text = '안녕하세요. 저는 OpenAI의 TTS 음성입니다. 이 샘플을 들으시고 마음에 드는 목소리를 선택해 주세요.',
          model = DEFAULTS.model
        } = args as {
          sample_text?: string;
          model?: TTSModel;
        };

        const voices: TTSVoice[] = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];
        const results: Array<{ voice: string; outputPath: string; description: string }> = [];
        const errors: Array<{ voice: string; error: string }> = [];

        for (const voice of voices) {
          try {
            const result = await ttsClient.synthesize(
              sample_text,
              { model, voice, speed: 1.0, format: 'mp3' },
              `voice_sample_${voice}`
            );
            results.push({
              voice,
              outputPath: result.outputPath,
              description: VOICE_DESCRIPTIONS[voice].description
            });
          } catch (error) {
            errors.push({
              voice,
              error: error instanceof Error ? error.message : 'Unknown error'
            });
          }
        }

        let resultText = `Voice samples generated!\n\nModel: ${model}\nSample text: "${sample_text}"\n\nGenerated samples:\n`;

        for (const r of results) {
          resultText += `\n- **${r.voice}** (${r.description})\n  ${r.outputPath}`;
        }

        if (errors.length > 0) {
          resultText += `\n\nFailed:\n`;
          for (const e of errors) {
            resultText += `\n- ${e.voice}: ${e.error}`;
          }
        }

        resultText += `\n\nListen to each sample and choose your preferred voice!`;

        return {
          content: [{ type: 'text', text: resultText }]
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    if (error instanceof Error) {
      return {
        content: [{ type: 'text', text: `Error: ${error.message}` }],
        isError: true
      };
    }
    throw error;
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('TTS MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
