declare module 'file-saver' {
  export function saveAs(data: Blob | File | string, filename?: string, options?: Object): void;
}

declare module 'pdfjs-dist' {
  const pdfjsLib: any;
  export default pdfjsLib;
}

declare module 'mammoth' {
  export function extractRawText(options: { arrayBuffer: ArrayBuffer }): Promise<{ value: string; messages: any[] }>;
  export function convertToHtml(options: { arrayBuffer: ArrayBuffer; convertImage?: any }): Promise<{ value: string; messages: any[] }>;
  export function convertToMarkdown(options: { arrayBuffer: ArrayBuffer }): Promise<{ value: string; messages: any[] }>;
  export namespace images {
    function dataUri(image: any): any;
  }
}

declare module 'xlsx' {
  export function read(data: any, opts?: any): any;
  export namespace utils {
    function sheet_to_csv(worksheet: any, opts?: any): string;
    function sheet_to_json(worksheet: any, opts?: any): any[];
    function sheet_to_txt(worksheet: any, opts?: any): string;
  }
  export const CSV: any;
}
