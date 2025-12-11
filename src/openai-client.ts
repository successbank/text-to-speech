import OpenAI from 'openai';

export class OpenAIClient {
  private client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey });
  }

  async analyze(content: string, prompt: string): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that analyzes PDF documents. Provide clear, structured, and detailed responses.'
          },
          {
            role: 'user',
            content: `PDF Content:\n\n${content}\n\nUser Request: ${prompt}`
          }
        ],
        temperature: 0.7,
        max_tokens: 4000
      });

      return response.choices[0]?.message?.content || 'No response generated';
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`OpenAI API Error: ${error.message}`);
      }
      throw error;
    }
  }

  async analyzeWithMetadata(
    content: string,
    metadata: any,
    prompt: string
  ): Promise<string> {
    try {
      const metadataStr = JSON.stringify(metadata, null, 2);
      const response = await this.client.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that analyzes PDF documents. You have access to both the content and metadata of the PDF.'
          },
          {
            role: 'user',
            content: `PDF Metadata:\n${metadataStr}\n\nPDF Content:\n${content}\n\nUser Request: ${prompt}`
          }
        ],
        temperature: 0.7,
        max_tokens: 4000
      });

      return response.choices[0]?.message?.content || 'No response generated';
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`OpenAI API Error: ${error.message}`);
      }
      throw error;
    }
  }
}
