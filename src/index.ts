#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool
} from '@modelcontextprotocol/sdk/types.js';
import dotenv from 'dotenv';
import { PDFReader } from './pdf-reader.js';
import { OpenAIClient } from './openai-client.js';

// Load environment variables
dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.error('Error: OPENAI_API_KEY environment variable is required');
  process.exit(1);
}

// Initialize components
const pdfReader = new PDFReader();
const openaiClient = new OpenAIClient(OPENAI_API_KEY);

// Define MCP tools
const tools: Tool[] = [
  {
    name: 'analyze_pdf',
    description:
      'Read a PDF file and analyze it using AI. Provide a PDF file path and your analysis request.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the PDF file (absolute or relative to working directory)'
        },
        prompt: {
          type: 'string',
          description: 'What you want to know or analyze about the PDF content'
        },
        include_metadata: {
          type: 'boolean',
          description: 'Whether to include PDF metadata in the analysis',
          default: true
        }
      },
      required: ['path', 'prompt']
    }
  },
  {
    name: 'read_pdf',
    description: 'Read and extract all text content from a PDF file',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the PDF file'
        },
        include_metadata: {
          type: 'boolean',
          description: 'Whether to include PDF metadata',
          default: true
        }
      },
      required: ['path']
    }
  },
  {
    name: 'summarize_pdf',
    description: 'Get an AI-powered summary of a PDF document',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the PDF file'
        },
        detail_level: {
          type: 'string',
          enum: ['brief', 'detailed', 'comprehensive'],
          description: 'Level of detail for the summary',
          default: 'detailed'
        }
      },
      required: ['path']
    }
  },
  {
    name: 'extract_key_points',
    description: 'Extract key points and important information from a PDF',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the PDF file'
        },
        num_points: {
          type: 'number',
          description: 'Number of key points to extract',
          default: 5
        }
      },
      required: ['path']
    }
  }
];

// Create MCP server
const server = new Server(
  {
    name: 'enhanced-pdf-mcp',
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
      case 'analyze_pdf': {
        const { path, prompt, include_metadata = true } = args as {
          path: string;
          prompt: string;
          include_metadata?: boolean;
        };

        const content = await pdfReader.readPDF(path);

        let result: string;
        if (include_metadata) {
          result = await openaiClient.analyzeWithMetadata(
            content.text,
            content.metadata,
            prompt
          );
        } else {
          result = await openaiClient.analyze(content.text, prompt);
        }

        return {
          content: [
            {
              type: 'text',
              text: result
            }
          ]
        };
      }

      case 'read_pdf': {
        const { path, include_metadata = true } = args as {
          path: string;
          include_metadata?: boolean;
        };

        const content = await pdfReader.readPDF(path);

        let resultText = `PDF Content (${content.pageCount} pages):\n\n${content.text}`;

        if (include_metadata) {
          resultText =
            `Metadata:\n${JSON.stringify(content.metadata, null, 2)}\n\n` +
            resultText;
        }

        return {
          content: [
            {
              type: 'text',
              text: resultText
            }
          ]
        };
      }

      case 'summarize_pdf': {
        const { path, detail_level = 'detailed' } = args as {
          path: string;
          detail_level?: string;
        };

        const content = await pdfReader.readPDF(path);

        const promptMap = {
          brief: 'Provide a brief 2-3 sentence summary of this PDF document.',
          detailed:
            'Provide a detailed summary of this PDF document, including main topics, key arguments, and conclusions.',
          comprehensive:
            'Provide a comprehensive summary of this PDF document with all major points, supporting details, methodology (if applicable), and conclusions.'
        };

        const prompt = promptMap[detail_level as keyof typeof promptMap];
        const result = await openaiClient.analyze(content.text, prompt);

        return {
          content: [
            {
              type: 'text',
              text: `Summary (${detail_level}):\n\n${result}`
            }
          ]
        };
      }

      case 'extract_key_points': {
        const { path, num_points = 5 } = args as {
          path: string;
          num_points?: number;
        };

        const content = await pdfReader.readPDF(path);
        const prompt = `Extract the ${num_points} most important key points from this document. Format them as a numbered list with brief explanations.`;
        const result = await openaiClient.analyze(content.text, prompt);

        return {
          content: [
            {
              type: 'text',
              text: result
            }
          ]
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    if (error instanceof Error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message}`
          }
        ],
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
  console.error('Enhanced PDF MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
