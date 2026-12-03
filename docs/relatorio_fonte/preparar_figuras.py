"""Reduz as figuras de results/ (300 dpi) para o relatório .docx.

Uso, a partir da raiz do repositório:
    .venv/bin/python docs/relatorio_fonte/preparar_figuras.py
Gera docs/relatorio_fonte/fig/*.png e fig/tamanhos.json, lidos por gerar_relatorio.js.
"""
import json
import os

from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
FIG = os.path.join(AQUI, "fig")

FIGURAS = {
    "f_planta_original": "img/2_planta14.webp",
    "f_sobreposicao": "results/salao/sobreposicao_planta.png",
    "f_solucao_p10": "results/salao/planta_salao_p10.png",
    "f_curva_pareto": "results/salao/curva_pareto_salao.png",
    "f_kmeans_plantas": "results/salao/comparacao_planta_mclp_vs_kmeans.png",
    "f_relax_heur": "results/salao/relaxacao_heuristicas.png",
    "f_manual_plantas": "results/salao/comparacao_manual_plantas.png",
    "f_malhas_curvas": "results/salao/comparacao_malhas_curvas.png",
    "f_dht22_p10": "results/salao_raio062/planta_salao_cobertura.png",
    # relatório 2: relaxação linear na planta e nós do branch-and-bound (main.py --analise-bb)
    "f_relax_planta": "results/salao/relaxacao_planta_p13.png",
    "f_nos_bb": "results/salao/nos_branch_and_bound.png",
}

if __name__ == "__main__":
    os.makedirs(FIG, exist_ok=True)
    tamanhos = {}
    for nome, origem in FIGURAS.items():
        im = Image.open(os.path.join(RAIZ, origem)).convert("RGB")
        largura = 1800 if im.width > 1800 else 1400
        im = im.resize((largura, round(im.height * largura / im.width)), Image.LANCZOS)
        im.save(os.path.join(FIG, nome + ".png"), optimize=True)
        tamanhos[nome] = [im.width, im.height]
    with open(os.path.join(FIG, "tamanhos.json"), "w") as f:
        json.dump(tamanhos, f)
    print(f"{len(tamanhos)} figuras em {FIG}")
