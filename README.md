# Portfólio — João Vitor Lima

Site estático (HTML + CSS + JS puro, sem build).

## Rodar localmente
Abra `index.html` no navegador, ou:

```bash
python -m http.server 5173
# http://localhost:5173
```

## Publicar (Vercel, igual aos outros projetos)
1. Crie um repositório no GitHub com o conteúdo desta pasta (ex.: `portfolio`).
2. Em vercel.com → **Add New Project** → importe o repositório → Deploy (sem configuração).

Também funciona no GitHub Pages: nomeie o repo `Jaovitorlm.github.io`.

## Onde editar
- Textos e projetos: `index.html`
- Cores: variáveis no topo de `style.css` (`--accent`, `--warm`...)
- Frases do cargo no hero: array `words` em `script.js`
- Foto: `assets/foto.png` · Currículo: `assets/curriculo-joao-vitor.pdf`

## Interações
- Plantação no hero que se abre em volta do mouse (clique para uma onda)
- Títulos letra a letra, reveals no scroll, contadores animados
- Linha do tempo que se preenche conforme o scroll
- Cards com tilt 3D e brilho que segue o mouse; roleta do Magistrivia gira no hover
- Cursor customizado com rótulos, botões magnéticos, marquee que acelera com o scroll
- Clique no e-mail copia para a área de transferência
- Easter egg: digite `cruzeiro` 🦊
