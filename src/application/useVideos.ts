import { useState, useEffect } from 'react';
import type { Video } from '../domain/entities/Video';
import { videoRepository } from '../infrastructure/VideoRepository';

export function useVideos() {
    const [videos, setVideos] = useState<Video[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function load() {
            try {
                const [data, cats] = await Promise.all([
                    videoRepository.getAll(),
                    videoRepository.getCategories()
                ]);
                setVideos(data);
                setCategories(cats);
            } catch (err) {
                setError('Erro ao carregar vídeos');
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    const filterByCategory = async (category: string) => {
        setLoading(true);
        try {
            const all = await videoRepository.getAll();
            if (category === 'Tudo') {
                setVideos(all);
            } else {
                setVideos(all.filter(v => v.category === category));
            }
        } catch (err) {
            setError('Erro ao filtrar');
        } finally {
            setLoading(false);
        }
    };

    const searchVideos = async (query: string) => {
        setLoading(true);
        try {
            const filtered = await videoRepository.search(query);
            setVideos(filtered);
        } catch (err) {
            setError('Erro na busca');
        } finally {
            setLoading(false);
        }
    };

    return { videos, categories, loading, error, searchVideos, filterByCategory };
}
