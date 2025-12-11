// TTS Model types
export type TTSModel = 'tts-1' | 'tts-1-hd';

// Voice types
export type TTSVoice = 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';

// Audio format types
export type AudioFormat = 'mp3' | 'opus' | 'aac' | 'flac' | 'wav' | 'pcm';

// Voice information interface
export interface VoiceInfo {
  id: TTSVoice;
  description: string;
  characteristics: string;
}

// TTS options interface
export interface TTSOptions {
  model: TTSModel;
  voice: TTSVoice;
  speed: number;
  format: AudioFormat;
}

// TTS result interface
export interface TTSResult {
  outputPath: string;
  model: string;
  voice: string;
  format: string;
  textLength: number;
}

// Text chunk interface for long text handling
export interface TextChunk {
  content: string;
  index: number;
  isLast: boolean;
}

// Batch processing result
export interface BatchResult {
  totalFiles: number;
  successCount: number;
  failedCount: number;
  results: Array<{
    inputFile: string;
    outputFile?: string;
    error?: string;
  }>;
}

// Voice descriptions constant
export const VOICE_DESCRIPTIONS: Record<TTSVoice, VoiceInfo> = {
  alloy: {
    id: 'alloy',
    description: 'Neutral and balanced',
    characteristics: 'Professional, versatile - good for general use'
  },
  echo: {
    id: 'echo',
    description: 'Warm and natural',
    characteristics: 'Conversational, friendly tone'
  },
  fable: {
    id: 'fable',
    description: 'Expressive and dynamic',
    characteristics: 'Great for storytelling and engaging content'
  },
  onyx: {
    id: 'onyx',
    description: 'Deep and authoritative',
    characteristics: 'Serious, commanding presence'
  },
  nova: {
    id: 'nova',
    description: 'Energetic and bright',
    characteristics: 'Upbeat, youthful sound'
  },
  shimmer: {
    id: 'shimmer',
    description: 'Clear and pleasant',
    characteristics: 'Soft, gentle delivery'
  }
};

// Default values
export const DEFAULTS = {
  model: 'tts-1' as TTSModel,
  voice: 'alloy' as TTSVoice,
  speed: 1.0,
  format: 'mp3' as AudioFormat,
  maxChars: 4096
};

// Valid values for validation
export const VALID_MODELS: TTSModel[] = ['tts-1', 'tts-1-hd'];
export const VALID_VOICES: TTSVoice[] = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];
export const VALID_FORMATS: AudioFormat[] = ['mp3', 'opus', 'aac', 'flac', 'wav', 'pcm'];
