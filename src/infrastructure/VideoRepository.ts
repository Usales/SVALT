import type { Video } from '../domain/entities/Video';
import videos from './data/videos.json';
import bundledManifest from './data/aulas.manifest.json';
import { COURSE_CATEGORIES } from './data/courseCategories';
import {
  fetchAulasFromPublic,
  manifestDataToVideos,
  type AulasManifestFile,
} from './aulasManifest';

export interface IVideoRepository {
    getAll(): Promise<Video[]>;
    getById(id: string): Promise<Video | undefined>;
    search(query: string): Promise<Video[]>;
    getCategories(): Promise<string[]>;
}

export class VideoRepository implements IVideoRepository {
    async getAll(): Promise<Video[]> {
        const base = videos as Video[];
        let fromPublic = await fetchAulasFromPublic();
        if (!fromPublic?.length) {
            fromPublic = manifestDataToVideos(bundledManifest as AulasManifestFile);
        }
        if (!fromPublic.length) {
            return base;
        }
        /** Disciplinas definidas no manifest substituem entradas do JSON estático (evita duplicar Criminologia etc.). */
        const manifestCategories = new Set(fromPublic.map((v) => v.category));
        const rest = base.filter((v) => !manifestCategories.has(v.category));
        return [...rest, ...fromPublic];
    }

    async getById(id: string): Promise<Video | undefined> {
        const all = await this.getAll();
        return all.find(v => v.id === id);
    }

    async search(query: string): Promise<Video[]> {
        const all = await this.getAll();
        const lowQuery = query.toLowerCase();
        return all.filter(v =>
            v.title.toLowerCase().includes(lowQuery) ||
            v.category.toLowerCase().includes(lowQuery) ||
            v.metadata.tags.some(t => t.toLowerCase().includes(lowQuery)) ||
            (v.pdfUrl && v.pdfUrl.toLowerCase().includes(lowQuery)) ||
            (v.pdfSimplificadoUrl &&
                v.pdfSimplificadoUrl.toLowerCase().includes(lowQuery)) ||
            (v.pdfMarcacaoUrl && v.pdfMarcacaoUrl.toLowerCase().includes(lowQuery)) ||
            (v.downloadLessonUrl &&
                v.downloadLessonUrl.toLowerCase().includes(lowQuery))
        );
    }

    async getCategories(): Promise<string[]> {
        const all = await this.getAll();
        const used = new Set(all.map((v) => v.category));
        const ordered = COURSE_CATEGORIES.filter((c) => used.has(c));
        const extras = [...used].filter((c) => !COURSE_CATEGORIES.includes(c));
        extras.sort((a, b) => a.localeCompare(b, 'pt-BR'));
        const merged = [...ordered, ...extras];
        return merged.length > 0 ? merged : [...COURSE_CATEGORIES];
    }
}

export const videoRepository = new VideoRepository();
