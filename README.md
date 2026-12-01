# Alta Vista Residence: apresentação interativa da marca

Site de apresentação da identidade visual do **Alta Vista Residence**, construído a partir do *Guia de Identidade Visual, edição 01 (outubro 2026)*.

## Como abrir

O site usa módulos ES, por isso precisa ser servido por HTTP. Abrir o `index.html` direto do disco não funciona.

```bash
npx serve .            # ou: python3 -m http.server 8080
```

Funciona como site estático em qualquer hospedagem (GitHub Pages, Netlify, Vercel). Não há etapa de build: todas as bibliotecas ficam em `assets/vendor/` e o site funciona offline. A única exceção são as fontes do Google Fonts.

## O que tem na página

| Seção | Interação |
|---|---|
| Abertura | O símbolo se desenha traço a traço e ganha o preenchimento dourado |
| Hero 3D | O símbolo fica em camadas douradas (uma por contorno) com luz que segue o mouse, *bloom*, partículas com profundidade de campo (bokeh) e parallax. Clicar no símbolo dispara uma onda que sai do lago para as margens. Ao rolar, as camadas se abrem como um relevo topográfico |
| Essência / Nome | Títulos revelados palavra por palavra, cartões com *tilt* 3D e brilho, palavras gigantes em paralaxe, ícones que se desenham no hover |
| Construção do símbolo | Narrativa fixa na rolagem a partir do lago preservado no centro do terreno: a água, as margens, a vida ao redor, o selo e o nome |
| Versões | Troca entre vertical, horizontal e símbolo, área de proteção (x = ¼ do símbolo) no hover e controle de redução com os tamanhos mínimos do guia |
| Fundos / usos incorretos | Prévia das 4 combinações de fundo com luz que acompanha o mouse. Cartões viram para mostrar o uso correto |
| Paleta | Faixas que expandem no hover (com reflexo metálico nos dourados) e copiam o HEX no clique |
| Tipografia | Teste de fonte editável (Marcellus / DM Sans), controle de tamanho e hierarquia |
| AVRA | Seção "Um empreendimento da AVRA Incorporadora" e endosso secundário no hero e no fechamento |
| Estúdio 3D | Mockups refeitos em WebGL a partir dos mockups aprovados: **totem de entrada** (anoitece com luz de chão), **recepção do pavilhão** (halo retroiluminado), **kit de apresentação** com endosso AVRA (a tampa abre), **caderno Mata** com foil (abre), **crachá** com endosso AVRA (balança e gira) e **chaveiro** dourado (gira e salta). Dá para arrastar e clicar em todos |
| Tapume 3D | Os painéis da campanha se abrem como dominó durante a rolagem |
| Instagram / stories | Tablet e celular em CSS 3D que reagem ao mouse |
| Galeria | Os mockups do guia em rolagem horizontal com paralaxe interna e *lightbox* |
| Arquivos | Botões que copiam o SVG oficial do logo (vertical, horizontal, símbolo) e do P01; os arquivos ficam em `assets/brand/` |

A página respeita `prefers-reduced-motion`, que desativa a rolagem suave e as animações longas.

## Realidade aumentada: fio dental (`ar/`)

Página separada em `ar/index.html`: uma dentadura 3D aparece em cima de um marcador impresso e um fio dental passa vão por vão nos dentes de baixo, tirando a sujeira.

- **Marcador:** `ar/assets/marcador.png` (imprima com 10 a 20 cm ou mostre em outra tela). O alvo compilado do MindAR é `ar/assets/marcador.mind`.
- **Interação:** 1 dedo gira para os lados e inclina, 2 dedos aproximam (pinça) e movem, toque duplo volta à vista inicial. Tocar num dente destaca e mostra o nome e a função; nos dentes de baixo o fio vai até o vão mais próximo. Botões: pausar, abrir/fechar a boca, separar os arcos, sujar de novo e centralizar.
- **Fixar na tela (📌):** a dentadura para de seguir o marcador e fica parada na tela, para examinar sem precisar manter o marcador à vista. Quando o marcador sai de vista, ela também fica onde estava.
- **Carregamento:** o rastreador (MindAR + TensorFlow) e o marcador são baixados enquanto a pessoa lê a tela de abertura (`modulepreload` + `fetch` em segundo plano). Numa rede de 4 Mbps simulada, o tempo entre tocar em "Abrir câmera" e o rastreador ficar pronto caiu de ~9,4 s para ~2,1 s.
- **Sem câmera:** `ar/index.html?3d` (ou o botão "Ver em 3D sem câmera") mostra a mesma cena com o marcador sobre uma mesa virtual.
- **Câmera exige HTTPS.** Em `localhost` funciona no computador; no celular, abra pela versão publicada (GitHub Pages, Netlify, Vercel).
- **Trocar o marcador:** gere um novo `.mind` com a sua imagem no compilador do MindAR (https://hiukim.github.io/mind-ar-js-doc/tools/compile) e substitua `ar/assets/marcador.mind` e `marcador.png`. Imagens com muitos detalhes e contraste rastreiam melhor.
- **Bibliotecas:** MindAR 1.2.5 em `ar/vendor/mindar/`, com um ajuste de uma linha para funcionar com o Three.js r170 (`outputEncoding` virou `outputColorSpace`).

## LIORA (`liora/`)

Página da marca LIORA, linha de geleias artesanais desenvolvida pela BRITTO* GROUP para o Chef João Batista (Manaus, AM). Publicada em `/altavista/liora/`.

- **Fonte visual:** os 7 rótulos em PDF. O logo (monograma e assinatura) foi extraído em vetor; frutas, damasco e rótulos foram exportados dos PDFs.
- **Conceito:** texto proposto (não havia guia de marca), a partir do nome (“minha luz”, de origem hebraica), dos rótulos e de informações públicas sobre o chef.
- **Interação:** pote 3D no hero (troca de sabor, arrastar, abrir a tampa), construção do monograma na rolagem, paleta com cor por sabor, sabores em rolagem horizontal, rótulo com pontos explicativos, mockups 3D baseados nos posts do @liora.artesanal (torre de sabores com frutas no ar, pilha 2×2 sobre tecido oliva e pote aberto com colher no mármore) e prateleira 3D com os 7 potes.
- **Pote 3D:** proporções do pote real das fotos (baixo e largo, rótulo em faixa no meio, tampa dourada frisada).
- Reaproveita as bibliotecas de `assets/vendor/` do site principal.

## Estrutura

```
index.html
assets/
  brand/      logo-vertical.svg, logo-horizontal.svg, symbol.svg, lettering.svg, residence.svg, p01.svg
  img/        fotos e mockups extraídos do guia (WebP)
  css/        style.css: tokens de cor e tipografia do guia
  js/
    brand-paths.js   vetores oficiais (extraídos do PDF)
    main.js          rolagem, animações e interações
    hero3d.js        símbolo 3D do hero (Three.js)
    studio3d.js      estúdio de mockups 3D (Three.js)
  vendor/     three.js r170, GSAP 3.12 + ScrollTrigger, Lenis 1.1
ar/
  index.html, app.js (câmera, interface, toques), dentes.js (dentadura, fio e sujeira)
  assets/     marcador.png, marcador.mind
  vendor/     MindAR 1.2.5
```

## Fidelidade à marca

- O símbolo, o lettering "ALTA VISTA" e o descritor "RESIDENCE" foram **extraídos como vetores do próprio PDF**. Nenhuma fonte substitui o lettering.
- Só são usadas as 7 cores da paleta (Mata, Floresta, Oliva, Sálvia, Dourado, Dourado claro, Mineral). Os degradês misturam apenas essas cores.
- Marcellus para títulos e DM Sans (400/600) para textos.
- O P01 nunca aparece sobre a assinatura.
- As imagens e os mockups fotográficos são os do guia: ilustrativos, gerados por IA, sem representar a implantação real.
