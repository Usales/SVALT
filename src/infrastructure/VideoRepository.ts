import type { Video } from '../domain/entities/Video';
import videos from './data/videos.json';

export interface IVideoRepository {
    getAll(): Promise<Video[]>;
    getById(id: string): Promise<Video | undefined>;
    search(query: string): Promise<Video[]>;
    getCategories(): Promise<string[]>;
}

export class VideoRepository implements IVideoRepository {
    async getAll(): Promise<Video[]> {
        return videos as Video[];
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
            v.metadata.tags.some(t => t.toLowerCase().includes(lowQuery))
        );
    }

    async getCategories(): Promise<string[]> {
        const all = await this.getAll();
        const categories = all.map(v => v.category);
        return Array.from(new Set(categories));
    }
}

export const videoRepository = new VideoRepository();
