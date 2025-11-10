export interface FrameScript {
  id: number;
  title: string;
  description: string;
  dialogue: string;
}

export interface GeneratedFrame extends FrameScript {
  imageUrl: string;
}

export interface StoryboardScript {
  id: string;
  title: string;
  scriptText: string;
  videoReferenceDataUrl?: string;
}

export interface HistoryEntry {
  id: string;
  scriptTitle: string;
  timestamp: string;
  script: StoryboardScript;
}