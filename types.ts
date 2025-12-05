export interface GitHubFile {
  name: string;
  path: string;
  content: string; // Decoded content
  url: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export enum AppStatus {
  IDLE = 'IDLE',
  FETCHING_CODE = 'FETCHING_CODE',
  ANALYZING = 'ANALYZING', // Generating script
  SYNTHESIZING = 'SYNTHESIZING', // Generating audio
  READY = 'READY',
  ERROR = 'ERROR'
}

export interface AnalysisResult {
  script: string; // The natural language explanation
  audioBuffer: AudioBuffer | null;
}
