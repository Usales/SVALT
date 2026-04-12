import type { Video } from '../domain/entities/Video';

const MANIFEST_URL = '/aulas/manifest.json';

export interface RawAulaManifestEntry {
  id: string;
  title: string;
  description?: string;
  category: string;
  /** Caminho público, ex.: /aulas/criminologia/aula-00.mp4 */
  videoPath: string;
  pdfPath?: string;
  pdfSimplificadoPath?: string;
  pdfMarcacaoPath?: string;
  thumbnailPath?: string;
  duration?: string;
  createdAt?: string;
  author?: string;
  views?: number;
  likes?: number;
  tags?: string[];
  downloadLessonPath?: string;
}

export interface AulasManifestFile {
  lessons: RawAulaManifestEntry[];
}

function publicPath(pathStr: string): string {
  const t = pathStr.trim();
  if (!t) return t;
  if (t.startsWith('http://') || t.startsWith('https://')) return t;
  const withSlash = t.startsWith('/') ? t : `/${t}`;
  return encodeURI(withSlash);
}

export function manifestDataToVideos(data: AulasManifestFile): Video[] {
  if (!data?.lessons?.length) return [];
  return data.lessons.map(manifestEntryToVideo);
}

export function manifestEntryToVideo(raw: RawAulaManifestEntry): Video {
  const thumb =
    raw.thumbnailPath?.trim() ||
    `https://picsum.photos/seed/${encodeURIComponent(raw.id)}/800/450`;

  const pdfSimplificadoUrl = raw.pdfSimplificadoPath?.trim()
    ? publicPath(raw.pdfSimplificadoPath.trim())
    : undefined;
  const pdfMarcacaoUrl = raw.pdfMarcacaoPath?.trim()
    ? publicPath(raw.pdfMarcacaoPath.trim())
    : undefined;
  const pdfUrl = raw.pdfPath?.trim() ? publicPath(raw.pdfPath.trim()) : undefined;
  const downloadLessonUrl = raw.downloadLessonPath?.trim()
    ? publicPath(raw.downloadLessonPath.trim())
    : undefined;

  return {
    id: raw.id,
    title: raw.title,
    description: raw.description ?? '',
    thumbnailUrl: publicPath(thumb),
    videoUrl: publicPath(raw.videoPath),
    duration: raw.duration ?? '--:--',
    category: raw.category,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    pdfUrl,
    pdfSimplificadoUrl,
    pdfMarcacaoUrl,
    downloadLessonUrl,
    metadata: {
      views: raw.views ?? 0,
      likes: raw.likes ?? 0,
      author: raw.author ?? 'Material local',
      tags: raw.tags ?? ['Aula'],
    },
  };
}

export async function fetchAulasFromPublic(): Promise<Video[] | null> {
  try {
    const res = await fetch(MANIFEST_URL, { cache: 'no-cache' });
    if (!res.ok) return null;
    const data = (await res.json()) as AulasManifestFile;
    if (!data || !Array.isArray(data.lessons) || data.lessons.length === 0) {
      return null;
    }
    return manifestDataToVideos(data);
  } catch {
    return null;
  }
}
