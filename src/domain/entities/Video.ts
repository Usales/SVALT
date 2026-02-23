export interface Video {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  duration: string;
  category: string;
  createdAt: string;
  metadata: VideoMetadata;
}

export interface VideoMetadata {
  views: number;
  likes: number;
  author: string;
  tags: string[];
}

export type VideoSummary = Pick<Video, 'id' | 'title' | 'thumbnailUrl' | 'duration' | 'category'>;
