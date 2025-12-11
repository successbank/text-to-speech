import fs from 'fs/promises';
import path from 'path';
import pdf from 'pdf-parse';

export interface PDFMetadata {
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
  producer?: string;
  creationDate?: string;
  modificationDate?: string;
  pages: number;
}

export interface PDFContent {
  text: string;
  metadata: PDFMetadata;
  pageCount: number;
}

export class PDFReader {
  async readPDF(filePath: string): Promise<PDFContent> {
    try {
      // Resolve absolute path
      const absolutePath = path.isAbsolute(filePath)
        ? filePath
        : path.resolve(process.cwd(), filePath);

      // Check if file exists
      await fs.access(absolutePath);

      // Read PDF file
      const dataBuffer = await fs.readFile(absolutePath);
      const data = await pdf(dataBuffer);

      return {
        text: data.text,
        metadata: {
          title: data.info?.Title,
          author: data.info?.Author,
          subject: data.info?.Subject,
          creator: data.info?.Creator,
          producer: data.info?.Producer,
          creationDate: data.info?.CreationDate,
          modificationDate: data.info?.ModDate,
          pages: data.numpages
        },
        pageCount: data.numpages
      };
    } catch (error) {
      if (error instanceof Error) {
        if ((error as any).code === 'ENOENT') {
          throw new Error(`PDF file not found: ${filePath}`);
        }
        throw new Error(`Failed to read PDF: ${error.message}`);
      }
      throw error;
    }
  }

  async readPDFPages(
    filePath: string,
    startPage: number,
    endPage?: number
  ): Promise<string> {
    const content = await this.readPDF(filePath);
    const lines = content.text.split('\n');

    // Simple page estimation (not perfect but works for basic cases)
    const linesPerPage = Math.ceil(lines.length / content.pageCount);
    const start = (startPage - 1) * linesPerPage;
    const end = endPage ? endPage * linesPerPage : lines.length;

    return lines.slice(start, end).join('\n');
  }
}
