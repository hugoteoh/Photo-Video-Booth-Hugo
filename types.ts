export interface StyleConfig {
  id: string;
  name: string;
  prompt: string;
  color: string;
}

export interface GeneratedImage {
  styleId: string;
  imageUrl: string | null;
  loading: boolean;
  error?: string;
}

export interface Session {
  id: string;
  timestamp: number;
  originalImage: string | null; // Can be null if we want to save space
  generatedImages: GeneratedImage[];
}

export enum AppState {
  IDLE = 'IDLE',
  CAMERA = 'CAMERA',
  PROCESSING = 'PROCESSING',
  GALLERY = 'GALLERY',
  PREVIEW = 'PREVIEW',
  SESSION_ERROR = 'SESSION_ERROR'
}