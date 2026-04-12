"""Atualiza videos.json: capas e metadados educacionais (sem jogos). Executar na raiz do repo SVALT."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "infrastructure" / "data" / "videos.json"

# Imagens Unsplash: estudo, livros, biblioteca, escritório (nada de games)
THUMBS = [
    "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1497636576438-8fa13b0e9587?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1450101499163-c8848c66ca5e?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80",
]

META = {
    "Criminologia": (
        "Prof. Antônio Celso",
        "Fundamentos da criminologia, escolas e política criminal — revisão objetiva para concursos.",
        ["Teoria", "Revisão", "Concurso"],
    ),
    "Direito Administrativo": (
        "Prof. Antonio Daud",
        "Atos administrativos, poderes da Administração e organização administrativa.",
        ["Administração pública", "Lei seca", "Revisão"],
    ),
    "Direito Constitucional": (
        "Prof. Ricardo Torques",
        "Direitos fundamentais, organização do Estado e controle de constitucionalidade.",
        ["CF/88", "Direitos fundamentais", "Revisão"],
    ),
    "Direito Penal": (
        "Prof. Renato Brasileiro",
        "Teoria do crime, penas e parte especial com foco em bancas policiais.",
        ["CP", "Teoria do delito", "Questões"],
    ),
    "Direitos Humanos": (
        "Prof. Mariana Chamon",
        "Sistemas global e regional de proteção e mecanismos na Constituição Federal.",
        ["Tratados", "ONU", "OEA"],
    ),
    "Informática": (
        "Prof. Diego Carvalho",
        "Internet, segurança da informação, hardware e software para concursos.",
        ["TI", "Noções", "Prática"],
    ),
    "Legislação Aplicada aos Servidores (item 3)": (
        "Equipe Legislação",
        "Regime jurídico dos servidores, deveres, direitos e responsabilidades.",
        ["Servidor público", "Lei seca", "DF"],
    ),
    "Legislação Especial": (
        "Equipe Legislação",
        "Leis especiais mais cobradas em editais de segurança e polícia.",
        ["Lei seca", "Edital", "Questões"],
    ),
    "Lei Orgânica do Distrito Federal": (
        "Prof. Carlos Mendonça",
        "Estrutura do DF, competências e dispositivos essenciais da LODF.",
        ["LODF", "Brasília", "Concurso"],
    ),
    "Noções de História e Geografia do DF": (
        "Prof. Geografia DF",
        "Formação territorial, biomas e marcos históricos do Distrito Federal.",
        ["DF", "Geografia", "História"],
    ),
    "Plano Distrital de Política para Mulheres": (
        "Prof. Políticas públicas",
        "Instrumentos de política para mulheres no DF e enfoque em concursos.",
        ["Políticas públicas", "DF", "Lei"],
    ),
    "Português": (
        "Prof. Felipe Luccas",
        "Gramática, interpretação de texto e redação oficial alinhadas ao edital.",
        ["Gramática", "Interpretação", "Redação"],
    ),
    "Administração Financeira e Orçamentária": (
        "Prof. Orçamento",
        "Ciclo orçamentário, LRF e receita/despesa pública com mapas mentais.",
        ["LRF", "4.320/64", "Orçamento"],
    ),
    "Direito Penitenciário": (
        "Prof. Execução Penal",
        "Lei de Execução Penal, regime prisional e direitos do preso.",
        ["LEP", "Execução", "Polícia penal"],
    ),
    "Direito Processual Penal": (
        "Prof. Inquérito",
        "Inquérito policial, ação penal, provas e prisões cautelares.",
        ["CPP", "Processo", "Questões"],
    ),
    "Noções de Primeiros Socorros": (
        "Instrutor SAMU",
        "Atendimento inicial, RCP e situações de emergência em ambiente de concurso.",
        ["Primeiros socorros", "SAMU", "Prática"],
    ),
    "Raciocínio Lógico": (
        "Prof. Lógica",
        "Estruturas lógicas, conjuntos, probabilidade e interpretação de enunciados.",
        ["Lógica", "Matemática básica", "Questões"],
    ),
}


def patch_item(v: dict, index: int) -> None:
    cat = v["category"]
    author, desc, tags = META.get(
        cat,
        (
            "Equipe Svalt",
            f"Material de estudo e revisão em {cat} para sua preparação.",
            ["Estudo", "Revisão", "Concurso"],
        ),
    )
    n = (index % 10) + 1
    v["title"] = f"{cat} — Aula {n:02d}: revisão estratégica"
    v["description"] = desc
    v["thumbnailUrl"] = THUMBS[index % len(THUMBS)]
    v["metadata"]["author"] = author
    v["metadata"]["tags"] = tags
    # Visualizações realistas para catálogo local (não viral de jogo)
    base = 2800 + (index * 173) % 89000
    v["metadata"]["views"] = base
    v["metadata"]["likes"] = min(base // 40, 99999)


def _strip_material_urls(v: dict) -> None:
    for k in ("downloadLessonUrl", "pdfSimplificadoUrl", "pdfMarcacaoUrl", "pdfUrl"):
        v.pop(k, None)


def _apply_demo_materials(data: list) -> None:
    """URLs públicas de exemplo para o player (vídeo + 2 PDFs). Reaplique após cada seed."""
    if not data:
        return
    data[0]["downloadLessonUrl"] = (
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
    )
    data[0]["pdfSimplificadoUrl"] = (
        "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    )
    data[0]["pdfMarcacaoUrl"] = "https://www.africau.edu/images/default/sample.pdf"
    if len(data) > 1:
        data[1]["pdfSimplificadoUrl"] = (
            "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
        )
        data[1]["pdfMarcacaoUrl"] = "https://www.africau.edu/images/default/sample.pdf"


def main() -> None:
    data = json.loads(DATA.read_text(encoding="utf-8"))
    for i, v in enumerate(data):
        _strip_material_urls(v)
        patch_item(v, i)
    _apply_demo_materials(data)
    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=4) + "\n", encoding="utf-8")
    print(f"Atualizado {len(data)} vídeos em {DATA}")


if __name__ == "__main__":
    main()
