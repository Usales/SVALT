/**
 * Extrai o índice da aula (0, 1, 2…) a partir do título/id para ordenação estável.
 */
export function lessonOrderFromVideo(v: { title: string; id: string }): number {
  const hay = `${v.title} ${v.id}`;
  const aula = hay.match(/Aula\s*0*(\d+)/i);
  if (aula) return parseInt(aula[1], 10);
  const vid = hay.match(/V[ií]deo\s*0*(\d+)/i);
  if (vid) return parseInt(vid[1], 10);
  return 1_000_000;
}

/** Ordem da parte dentro da mesma aula (manifest `…-p1`, `…-p2`). */
export function partIndexFromVideoId(id: string): number {
  const m = id.match(/-p(\d+)$/i);
  return m ? parseInt(m[1], 10) : 0;
}
