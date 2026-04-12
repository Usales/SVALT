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
  /** Download direto da aula em vídeo (.mp4 ou URL assinada). */
  downloadLessonUrl?: string;
  /** PDF “versão simplificada”, quando existir. */
  pdfSimplificadoUrl?: string;
  /** PDF “marcação dos aprovados” / grifado, quando existir. */
  pdfMarcacaoUrl?: string;
  /** Um único PDF genérico (legado); usado só se os dois acima não existirem. */
  pdfUrl?: string;
}

export interface VideoMetadata {
  views: number;
  likes: number;
  author: string;
  tags: string[];
}

export type VideoSummary = Pick<Video, 'id' | 'title' | 'thumbnailUrl' | 'duration' | 'category'>;
