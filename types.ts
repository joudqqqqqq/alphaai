
export interface ImageState {
  original: string | null;
  reference: string | null;
  edited: string | null;
  originalMimeType: string | null;
  referenceMimeType: null | string;
}

export interface Message {
  role: 'user' | 'model';
  text: string;
}

export enum AppStatus {
  IDLE = 'IDLE',
  EDITING = 'EDITING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export enum EditMode {
  STYLE = 'STYLE',
  DUO = 'DUO',
  MERGE = 'MERGE'
}
