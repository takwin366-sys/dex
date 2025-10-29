export type Theme = 'light' | 'dark';
export type Mode = 'vector' | 'matrix' | 'video';
export type OutputStatus = 'pending' | 'generating' | 'complete' | 'error';
export type AspectRatio = '1:1' | '16:9' | '9:16';

export interface UploadedImage {
  id: number;
  file: File;
  base64Data: string;
}

export interface Prompt {
  id: number;
  title: string;
  text: string;
}

export interface Output {
  id: number;
  sourceImageId: number;
  promptId: number | null;
  imageUrl: string | null;
  status: OutputStatus;
  error: string | null;
  type: 'image' | 'video';
}