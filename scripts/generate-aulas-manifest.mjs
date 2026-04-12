/**
 * Gera public/aulas/manifest.json a partir de:
 *
 * 1) Pastas Estratégia / concursos (vídeo + PDF separados):
 *    public/Polícia Penal-DF <Disciplina> PDF/Aula 00/*.pdf
 *    public/Polícia Penal-DF <Disciplina> Vídeos/Aula 00/*.mp4
 *    (aceita "Vídeos" ou "Videos")
 *
 * 2) Layout legado:
 *    public/aulas/<Disciplina>/arquivo.mp4 + PDFs no mesmo diretório
 *
 * Uso: npm run generate:aulas
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const AULAS_DIR = path.join(PUBLIC_DIR, 'aulas');
const OUT_FILE = path.join(AULAS_DIR, 'manifest.json');
const SRC_DATA_DIR = path.join(__dirname, '..', 'src', 'infrastructure', 'data');
const BUNDLED_MANIFEST_FILE = path.join(SRC_DATA_DIR, 'aulas.manifest.json');

const VIDEO_EXT = new Set(['.mp4', '.webm', '.mkv', '.ogg']);
const THUMB_EXT = new Set(['.jpg', '.jpeg', '.webp', '.png']);

function toPublicUrl(relFromPublicFolder) {
  const posix = relFromPublicFolder.split(path.sep).join('/');
  return posix.startsWith('/') ? posix : `/${posix}`;
}

function relPublic(fullPath) {
  return toPublicUrl(path.relative(PUBLIC_DIR, fullPath));
}

function humanTitle(stem) {
  const s = stem.replace(/[-_]+/g, ' ').trim();
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => d.name);
}

function slugDiscipline(s) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .toLowerCase();
}

/** "Aula 00" → 0 */
function parseAulaFolderName(dirName) {
  const m = dirName.match(/^Aula\s*0*(\d+)$/i);
  return m ? parseInt(m[1], 10) : null;
}

function findAulaPath(root, n) {
  if (!root || !fs.existsSync(root)) return null;
  for (const e of fs.readdirSync(root, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    if (parseAulaFolderName(e.name) === n) return path.join(root, e.name);
  }
  return null;
}

function allVideoPathsInDir(dir) {
  const files = listFiles(dir).filter((f) => VIDEO_EXT.has(path.extname(f).toLowerCase()));
  files.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  return files.map((f) => path.join(dir, f));
}

function firstThumbInDir(dir) {
  const files = listFiles(dir);
  return files.find((f) => THUMB_EXT.has(path.extname(f).toLowerCase())) || null;
}

function scanPdfsInDir(dir) {
  const files = listFiles(dir).filter((f) => f.toLowerCase().endsWith('.pdf'));
  let base;
  let simp;
  let marc;
  for (const f of files) {
    const stem = path.basename(f, '.pdf').toLowerCase();
    const stemAscii = stem.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (stemAscii.includes('simplificado')) simp = f;
    else if (stemAscii.includes('marcacao')) marc = f;
    else if (!base) base = f;
  }
  return { base, simp, marc };
}

function collectLessonsForCategory(categoryDir, categoryName) {
  const files = listFiles(categoryDir);
  const lessons = [];

  for (const name of files) {
    const ext = path.extname(name).toLowerCase();
    if (!VIDEO_EXT.has(ext)) continue;

    const stem = path.basename(name, ext);
    const low = stem.toLowerCase();

    const pdfBase = files.find(
      (f) =>
        f.toLowerCase() === `${low}.pdf` &&
        !/-(simplificado|marcacao)\.pdf$/i.test(f)
    );
    const pdfSimp = files.find(
      (f) =>
        f.toLowerCase() === `${low}-simplificado.pdf` ||
        f.toLowerCase() === `${low}_simplificado.pdf`
    );
    const pdfMarc = files.find(
      (f) =>
        f.toLowerCase() === `${low}-marcacao.pdf` ||
        f.toLowerCase() === `${low}_marcacao.pdf`
    );

    const thumb = files.find((f) => {
      const e = path.extname(f).toLowerCase();
      if (!THUMB_EXT.has(e)) return false;
      return path.basename(f, e).toLowerCase() === low;
    });

    lessons.push({
      id: `${path.basename(categoryDir)}-${stem}`.replace(/\s+/g, '-').toLowerCase(),
      title: humanTitle(stem),
      description: `${categoryName} — ${humanTitle(stem)}.`,
      category: categoryName,
      videoPath: relPublic(path.join(categoryDir, name)),
      pdfPath: pdfBase ? relPublic(path.join(categoryDir, pdfBase)) : undefined,
      pdfSimplificadoPath: pdfSimp ? relPublic(path.join(categoryDir, pdfSimp)) : undefined,
      pdfMarcacaoPath: pdfMarc ? relPublic(path.join(categoryDir, pdfMarc)) : undefined,
      thumbnailPath: thumb ? relPublic(path.join(categoryDir, thumb)) : undefined,
      duration: '--:--',
      author: 'Material local',
      tags: ['Aula', categoryName],
      createdAt: `2000-01-${String(Math.min(28, lessons.length + 1)).padStart(2, '0')}T12:00:00Z`,
    });
  }

  return lessons.sort((a, b) =>
    a.title.localeCompare(b.title, 'pt-BR', { numeric: true, sensitivity: 'base' })
  );
}

function collectEstrategiaPolicialPenalDF() {
  const lessons = [];
  if (!fs.existsSync(PUBLIC_DIR)) return lessons;

  const entries = fs.readdirSync(PUBLIC_DIR, { withFileTypes: true });
  const pdfRoots = new Map();
  const videoRoots = new Map();

  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const name = ent.name;
    let m = name.match(/^Polícia Penal-DF\s+(.+?)\s+PDF\s*$/i);
    if (m) pdfRoots.set(m[1].trim(), path.join(PUBLIC_DIR, name));
    m = name.match(/^Polícia Penal-DF\s+(.+?)\s+V[ií]deos\s*$/i);
    if (m) videoRoots.set(m[1].trim(), path.join(PUBLIC_DIR, name));
  }

  const disciplines = new Set([...pdfRoots.keys(), ...videoRoots.keys()]);

  for (const discipline of disciplines) {
    const pdfRoot = pdfRoots.get(discipline);
    const videoRoot = videoRoots.get(discipline);
    const aulaNums = new Set();

    const scanAulas = (root) => {
      if (!root || !fs.existsSync(root)) return;
      for (const e of fs.readdirSync(root, { withFileTypes: true })) {
        if (!e.isDirectory()) continue;
        const n = parseAulaFolderName(e.name);
        if (n !== null) aulaNums.add(n);
      }
    };
    scanAulas(pdfRoot);
    scanAulas(videoRoot);

    for (const n of [...aulaNums].sort((a, b) => a - b)) {
      const pdfDir = pdfRoot ? findAulaPath(pdfRoot, n) : null;
      const vidDir = videoRoot ? findAulaPath(videoRoot, n) : null;
      const videoPaths = vidDir ? allVideoPathsInDir(vidDir) : [];

      if (videoPaths.length === 0) {
        console.warn(
          `[estrategia] "${discipline}" aula ${n}: sem vídeo em "Polícia Penal-DF ${discipline} Vídeos/Aula …" — ignorada`
        );
        continue;
      }

      const pdfs = pdfDir ? scanPdfsInDir(pdfDir) : {};
      const thumbName = (pdfDir && firstThumbInDir(pdfDir)) || (vidDir && firstThumbInDir(vidDir));

      const pad = String(n).padStart(2, '0');
      const multi = videoPaths.length > 1;

      for (let vi = 0; vi < videoPaths.length; vi++) {
        const videoAbs = videoPaths[vi];
        const ext = path.extname(videoAbs);
        const stem = path.basename(videoAbs, ext);
        const id = multi
          ? `ppd-${slugDiscipline(discipline)}-aula-${pad}-p${vi + 1}`
          : `ppd-${slugDiscipline(discipline)}-aula-${pad}`;
        const title = multi
          ? `${discipline} — Aula ${pad} — ${humanTitle(stem)}`
          : `${discipline} — Aula ${pad}`;
        const description = multi
          ? `${discipline} — aula ${pad}, vídeo ${vi + 1} de ${videoPaths.length} (PDFs compartilhados entre as partes).`
          : `${discipline} — conteúdo da aula ${pad} (vídeo + PDF).`;

        lessons.push({
          id,
          title,
          description,
          category: discipline,
          videoPath: relPublic(videoAbs),
          pdfPath: pdfs.base && pdfDir ? relPublic(path.join(pdfDir, pdfs.base)) : undefined,
          pdfSimplificadoPath: pdfs.simp && pdfDir ? relPublic(path.join(pdfDir, pdfs.simp)) : undefined,
          pdfMarcacaoPath: pdfs.marc && pdfDir ? relPublic(path.join(pdfDir, pdfs.marc)) : undefined,
          thumbnailPath:
            thumbName && (pdfDir || vidDir)
              ? relPublic(path.join(pdfDir || vidDir, thumbName))
              : undefined,
          duration: '--:--',
          author: 'Material local',
          tags: ['Pré-Edital', discipline],
          createdAt: `2000-01-${String(Math.min(28, n + 1)).padStart(2, '0')}T12:00:00Z`,
        });
      }
    }
  }

  return lessons;
}

function main() {
  if (!fs.existsSync(AULAS_DIR)) {
    fs.mkdirSync(AULAS_DIR, { recursive: true });
  }

  const fromEstrategia = collectEstrategiaPolicialPenalDF();

  const fromAulas = [];
  if (fs.existsSync(AULAS_DIR)) {
    for (const ent of fs.readdirSync(AULAS_DIR, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      if (ent.name.startsWith('.')) continue;
      const categoryDir = path.join(AULAS_DIR, ent.name);
      fromAulas.push(...collectLessonsForCategory(categoryDir, ent.name));
    }
  }

  const lessons = [...fromEstrategia, ...fromAulas];
  const json = JSON.stringify({ lessons }, null, 2) + '\n';
  fs.writeFileSync(OUT_FILE, json, 'utf8');
  if (!fs.existsSync(SRC_DATA_DIR)) {
    fs.mkdirSync(SRC_DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(BUNDLED_MANIFEST_FILE, json, 'utf8');
  console.log(
    `OK: ${OUT_FILE} + ${BUNDLED_MANIFEST_FILE} — estratégia: ${fromEstrategia.length}, aulas/: ${fromAulas.length}, total: ${lessons.length}`
  );
}

main();
