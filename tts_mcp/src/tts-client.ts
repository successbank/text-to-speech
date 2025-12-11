import OpenAI from 'openai';
import * as fs from 'fs/promises';
import * as path from 'path';
import { spawn } from 'child_process';
import { TTSOptions, TTSResult, DEFAULTS } from './types.js';

// Get ffmpeg path from ffmpeg-static
import ffmpegStaticModule from 'ffmpeg-static';
const ffmpegPath: string | null = ffmpegStaticModule as unknown as string | null;

export class TTSClient {
  private client: OpenAI;
  private outputDir: string;
  private volumeBoost: number;

  constructor(apiKey: string, outputDir: string = './output', volumeBoost: number = 1.3) {
    this.client = new OpenAI({ apiKey });
    this.outputDir = outputDir;
    this.volumeBoost = volumeBoost; // 기본 30% 볼륨 증폭
  }

  /**
   * Ensure output directory exists
   */
  private async ensureOutputDir(): Promise<void> {
    try {
      await fs.mkdir(this.outputDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
        throw error;
      }
    }
  }

  /**
   * Generate a timestamp-based filename
   */
  private generateFilename(): string {
    const now = new Date();
    const timestamp = now.toISOString()
      .replace(/[:.]/g, '-')
      .replace('T', '_')
      .replace('Z', '');
    return `tts_${timestamp}`;
  }

  /**
   * Amplify audio volume using ffmpeg
   */
  private async amplifyVolume(inputPath: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!ffmpegPath) {
        // ffmpeg not available, skip amplification
        resolve();
        return;
      }

      const args = [
        '-i', inputPath,
        '-af', `volume=${this.volumeBoost}`,
        '-y', // Overwrite output
        outputPath
      ];

      const ffmpeg = spawn(ffmpegPath as string, args);

      ffmpeg.on('close', (code: number | null) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`FFmpeg exited with code ${code}`));
        }
      });

      ffmpeg.on('error', (err: Error) => {
        reject(err);
      });
    });
  }

  /**
   * Synthesize text to speech and save to file
   */
  async synthesize(
    text: string,
    options: Partial<TTSOptions> = {},
    outputFilename?: string
  ): Promise<TTSResult> {
    // Apply defaults
    const opts: TTSOptions = {
      model: options.model || DEFAULTS.model,
      voice: options.voice || DEFAULTS.voice,
      speed: options.speed ?? DEFAULTS.speed,
      format: options.format || DEFAULTS.format
    };

    // Validate speed
    if (opts.speed < 0.25 || opts.speed > 4.0) {
      throw new Error('Speed must be between 0.25 and 4.0');
    }

    // Validate text
    if (!text || text.trim().length === 0) {
      throw new Error('Text cannot be empty');
    }

    if (text.length > DEFAULTS.maxChars) {
      throw new Error(`Text exceeds maximum length of ${DEFAULTS.maxChars} characters. Please use chunking for longer texts.`);
    }

    await this.ensureOutputDir();

    try {
      // Call OpenAI TTS API
      const response = await this.client.audio.speech.create({
        model: opts.model,
        voice: opts.voice,
        input: text,
        speed: opts.speed,
        response_format: opts.format
      });

      // Get audio buffer
      const buffer = Buffer.from(await response.arrayBuffer());

      // Generate filename
      const filename = outputFilename || this.generateFilename();
      const fullFilename = `${filename}.${opts.format}`;
      const outputPath = path.join(this.outputDir, fullFilename);
      const tempPath = path.join(this.outputDir, `_temp_${fullFilename}`);

      // Save to temp file first
      await fs.writeFile(tempPath, buffer);

      // Amplify volume if ffmpeg is available
      if (ffmpegPath && this.volumeBoost !== 1.0) {
        try {
          await this.amplifyVolume(tempPath, outputPath);
          // Remove temp file
          await fs.unlink(tempPath);
        } catch (err) {
          // If amplification fails, use original file
          await fs.rename(tempPath, outputPath);
        }
      } else {
        // No ffmpeg, just rename
        await fs.rename(tempPath, outputPath);
      }

      return {
        outputPath: path.resolve(outputPath),
        model: opts.model,
        voice: opts.voice,
        format: opts.format,
        textLength: text.length
      };
    } catch (error) {
      if (error instanceof OpenAI.APIError) {
        throw new Error(`OpenAI TTS API Error: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Synthesize multiple chunks of text (for long texts)
   */
  async synthesizeChunks(
    chunks: Array<{ content: string; index: number }>,
    options: Partial<TTSOptions> = {},
    baseFilename: string
  ): Promise<TTSResult[]> {
    const results: TTSResult[] = [];

    for (const chunk of chunks) {
      const filename = chunks.length > 1
        ? `${baseFilename}_part${chunk.index + 1}`
        : baseFilename;

      const result = await this.synthesize(chunk.content, options, filename);
      results.push(result);
    }

    return results;
  }

  /**
   * Get the output directory path
   */
  getOutputDir(): string {
    return path.resolve(this.outputDir);
  }

  /**
   * Set volume boost level (1.0 = no change, 1.3 = 30% louder)
   */
  setVolumeBoost(boost: number): void {
    this.volumeBoost = boost;
  }
}
