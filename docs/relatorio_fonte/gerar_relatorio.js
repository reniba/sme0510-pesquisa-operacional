// Gera o relatório final (docs/relatorio_sme0510_sensores_ru_v2.docx) com docx-js.
// Usa os resultados de results/, inclusive os de main.py --analise-bb (relaxação na planta e
// nós do branch-and-bound).
// Uso (a partir desta pasta, depois de `npm install` e de preparar_figuras.py):
//   node gerar_relatorio.js [saida.docx]      (padrão: ../relatorio_sme0510_sensores_ru_v2.docx)
// Todos os números do texto vêm dos CSVs em results/; se o modelo mudar, rode os
// experimentos de novo e atualize os valores aqui.
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, Footer,
  AlignmentType, HeadingLevel, LevelFormat, WidthType, ShadingType, BorderStyle, PageBreak,
  PageNumber, TabStopType, Math: OMath, MathRun, MathSum, MathSubScript, MathFraction,
} = require("docx");

const FIG = path.join(__dirname, "fig");
const SAIDA = process.argv[2] || path.join(__dirname, "..", "relatorio_sme0510_sensores_ru_v2.docx");
const TAM = JSON.parse(fs.readFileSync(path.join(FIG, "tamanhos.json")));
const LARG = 9070; // largura útil (DXA) em A4 com margens de 2,5 cm
const FONTE = "Arial";

// ---------- auxiliares ----------
function runs(texto, base = {}) { // **negrito** e *itálico* inline
  return texto.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map((s) => {
    if (s.startsWith("**")) return new TextRun({ ...base, text: s.slice(2, -2), bold: true });
    if (s.startsWith("*")) return new TextRun({ ...base, text: s.slice(1, -1), italics: true });
    return new TextRun({ ...base, text: s });
  });
}
const P = (texto, opt = {}) => new Paragraph({
  alignment: opt.align || AlignmentType.JUSTIFIED, spacing: { after: 140, line: 312 },
  indent: opt.semRecuo ? undefined : { firstLine: 567 }, children: runs(texto, opt.run || {}),
});
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
const B = (texto) => new Paragraph({
  numbering: { reference: "marcadores", level: 0 }, alignment: AlignmentType.JUSTIFIED,
  spacing: { after: 80, line: 300 }, children: runs(texto),
});
const quebra = () => new Paragraph({ children: [new PageBreak()] });

let nFig = 0, nTab = 0;
function figura(nome, legenda, larguraPx = 600) {
  nFig += 1;
  const [w, h] = TAM[nome];
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: true,
      children: [new ImageRun({
        type: "png", data: fs.readFileSync(path.join(FIG, nome + ".png")),
        transformation: { width: larguraPx, height: Math.round(larguraPx * h / w) },
        altText: { title: `Figura ${nFig}`, description: legenda, name: nome },
      })],
    }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 },
      children: runs(`**Figura ${nFig}** – ${legenda}`, { size: 18 }) }),
  ];
}

const borda = { style: BorderStyle.SINGLE, size: 4, color: "B8BEC2" };
const bordas = { top: borda, bottom: borda, left: borda, right: borda };
function tabela(legenda, cab, linhas, larguras, opt = {}) {
  nTab += 1;
  const total = larguras.reduce((a, b) => a + b, 0);
  const cel = (txt, i, cabecalho, destaque) => new TableCell({
    width: { size: larguras[i], type: WidthType.DXA }, borders: bordas,
    shading: cabecalho ? { fill: "DCE6E8", type: ShadingType.CLEAR, color: "auto" }
      : destaque ? { fill: "F3EFE6", type: ShadingType.CLEAR, color: "auto" } : undefined,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    children: [new Paragraph({
      alignment: i === 0 || (opt.esquerda || []).includes(i) ? AlignmentType.LEFT : AlignmentType.CENTER,
      children: runs(String(txt), { size: 18, bold: cabecalho || undefined }),
    })],
  });
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 160, after: 80 }, keepNext: true,
      children: runs(`**Tabela ${nTab}** – ${legenda}`, { size: 18 }) }),
    new Table({
      width: { size: total, type: WidthType.DXA }, columnWidths: larguras, alignment: AlignmentType.CENTER,
      rows: [
        new TableRow({ tableHeader: true, children: cab.map((c, i) => cel(c, i, true)) }),
        ...linhas.map((l) => new TableRow({ children: l.map((c, i) => cel(c, i, false, (opt.destacar || []).includes(l[0]))) })),
      ],
    }),
    new Paragraph({ spacing: { after: 120 }, children: [] }),
  ];
}

const mr = (t) => new MathRun(t);
const sub = (b, s) => new MathSubScript({ children: [mr(b)], subScript: [mr(s)] });
const soma = (indice, corpo) => new MathSum({ children: corpo, subScript: [mr(indice)] });
function equacao(partes, num) {
  return new Paragraph({
    tabStops: [{ type: TabStopType.CENTER, position: LARG / 2 }, { type: TabStopType.RIGHT, position: LARG }],
    spacing: { before: 80, after: 80 },
    children: [new TextRun("\t"), new OMath({ children: partes }), new TextRun({ text: num ? `\t(${num})` : "" })],
  });
}

// ---------- conteúdo ----------
const linhaCapa = (t, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: o.antes, after: o.depois ?? 80 },
  children: [new TextRun({ text: t, size: o.size || 24, bold: o.bold })] });
const capa = [
  linhaCapa("UNIVERSIDADE DE SÃO PAULO", { bold: true, antes: 600, depois: 120 }),
  linhaCapa("Instituto de Ciências Matemáticas e de Computação", { depois: 120 }),
  linhaCapa("SME0510 – Introdução à Pesquisa Operacional (2026)", { depois: 1800 }),
  linhaCapa("Posicionamento ótimo de sensores de temperatura no Restaurante Universitário da UFSCar", { size: 36, bold: true, depois: 240 }),
  linhaCapa("Um modelo de cobertura máxima em programação inteira", { size: 28, depois: 1800 }),
  linhaCapa("Renan Correia Monteiro Soares – Nº USP 14605661"),
  linhaCapa("Vitor Alexandre Garcia Vaz – Nº USP 14611432", { depois: 600 }),
  linhaCapa("Docente: Profa. Maristela Oliveira dos Santos"),
  linhaCapa("São Carlos – SP", { antes: 1400, depois: 0 }),
  linhaCapa("Dezembro de 2026", { depois: 0 }),
  quebra(),
];

const resumo = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: "RESUMO", bold: true, size: 26 })] }),
  P("Monitorar a temperatura de ambientes amplos exige mais de um ponto de medição, mas cada sensor tem custo de aquisição, instalação e manutenção. Este trabalho trata o posicionamento de sensores de temperatura no salão de refeições do Restaurante Universitário (RU) da UFSCar, em São Carlos, como um Problema de Localização de Cobertura Máxima (MCLP). A planta foi digitalizada numa malha de 1 m com 626 pontos de demanda, ponderados pela exposição dos ocupantes, e 526 locais candidatos a receber um sensor suspenso. O raio de cobertura deriva da tolerância de medição, do erro do sensor e do gradiente térmico, e a cobertura respeita linha de visada e exclusões junto a portas e balcões térmicos. O modelo de programação inteira binária foi implementado em Python com PuLP e resolvido pelo solver CBC. Com 10 sensores SHT31, a solução ótima cobre 75,1% da exposição ponderada e 90,3% das mesas; 23 sensores atingem o máximo alcançável, 98,4%. A relaxação linear já foi inteira em 13 dos 23 orçamentos, com folga máxima de 0,47 ponto percentual, e só nos demais o CBC precisou ramificar (até 100 nós). A solução exata superou uma heurística construtiva gulosa (1,6 ponto a mais em média), a mesma heurística seguida de busca local por troca (1,2 ponto), um agrupamento K-Means da literatura (5,3 pontos) e uma escolha manual do grupo (7,3 pontos com 12 sensores). O sensor DHT22, mais barato e menos preciso, exigiria 23 sensores para igualar a cobertura de 10 SHT31.", { semRecuo: true }),
  P("**Palavras-chave:** localização de cobertura máxima; programação inteira; relaxação linear; heurísticas; posicionamento de sensores; restaurante universitário.", { semRecuo: true }),
  quebra(),
];

const introducao = [
  H1("1 Introdução"),
  P("Restaurantes universitários concentram, em poucas horas do dia, um grande número de pessoas em ambientes amplos, com fontes de calor como os balcões térmicos que mantêm a comida aquecida e com entrada de ar externo pelas portas. O conforto térmico desses espaços afeta a experiência de quem faz as refeições e o trabalho de quem atende, e acompanhá-lo exige medições confiáveis da temperatura do ar."),
  P("Sensores de temperatura de baixo custo, como os das famílias DHT e SHT ligados a microcontroladores ESP32, tornaram viável o monitoramento contínuo. Ainda assim, cada ponto de medição exige equipamento, instalação, energia e manutenção. Além disso, um único sensor não representa um salão de centenas de metros quadrados: a temperatura medida varia com a posição do sensor e com o escoamento do ar (BAHRIN *et al.*, 2026). Surge então uma pergunta de decisão: com um orçamento de *p* sensores, onde instalá-los?"),
  P("O projeto parte da atividade de 15 de setembro, em que o grupo propôs usar o problema de cobertura para posicionar sensores de temperatura num laboratório de computadores da USP, com uma sala de servidores anexa. Como o enunciado permite modificar o problema inicial, desde que a aplicação continue na USP ou em São Carlos, a ideia foi levada para um ambiente maior, mais ocupado e com mais fontes de calor: o salão de refeições do Restaurante Universitário (RU) da UFSCar, campus São Carlos. O modelo do laboratório continua implementado no código como cenário de teste."),
  P("O problema é formulado como um Problema de Localização de Cobertura Máxima (*Maximal Covering Location Problem*, MCLP), proposto por Church e ReVelle (1974), um dos problemas clássicos de localização e cobertura estudados na disciplina. O **objetivo** do projeto é determinar, para cada orçamento de sensores, as posições que maximizam a exposição térmica dos ocupantes coberta pelas medições, e avaliar quanto a otimização exata ganha em relação a alternativas mais simples. Os objetivos específicos são:"),
  B("digitalizar a planta do salão e transformá-la numa instância do MCLP, com pesos de demanda, raio de cobertura derivado das características do sensor e regras físicas de instalação;"),
  B("resolver o modelo de forma exata para *p* = 1 a 23 e construir a curva de compromisso entre número de sensores e cobertura;"),
  B("analisar a relaxação linear do modelo e relacioná-la com o esforço do *branch-and-bound* do solver;"),
  B("comparar a solução ótima com heurísticas: uma construtiva gulosa, a mesma seguida de busca local por troca, um agrupamento K-Means da literatura e uma escolha manual feita pelo grupo;"),
  B("analisar a sensibilidade dos resultados à resolução da malha, ao raio de cobertura e ao tipo de sensor."),
  P("O restante do texto está organizado assim: a Seção 2 revisa trabalhos relacionados; a Seção 3 descreve o problema e o modelo matemático; a Seção 4 apresenta a implementação, os cenários testados e os resultados; e a Seção 5 resume as conclusões, as limitações e os trabalhos futuros."),
];

const revisao = [
  H1("2 Revisão da literatura"),
  P("Church e ReVelle (1974) introduziram o MCLP no contexto da localização de serviços públicos: dado um número fixo *p* de instalações e uma distância de serviço *S*, o modelo escolhe as posições que maximizam a população atendida a uma distância de até *S*. A formulação usa variáveis binárias de instalação e de cobertura, e os autores a resolveram com programação linear e com heurísticas gulosas, que adicionam uma instalação por vez e depois tentam trocá-las. Este trabalho adota essa formulação, reinterpretando a “população” como a exposição térmica dos ocupantes e a “distância de serviço” como o raio dentro do qual um sensor representa a temperatura com a precisão desejada; a heurística gulosa com troca avaliada na Seção 4 segue a mesma ideia."),
  P("Qin *et al.* (2023) trataram o posicionamento de sensores de temperatura no saguão de *check-in* de um terminal de aeroporto em Xangai. Os autores simularam o campo de temperatura por dinâmica dos fluidos computacional (CFD), usaram uma rede neural de base radial (RBF) para estimar o número de sensores e o agrupamento K-Means para definir suas posições, reduzindo o custo com sensores e o erro médio absoluto das medições. O K-Means desse trabalho é usado aqui como método de comparação."),
  P("Erickson *et al.* (2015) adotaram uma abordagem estatística: modelaram a temperatura e a umidade de um laboratório como processos gaussianos tridimensionais, com núcleo de Matérn, e posicionaram os sensores de forma gulosa pelo critério de informação mútua de Guestrin, Krause e Singh (2005). Os autores observaram que colocar cada novo sensor no ponto de maior incerteza concentra os sensores nas bordas do ambiente e deixa o centro mal estimado, e validaram o modelo com 27 sensores, 20 usados no ajuste e 7 reservados para teste. Diferentemente do presente trabalho, essa abordagem é probabilística e depende de dados medidos."),
  P("Bahrin *et al.* (2026) mediram a distribuição de temperatura em duas salas de aula com ar-condicionado assistido por ventiladores, em *setpoints* de 26 °C a 22 °C, e mostraram que a redução de temperatura observada depende da posição do sensor e da distribuição do escoamento de ar. O resultado reforça que um único ponto de medição não representa um ambiente amplo."),
  P("Por fim, duas normas orientam a medição do ambiente térmico. A ISO 7726 especifica os instrumentos e as alturas de medição: 0,1, 0,6 e 1,1 m para pessoas sentadas e 0,1, 1,1 e 1,7 m para pessoas em pé. A ASHRAE 55 define a zona ocupada, que exclui faixas junto a paredes externas, janelas e equipamentos de climatização, e orienta a medir onde os ocupantes permanecem. Essas normas fundamentam o plano de avaliação a 1,1 m e as zonas de exclusão adotadas aqui."),
  P("Em resumo, Qin *et al.* (2023) combinaram simulação, redes neurais e agrupamento; Erickson *et al.* (2015) usaram modelos probabilísticos com escolha gulosa; e este trabalho usa um modelo de programação inteira resolvido de forma exata, com regras físicas explícitas e comparação direta com heurísticas."),
];

const modelagem = [
  H1("3 Definição do problema e modelagem matemática"),
  H2("3.1 Descrição do problema"),
  P("O salão de refeições do RU da UFSCar (área 1 da Figura 1) ocupa cerca de 29 × 26 m. Ele tem duas alas de mesas nas laterais, um bloco central de mesas organizado em colunas, uma faixa de mesas junto à fachada, corredores de circulação, a fila de serviço e quatro balcões térmicos (três linhas de distribuição e um balcão em U). Dois pátios abertos recortam as laterais do salão."),
  ...figura("f_planta_original", "Planta baixa do Restaurante Universitário da UFSCar; o salão de refeições é a área 1. Fonte: Graco Projetos (2010).", 520),
  P("A gestão do RU dispõe de *p* sensores e quer saber onde instalá-los. Cada sensor fica suspenso do teto e mede a temperatura do ar ao seu redor. Um ponto do salão é considerado **coberto** quando algum sensor está perto o suficiente para que sua leitura represente a temperatura daquele ponto dentro de uma tolerância, sem paredes no caminho. O objetivo é maximizar a exposição dos ocupantes coberta pelas medições. A Seção 3.2 detalha essas regras, e a Seção 3.3 apresenta a formulação."),
  H2("3.2 Construção da instância"),
  H3("Geometria e malha"),
  P("A planta foi digitalizada na escala gráfica do desenho (8,2 px/m), com precisão de cerca de ±0,5 m. Paredes, pátios, divisórias, portas e balcões foram registrados como retângulos e segmentos num arquivo de dados. A Figura 2 sobrepõe essa geometria à planta original, para conferência. O salão foi coberto por uma malha regular de 1 m; cada célula cujo centro cai dentro do salão é um **ponto de demanda**, num total de 626 pontos."),
  ...figura("f_sobreposicao", "Geometria digitalizada sobre a planta original: zonas de peso (cores), divisórias, balcões, portas com raio de exclusão e locais candidatos (pontos).", 470),
  H3("Pesos de demanda"),
  P("Cada ponto recebe um peso *aᵢ* que representa a exposição dos ocupantes, isto é, a densidade de pessoas multiplicada pelo tempo de permanência. As zonas e os pesos estão na Tabela 1. Os valores são premissas do grupo e devem ser validados com observação do uso real do salão."),
  ...tabela("Zonas de demanda e pesos", ["Zona", "Peso aᵢ", "Pontos", "Justificativa"], [
    ["Mesas", "20", "300", "alunos sentados por cerca de 20 min, com alta densidade"],
    ["Fila e serviço diante dos balcões", "16", "50", "fila densa em pé, por alguns minutos"],
    ["Corredor principal (entradas, eixo central e hall)", "10", "177", "fluxo alto, permanência curta"],
    ["Corredores entre mesas", "6", "75", "fluxo moderado"],
    ["Balcões térmicos (equipamento)", "4", "24", "área sem ocupantes; fonte de calor"],
  ], [3000, 1000, 1000, 4070], { esquerda: [3] }),
  H3("Raio de cobertura"),
  P("Um sensor representa bem um ponto quando a diferença de temperatura entre os dois, somada ao erro do próprio sensor, não ultrapassa a tolerância admitida Δ*T*max. Com um gradiente térmico horizontal *g* (°C/m), isso define o raio de cobertura:"),
  equacao([mr("S = "), new MathFraction({ numerator: [sub("ΔT", "max"), mr(" − e")], denominator: [mr("g")] })], ""),
  P("em que *e* é o erro do sensor. Adotou-se Δ*T*max = 1,0 °C, inspirada nas exigências de exatidão da ISO 7726, e o sensor Sensirion SHT31, com erro típico de ±0,2 °C. A Tabela 2 resume os valores. Cada ponto usa o raio da sua própria zona."),
  ...tabela("Parâmetros do raio de cobertura (sensor SHT31)", ["Zona do ponto", "ΔTmax (°C)", "e (°C)", "g (°C/m)", "Raio S (m)"], [
    ["Mesas e corredores", "1,0", "0,2", "0,20", "4,00"],
    ["Fila, serviço e balcões", "1,0", "0,2", "0,35", "2,29"],
  ], [3070, 1500, 1500, 1500, 1500]),
  H3("Locais candidatos e regras físicas"),
  B("**Candidatos:** como o sensor é suspenso do teto, qualquer ponto da malha pode recebê-lo, o que dá 526 candidatos depois das exclusões abaixo."),
  B("**Exclusão por porta:** nenhum candidato a menos de 1,5 m de uma das seis portas externas, onde o ar de fora distorce a leitura."),
  B("**Exclusão por fonte de calor:** nenhum candidato a menos de 1,0 m dos quatro balcões térmicos, seguindo o afastamento de fontes concentradas de calor da ASHRAE 55."),
  B("**Linha de visada:** um sensor só cobre um ponto se o segmento entre eles não atravessar nenhuma parede do salão nem as divisórias que separam as alas de mesas do corredor de entrada. Mesas e balcões não bloqueiam a cobertura, pois ficam abaixo do plano de avaliação."),
  H2("3.3 Formulação matemática"),
  H3("Conjuntos e índices"),
  B("*I*: pontos de demanda (626 centros de célula), indexados por *i*."),
  B("*J*: locais candidatos (526), indexados por *j*."),
  B("*Nᵢ* ⊆ *J*: candidatos que cobrem o ponto *i*, isto é, os *j* com distância euclidiana *dᵢⱼ* ≤ *Sᵢ* e linha de visada livre entre *i* e *j*."),
  B("*I′* = {*i* ∈ *I* : *Nᵢ* ≠ ∅}: pontos alcançáveis por algum candidato (614 pontos)."),
  H3("Parâmetros"),
  B("*aᵢ*: peso de demanda do ponto *i* (Tabela 1)."),
  B("*Sᵢ*: raio de cobertura na zona do ponto *i* (Tabela 2)."),
  B("*p*: número máximo de sensores."),
  H3("Variáveis de decisão"),
  B("*xⱼ* ∈ {0, 1}: vale 1 se um sensor é instalado no candidato *j*."),
  B("*yᵢ* ∈ {0, 1}: vale 1 se o ponto *i* fica coberto."),
  H3("Modelo principal: MCLP"),
  equacao([mr("max  Z = "), soma("i∈I′", [sub("a", "i"), mr("·"), sub("y", "i")])], ""),
  P("sujeito a:", { semRecuo: true }),
  equacao([soma("j∈Nᵢ", [sub("x", "j")]), mr(" ≥ "), sub("y", "i"), mr(",   ∀ i ∈ I′")], "1"),
  equacao([soma("j∈J", [sub("x", "j")]), mr(" ≤ p")], "2"),
  equacao([sub("x", "j"), mr(" ∈ {0, 1},   ∀ j ∈ J")], "3"),
  equacao([sub("y", "i"), mr(" ∈ {0, 1},   ∀ i ∈ I′")], "4"),
  P("A função objetivo maximiza a soma dos pesos dos pontos cobertos. A restrição (1) garante que um ponto só conta como coberto se houver ao menos um sensor instalado no seu conjunto *Nᵢ*. A restrição (2) limita o número de sensores ao orçamento *p*, e as restrições (3) e (4) definem as variáveis como binárias. A cobertura é reportada em porcentagem do peso total de todos os pontos de *I*, isto é, 100 · *Z* dividido pela soma de *aᵢ* em *I*. Como o denominador inclui os 12 pontos sem nenhum candidato ao alcance, o máximo possível é 98,4%."),
  H3("Modelo auxiliar: LSCP"),
  P("Para saber quantos sensores bastam para cobrir todos os pontos alcançáveis, resolve-se também o problema de cobertura de conjuntos (LSCP):"),
  equacao([mr("min  "), soma("j∈J", [sub("x", "j")])], ""),
  equacao([soma("j∈Nᵢ", [sub("x", "j")]), mr(" ≥ 1,   ∀ i ∈ I′")], "5"),
  equacao([sub("x", "j"), mr(" ∈ {0, 1},   ∀ j ∈ J")], "6"),
  P("O valor ótimo do LSCP (23 sensores) define até onde vai a varredura de *p* no MCLP."),
  H3("Relaxação linear"),
  P("A relaxação linear do MCLP mantém o objetivo e as restrições (1) e (2), mas troca as restrições binárias (3) e (4) por limites contínuos:"),
  equacao([mr("0 ≤ "), sub("x", "j"), mr(" ≤ 1,  ∀ j ∈ J;     0 ≤ "), sub("y", "i"), mr(" ≤ 1,  ∀ i ∈ I′")], "7"),
  P("Por ter mais soluções viáveis, a relaxação dá um **limite superior** para o ótimo inteiro e é resolvida pelo método simplex. Quando a sua solução já é inteira, ela é também a solução ótima do MCLP; quando há variáveis fracionárias, o solver precisa ramificar (*branch-and-bound*). A Seção 4.3 analisa as duas situações."),
  H2("3.4 Premissas e simplificações"),
  B("O modelo é bidimensional: avalia um plano a 1,1 m de altura e não representa a variação vertical de temperatura."),
  B("A cobertura é binária e isotrópica: um ponto está coberto ou não, e o raio é igual em todas as direções."),
  B("Os pesos, a tolerância e os gradientes térmicos são premissas, não medições."),
  B("A geometria vem de uma planta de baixa resolução; portas, divisórias, mesas e balcões precisam ser conferidos no local."),
  B("O modelo é estático e não distingue horários de pico de horários vazios."),
];

const experimentos = [
  H1("4 Experimentos computacionais"),
  H2("4.1 Implementação"),
  P("O modelo foi implementado em **Python 3.14** com a biblioteca de modelagem **PuLP 3.3.2** e resolvido pelo solver de código aberto **CBC** (COIN-OR Branch and Cut), distribuído com o PuLP. O CBC resolve a relaxação linear pelo simplex e, quando ela não é inteira, aplica *branch-and-cut*: ramificação, cortes e podas até provar a otimalidade. As heurísticas (gulosa, busca local por troca e K-Means) foram implementadas com NumPy, e pandas e Matplotlib tabulam os resultados e geram as figuras. Os experimentos rodaram num computador pessoal com processador Intel Core i7-8565U (1,8 GHz, 8 *threads*) e 16 GB de memória. Cada modelo teve limite de 120 s na varredura principal e de 600 s nos experimentos de malha; todos foram resolvidos com otimalidade provada."),
  P("O código está organizado em módulos: construção da instância a partir do arquivo de geometria, modelos MCLP, LSCP e sua relaxação linear, heurísticas, experimentos e visualização. Toda a geometria, os pesos e os parâmetros do sensor ficam em arquivos JSON, e cada experimento é reproduzido por uma linha de comando descrita no README do repositório."),
  H2("4.2 Dados e cenários testados"),
  P("A instância não foi gerada aleatoriamente: ela foi construída a partir da planta real do RU, como descrito na Seção 3.2. Sobre essa instância, foram testados os cenários da Tabela 3."),
  ...tabela("Cenários testados", ["Cenário", "Descrição", "Valores de p"], [
    ["E1 – Base", "MCLP com malha de 1 m e sensor SHT31; LSCP", "1 a 23"],
    ["E2 – Relaxação linear", "MCLP com variáveis contínuas em [0, 1] (equação 7): limite superior e variáveis fracionárias", "1 a 23"],
    ["E3 – Heurísticas", "construtiva gulosa; gulosa + busca local por troca; K-Means ponderado com ajuste ao candidato válido mais próximo (melhor de 5 sementes); todas avaliadas com as mesmas regras", "1 a 23"],
    ["E4 – Escolha manual", "12 posições marcadas pelo grupo sem otimização, avaliadas onde estão", "12"],
    ["E5 – Sensor DHT22", "sensor mais barato (±0,5 °C): raios multiplicados por 0,625", "1 a 42"],
    ["E6 – Malha de 0,5 m", "MCLP e K-Means com malha de 0,5 m (2.503 pontos, 2.070 candidatos); soluções avaliadas na malha de 0,5 m", "1 a 15"],
    ["E7 – Raio pela metade", "E6 repetido com todos os raios divididos por 2", "1 a 15"],
  ], [2100, 5370, 1600], { esquerda: [1] }),
  H2("4.3 Resultados"),
  H3("Solução de referência (p = 10)"),
  P("A Figura 3 mostra a solução ótima com 10 sensores. Quatro sensores ficam ao longo da faixa sul, junto ao corredor transversal, cobrindo as mesas dos dois lados; cada ala lateral recebe um sensor no centro; e os demais cobrem o bloco central, o eixo de circulação e o hall. A solução cobre **75,1%** da exposição ponderada e **90,3%** das mesas, e foi obtida em menos de 0,5 s."),
  ...figura("f_solucao_p10", "Solução ótima com p = 10 sensores SHT31 (estrelas) e seus raios de cobertura sobre o mapa de pesos.", 470),
  H3("Compromisso entre número de sensores e cobertura"),
  P("A Tabela 4 e a Figura 4 mostram a cobertura para cada orçamento. Como as mesas têm o maior peso, os primeiros 8 sensores vão quase todos para elas, que chegam a 90% de cobertura. A partir daí, o modelo passa a cobrir o corredor principal e a fila de serviço. O ganho por sensor é decrescente: cerca de 9 pontos percentuais por sensor até *p* = 5, de 2 a 3 pontos entre *p* = 10 e 18 e menos de 1 ponto após *p* = 20. Com 23 sensores atinge-se o máximo alcançável, 98,4%. A cobertura de uma zona pode cair quando *p* aumenta, pois o modelo maximiza apenas o total e reposiciona todos os sensores a cada orçamento."),
  ...tabela("Cobertura ponderada por número de sensores (cenário E1)", ["p", "Total", "Mesas", "Corredor principal", "Corredores entre mesas", "Fila e serviço"], [
    ["1", "10,2%", "15,3%", "0,6%", "0,0%", "0,0%"],
    ["3", "28,7%", "41,7%", "1,7%", "20,0%", "0,0%"],
    ["5", "46,2%", "66,3%", "1,7%", "45,3%", "0,0%"],
    ["8", "66,4%", "90,3%", "13,6%", "77,3%", "6,0%"],
    ["10", "75,1%", "90,3%", "49,2%", "77,3%", "24,0%"],
    ["12", "80,8%", "93,7%", "58,8%", "92,0%", "34,0%"],
    ["16", "90,5%", "94,0%", "97,2%", "90,7%", "54,0%"],
    ["20", "97,2%", "100,0%", "98,3%", "100,0%", "76,0%"],
    ["23", "98,4%", "100,0%", "100,0%", "100,0%", "84,0%"],
  ], [800, 1400, 1400, 1800, 2000, 1670], { destacar: ["10"] }),
  ...figura("f_curva_pareto", "Cobertura total e por zona em função do número de sensores; a linha pontilhada marca o valor do LSCP (23 sensores).", 560),
  H3("Relaxação linear e branch-and-bound"),
  P("A Tabela 5 compara, para cada orçamento, o valor da relaxação linear (equação 7) com o ótimo inteiro e mostra quantos nós o CBC explorou na árvore de *branch-and-bound*, lidos do registro (*log*) do solver. Em **13 dos 23** orçamentos (*p* = 1 a 11, 20 e 22) a relaxação já saiu inteira, sem nenhuma variável fracionária: o simplex encontrou diretamente a solução ótima, o CBC não explorou nenhum nó e resolveu o MCLP em cerca de 0,3 s."),
  P("Nos demais, a relaxação espalha o orçamento em frações. A Figura 5 mostra isso para *p* = 13: em vez de 13 sensores inteiros, a relaxação distribui o valor 13 por **69 locais**, todos fracionários e nenhum acima de 0,62, colocando “pedaços” de sensor em quase todas as regiões do salão. Essa solução cobre 83,82%, mais que qualquer solução inteira, mas não é instalável. O *branch-and-bound* precisou de 78 nós para chegar à solução inteira da direita (83,35%)."),
  ...figura("f_relax_planta", "Relaxação linear com p = 13 (esquerda): cada círculo é um local com xⱼ > 0, com tamanho e cor proporcionais ao valor. À direita, a solução ótima inteira com os mesmos 13 sensores, encontrada pelo branch-and-bound.", 600),
  P("A Figura 6 resume o esforço do solver em todos os orçamentos. A ramificação aparece só onde a relaxação é fracionária: de *p* = 12 a 18 foram explorados de 20 a 100 nós, e o tempo médio subiu para 5,5 s, com máximo de 10,9 s em *p* = 18. Em *p* = 19, 21 e 23, a relaxação também é fracionária, mas o CBC fechou a folga já no nó raiz, com cortes ou com uma solução inteira de valor igual ao limite, sem ramificar. Em todos os casos, a folga entre a relaxação e o ótimo foi pequena, de no máximo **0,47 ponto percentual**, o que indica uma formulação forte e explica por que a árvore de busca fica pequena (no máximo 100 nós, num modelo com 1.140 variáveis binárias)."),
  ...tabela("Relaxação linear, ótimo inteiro e esforço do branch-and-bound (cenário E2)", ["p", "Relaxação (limite)", "Ótimo inteiro", "Folga (p.p.)", "x fracionários", "Nós do B&B", "Tempo do MCLP (s)"], [
    ["5", "46,23%", "46,23%", "0,00", "0", "0", "0,36"],
    ["10", "75,10%", "75,10%", "0,00", "0", "0", "0,34"],
    ["11", "78,37%", "78,37%", "0,00", "0", "0", "0,39"],
    ["12", "81,16%", "80,85%", "0,31", "69", "26", "5,57"],
    ["13", "83,82%", "83,35%", "0,47", "69", "78", "8,39"],
    ["15", "88,63%", "88,24%", "0,39", "100", "32", "6,13"],
    ["17", "92,77%", "92,39%", "0,38", "102", "74", "8,14"],
    ["18", "94,54%", "94,23%", "0,31", "84", "100", "10,89"],
    ["19", "96,07%", "96,01%", "0,06", "82", "0", "1,41"],
    ["20", "97,17%", "97,17%", "0,00", "0", "0", "0,27"],
    ["23", "98,42%", "98,42%", "0,00", "38", "0", "0,23"],
  ], [700, 1500, 1400, 1150, 1400, 1300, 1620], { destacar: ["13"] }),
  ...figura("f_nos_bb", "Nós explorados pelo branch-and-bound do CBC (barras) e tempo de solução do MCLP (linha) por número de sensores; os quadrados na base indicam se a relaxação linear foi inteira (cinza) ou fracionária (laranja).", 560),
  P("A contagem de nós vem de uma segunda execução dos mesmos modelos com o registro do CBC ativado; os tempos da tabela são os da execução do cenário E2."),
  H3("Comparação com o K-Means"),
  P("O método de Qin *et al.* (2023) foi reproduzido em versão ponderada: os pontos de demanda são agrupados por K-Means, com pesos *aᵢ* e inicialização K-Means++, e cada centroide é deslocado para o candidato válido mais próximo ainda não escolhido. A solução é avaliada com as mesmas regras de cobertura do MCLP. O MCLP superou o K-Means em todos os orçamentos, com distância média de **5,3 pontos percentuais** e máxima de 9,6 pontos com *p* = 3. A diferença se explica pelo critério: o K-Means minimiza a distância dos pontos ao centro do grupo, e não a cobertura dentro do raio, e por isso tende a pôr sensores sobre corredores entre áreas de mesas (Figura 7)."),
  ...figura("f_kmeans_plantas", "Solução ótima (esquerda) e do K-Means com ajuste aos candidatos (direita) para p = 10; os X vermelhos são os centroides brutos.", 600),
  H3("Heurísticas construtiva e de melhoria"),
  P("Para avaliar heurísticas clássicas, foi implementada a heurística **construtiva gulosa** de Church e ReVelle (1974): a cada passo, instala-se o sensor que mais aumenta o peso coberto, até completar *p* sensores. Em seguida, uma heurística de **melhoria por troca** (busca local 1-*swap*, de melhor melhoria) testa substituir cada sensor escolhido por cada candidato livre e aplica a troca que mais aumenta a cobertura, repetindo até que nenhuma troca melhore a solução (ótimo local). A Tabela 6 e a Figura 8 comparam essas heurísticas com o ótimo e com o K-Means."),
  ...tabela("Cobertura do ótimo e das heurísticas (cenário E3)", ["p", "MCLP (ótimo)", "Guloso", "Guloso + troca", "Trocas", "K-Means"], [
    ["3", "28,74%", "28,74%", "28,74%", "0", "19,18%"],
    ["6", "54,04%", "53,44%", "53,49%", "1", "47,76%"],
    ["8", "66,43%", "64,72%", "65,40%", "2", "60,71%"],
    ["10", "75,10%", "73,65%", "74,33%", "2", "72,14%"],
    ["13", "83,35%", "82,01%", "82,08%", "1", "79,27%"],
    ["15", "88,24%", "86,27%", "86,46%", "2", "84,73%"],
    ["18", "94,23%", "91,00%", "91,97%", "4", "90,26%"],
    ["20", "97,17%", "93,77%", "94,78%", "4", "91,27%"],
    ["23", "98,42%", "96,18%", "97,02%", "4", "91,84%"],
  ], [800, 1700, 1500, 1800, 1200, 2070], { destacar: ["10"] }),
  ...figura("f_relax_heur", "Esquerda: cobertura da relaxação linear, do ótimo e das heurísticas por número de sensores. Direita: distância de cada heurística ao ótimo e folga da relaxação (barras), em pontos percentuais.", 600),
  P("O guloso acertou o ótimo de *p* = 1 a 5 e ficou, em média, **1,6 ponto** abaixo dele (máximo de 3,6 pontos); a busca local reduziu essa distância para **1,2 ponto** em média (máximo de 2,4), com no máximo 8 trocas e menos de 0,05 s por orçamento. As duas superaram o K-Means em todos os orçamentos, porque, ao contrário dele, avaliam diretamente a cobertura dentro do raio. A distância das heurísticas cresce com *p*: com muitos sensores, as escolhas feitas no começo da construção gulosa limitam as seguintes, e trocar um sensor por vez não basta para desfazê-las. Nenhuma heurística atingiu o ótimo para *p* ≥ 6, e o ganho do método exato custa poucos segundos."),
  H3("Comparação com uma escolha manual"),
  P("Antes de ver os resultados do modelo, o grupo marcou 12 posições que considerava boas, sem otimização: o centro das alas, a faixa sul, as colunas centrais e as entradas. Essas posições foram avaliadas exatamente onde foram marcadas, com as mesmas regras, e comparadas ao K-Means e ao MCLP com *p* = 12 (Tabela 7 e Figura 9). O ótimo cobre **7,3 pontos percentuais** a mais que a escolha manual, cerca de 10% a mais; a maior diferença está na fila diante dos balcões, com 6% de cobertura na escolha intuitiva contra 34% no ótimo, que posiciona dois sensores próximos à fila e ao balcão em U. Com 12 sensores, a heurística gulosa com troca (79,8%) também supera a escolha manual."),
  ...tabela("Escolha manual, K-Means e MCLP com p = 12", ["Método", "Cobertura (malha 1 m)", "Cobertura (malha 0,5 m)", "Mesas", "Fila e serviço"], [
    ["Escolha do grupo", "73,6%", "74,3%", "86,3%", "6,0%"],
    ["K-Means", "77,6%", "80,0%", "92,0%", "16,0%"],
    ["MCLP (ótimo)", "80,8%", "82,1%", "93,7%", "34,0%"],
  ], [2470, 1800, 1800, 1500, 1500], { destacar: ["MCLP (ótimo)"] }),
  ...figura("f_manual_plantas", "Doze sensores escolhidos pelo grupo (esquerda), pelo K-Means (centro) e pelo MCLP (direita).", 600),
  H3("Sensibilidade ao tipo de sensor"),
  P("O DHT22 é mais barato, mas tem erro típico de ±0,5 °C. Pela equação do raio, a parcela da tolerância que sobra para a variação espacial cai de 0,8 °C para 0,5 °C, e todos os raios ficam multiplicados por 0,625: 2,5 m nas mesas e 1,43 m perto dos balcões. A Tabela 8 mostra o efeito. Com 10 sensores, a cobertura cai de 75,1% para 39,8%, e o DHT22 precisa de 23 sensores para igualar os 75% de 10 SHT31. Assim, o sensor mais preciso compensa se cada ponto de medição com ele custar menos de 2,3 vezes o ponto com DHT22; como a placa ESP32 e a instalação entram nos dois casos, essa condição tende a ser satisfeita. A Figura 10 mostra a solução com 10 DHT22."),
  ...tabela("Comparação entre os sensores SHT31 e DHT22", ["Indicador", "SHT31 (±0,2 °C)", "DHT22 (±0,5 °C)"], [
    ["Raio nas mesas / perto dos balcões", "4,0 m / 2,29 m", "2,5 m / 1,43 m"],
    ["Cobertura com 5 sensores", "46,2%", "20,7%"],
    ["Cobertura com 10 sensores", "75,1%", "39,8%"],
    ["Cobertura com 15 sensores", "88,2%", "56,2%"],
    ["Cobertura com 20 sensores", "97,2%", "68,9%"],
    ["Sensores para atingir 75%", "10", "23 (75,5%)"],
    ["Sensores para cobrir todo o alcançável (LSCP)", "23 (98,4%)", "42 (96,1%)"],
  ], [4270, 2400, 2400]),
  ...figura("f_dht22_p10", "Solução ótima com 10 sensores DHT22: raios menores deixam a maior parte do salão descoberta (39,8%).", 420),
  H3("Sensibilidade à malha e ao raio"),
  P("Para avaliar o efeito da discretização, os cenários E6 e E7 resolveram o problema também com malha de 0,5 m. Como cada malha tem seus próprios pontos, todas as soluções foram avaliadas na malha de 0,5 m, com as mesmas regras (Tabela 9 e Figura 11). Refinar a malha alterou a cobertura em menos de 2 pontos percentuais e nem sempre para melhor: até *p* = 11, a solução ótima da malha de 1 m cobre um pouco mais que a da malha de 0,5 m, porque as posições da malha de 1 m não fazem parte dos candidatos da malha de 0,5 m e cada modelo é ótimo apenas para a sua discretização. Com o raio pela metade, a cobertura cai cerca de três vezes, e a vantagem relativa do ótimo sobre o K-Means sobe de cerca de 20% para cerca de 40%: com raios pequenos há menos sobreposição para compensar posicionamentos ruins."),
  ...tabela("Cobertura com p = 10 avaliada na malha de 0,5 m", ["Cenário", "MCLP 1,0 m", "MCLP 0,5 m", "K-Means 1,0 m", "K-Means 0,5 m"], [
    ["Raio original (4 m)", "77,9%", "77,1%", "75,8%", "74,4%"],
    ["Raio pela metade (2 m)", "26,3%", "26,6%", "21,5%", "20,7%"],
  ], [2670, 1600, 1600, 1600, 1600]),
  ...figura("f_malhas_curvas", "Cobertura (esquerda) e tempo de solução em escala logarítmica (direita) para as malhas de 1,0 e 0,5 m e os dois métodos.", 600),
  H2("4.4 Tempos de execução"),
  P("A Tabela 10 resume o custo computacional. Com malha de 1 m, cada MCLP é resolvido em no máximo 11 s, e o tempo depende sobretudo de a relaxação linear ser inteira ou não. A malha de 0,5 m tem 15 vezes mais ligações de cobertura (cerca de 298 mil contra 19 mil), e o tempo total do MCLP sobe cerca de 13 vezes, com um modelo chegando a 63 s. As heurísticas levam centésimos de segundo, mas a diferença de tempo, de poucos segundos, é pequena diante do ganho de cobertura do método exato. Os tempos variam um pouco entre execuções no mesmo computador."),
  ...tabela("Tempos de execução", ["Experimento", "Modelos", "Tempo por modelo", "Tempo total"], [
    ["MCLP, malha 1 m, SHT31 (E1/E2)", "23", "0,2 a 10,9 s", "59 s"],
    ["Relaxação linear, malha 1 m (E2)", "23", "0,1 a 0,5 s", "6,6 s"],
    ["Guloso / guloso + troca, malha 1 m (E3)", "23 cada", "até 0,04 s", "0,2 s / 0,4 s"],
    ["K-Means, malha 1 m, 5 sementes (E3)", "23", "até 0,4 s", "4,6 s"],
    ["MCLP, malha 1 m, DHT22 (E5)", "28 + LSCP", "0,1 a 11,1 s", "40 s"],
    ["MCLP, malha 0,5 m (E6)", "15", "1,1 a 63,3 s", "208 s"],
    ["K-Means, malha 0,5 m, 5 sementes (E6)", "15", "até 0,6 s", "4,5 s"],
    ["MCLP, malha 0,5 m, raio pela metade (E7)", "15", "0,4 a 4,6 s", "22 s"],
  ], [4070, 1500, 1900, 1600]),
];

const conclusoes = [
  H1("5 Conclusões"),
  P("Este trabalho formulou o posicionamento de sensores de temperatura no salão de refeições do RU da UFSCar como um Problema de Localização de Cobertura Máxima e o resolveu de forma exata. A modelagem traduziu elementos físicos e normativos (tolerância de medição, erro do sensor, gradiente térmico, linha de visada e afastamento de portas e fontes de calor) em parâmetros e conjuntos de um modelo de programação inteira, mantendo a formulação clássica de Church e ReVelle (1974)."),
  P("Os resultados mostram que 10 sensores SHT31 bem posicionados cobrem 75,1% da exposição ponderada e 90% das mesas, e que 23 sensores atingem o máximo alcançável. A relaxação linear do modelo foi inteira em 13 dos 23 orçamentos e ficou a no máximo 0,47 ponto do ótimo nos demais, o que explica os tempos de solução de poucos segundos: o *branch-and-bound* só ramificou quando a relaxação era fracionária, e mesmo assim explorou no máximo 100 nós. A otimização exata superou todas as alternativas testadas: a heurística gulosa (1,6 ponto a menos em média), a gulosa com busca local por troca (1,2 ponto), o agrupamento K-Means (5,3 pontos) e a escolha intuitiva do grupo (7,3 pontos com 12 sensores). As heurísticas que avaliam a cobertura diretamente ficaram bem mais perto do ótimo que o K-Means. A análise de sensibilidade mostrou que a escolha do sensor pesa mais que a resolução da malha: o DHT22 exigiria 2,3 vezes mais pontos de medição para a mesma cobertura, enquanto a malha mais fina mudou a cobertura em menos de 2 pontos a um custo 13 vezes maior. Como proposta prática, recomenda-se começar com 8 a 10 sensores SHT31 com ESP32 nas posições indicadas pelo modelo, acompanhar as leituras num painel e usar as medições para recalibrar o modelo."),
  H2("Limitações"),
  B("O modelo é bidimensional e estático: avalia um plano a 1,1 m e não considera a variação vertical nem a variação ao longo do dia. Um sensor suspenso do teto ficaria, na prática, a 2–2,5 m de altura."),
  B("Os pesos, a tolerância e os gradientes térmicos são premissas, e os valores de erro dos sensores são os típicos informados pelos fabricantes."),
  B("A geometria foi tirada de uma planta de baixa resolução, com precisão de cerca de 0,5 m; portas, divisórias, mesas e balcões precisam ser conferidos no local."),
  B("A cobertura é binária e isotrópica, e não representa o escoamento de ar nem a influência direta dos balcões sobre pontos vizinhos."),
  H2("Trabalhos futuros"),
  B("Visitar o RU para conferir a geometria e observar a ocupação, recalibrando os pesos."),
  B("Medir a temperatura no salão para estimar os gradientes reais e, a partir deles, o raio de cobertura."),
  B("Testar heurísticas mais elaboradas vistas na disciplina, como *relax-and-fix* e GRASP, para instâncias maiores em que o método exato fique lento."),
  B("Comparar a solução com a abordagem de processos gaussianos e informação mútua de Erickson *et al.* (2015), usando o erro de previsão em sensores de teste como métrica independente."),
  B("Estender o modelo para três dimensões e para a umidade relativa, que o SHT31 também mede, e incluir a variação temporal da ocupação."),
];

const refs = [
  "AMERICAN SOCIETY OF HEATING, REFRIGERATING AND AIR-CONDITIONING ENGINEERS. **ANSI/ASHRAE Standard 55**: thermal environmental conditions for human occupancy. Atlanta: ASHRAE.",
  "BAHRIN, S. Z.; MUHAMAD, N. A.; LAW, K. H. *et al.* Study on classroom temperature distribution in hybrid cooling system at different air conditioner setpoints. *In*: IEEE INTERNATIONAL CONFERENCE IN POWER ENGINEERING APPLICATIONS (ICPEA), 6., 2026. **Anais** [...]. IEEE, 2026. DOI: 10.1109/ICPEA69349.2026.11533711.",
  "CHURCH, R.; REVELLE, C. The maximal covering location problem. **Papers of the Regional Science Association**, v. 32, n. 1, p. 101–118, 1974.",
  "COIN-OR FOUNDATION. **CBC**: COIN-OR Branch and Cut solver. Disponível em: https://github.com/coin-or/Cbc. Acesso em: dez. 2026.",
  "ERICKSON, P.; CLINE, M.; TIRPANKAR, N.; HENDERSON, T. Gaussian processes for multi-sensor environmental monitoring. *In*: IEEE INTERNATIONAL CONFERENCE ON MULTISENSOR FUSION AND INTEGRATION FOR INTELLIGENT SYSTEMS (MFI), 2015, San Diego. **Anais** [...]. IEEE, 2015.",
  "GRACO PROJETOS, EMPREENDIMENTOS E CONSTRUÇÃO LTDA. **Restaurante Universitário – UFSCar – Campus São Carlos – SP**: planta baixa, cortes e elevações. 2010.",
  "GUESTRIN, C.; KRAUSE, A.; SINGH, A. Near-optimal sensor placements in Gaussian processes. *In*: INTERNATIONAL CONFERENCE ON MACHINE LEARNING, 22., 2005. **Proceedings** [...]. ACM, 2005. p. 265–272.",
  "INTERNATIONAL ORGANIZATION FOR STANDARDIZATION. **ISO 7726**: ergonomics of the thermal environment — instruments for measuring physical quantities. Genebra: ISO, 1998.",
  "MITCHELL, S.; O’SULLIVAN, M.; DUNNING, I. **PuLP**: a linear programming toolkit for Python. Auckland: The University of Auckland, 2011.",
  "QIN, Z.; GUO, J.; LI, Y.; ZHANG, L. Sensor optimization in large spaces based on RBF neural networks and K-means cluster analysis. *In*: INTERNATIONAL CONFERENCE ON NETWORK AND INFORMATION SYSTEMS FOR COMPUTERS (ICNISC), 9., 2023. **Anais** [...]. IEEE, 2023. DOI: 10.1109/ICNISC60562.2023.00085.",
];
const referencias = [H1("Referências"),
  ...refs.map((r) => new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 160, line: 276 }, children: runs(r) }))];

// ---------- documento ----------
const pagina = { size: { width: 11906, height: 16838 }, margin: { top: 1418, right: 1418, bottom: 1418, left: 1418 } };
const doc = new Document({
  creator: "Renan Correia Monteiro Soares; Vitor Alexandre Garcia Vaz",
  title: "Posicionamento ótimo de sensores de temperatura no RU da UFSCar",
  description: "Relatório final do projeto de SME0510 – Introdução à Pesquisa Operacional (2026)",
  styles: {
    default: { document: { run: { font: FONTE, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONTE, size: 30, bold: true, color: "18242B" },
        paragraph: { spacing: { before: 360, after: 180 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONTE, size: 26, bold: true, color: "1F6F78" },
        paragraph: { spacing: { before: 280, after: 140 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONTE, size: 22, bold: true, color: "18242B" },
        paragraph: { spacing: { before: 220, after: 100 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [{ reference: "marcadores", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•",
    alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] },
  sections: [
    { properties: { page: pagina }, children: [...capa, ...resumo] },
    { properties: { page: { ...pagina, pageNumbers: { start: 1 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
        children: [new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })] }) },
      children: [...introducao, ...revisao, ...modelagem, ...experimentos, ...conclusoes, ...referencias] },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(SAIDA, buf);
  console.log("ok", SAIDA, buf.length, "bytes;", nFig, "figuras,", nTab, "tabelas");
});
