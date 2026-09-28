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
- Versão em inglês: `en.html`. Mantenha as duas páginas atualizadas ao editar o conteúdo. O botão PT/EN funciona sem JavaScript e preserva a seção do endereço quando o JavaScript está disponível.
- Cores: variáveis no topo de `style.css` (`--accent`, `--warm`...)
- Frases do cargo no hero: array `words` em `script.js`
- Frases dinâmicas em português/inglês: `labels` e `words` em `script.js`, selecionados pelo atributo `lang` da página.
- Foto: `assets/joao-vitor.jpg` · Currículo: `assets/curriculo-joao-vitor.pdf`
- Résumé da versão em inglês: `assets/Resume_U_Joao_Vitor.pdf`

## Interações
- Plantação no hero que se abre em volta do mouse (clique para uma onda)
- Títulos letra a letra, reveals no scroll, contadores animados
- Títulos e entradas das seções se repetem ao retornar: o estado é reiniciado apenas quando o elemento sai completamente da tela, com margem para evitar oscilações na borda.
- Linha do tempo que se preenche conforme o scroll
- Cards com tilt 3D e brilho que segue o mouse; roleta do Magistrivia gira no hover
- Ponteiro nativo, botões magnéticos e marquee que acelera com o scroll
- Clique no e-mail copia para a área de transferência
- Easter egg: digite `cruzeiro` ou toque na raposinha do rodapé. Abertura animada, constelação e tema azul completo. Escape, botão de saída ou digitar novamente restaura o tema original.

## Movimento e acessibilidade

- Animações de canvas e marquee usam o tempo entre quadros, acompanhando a taxa de atualização do monitor.
- Canvas agrupa traços por profundidade e brilho; ondas simultâneas são limitadas a quatro.
- Canvas e marquee pausam fora da área visível e quando a aba fica oculta.
- Leituras de geometria do scroll precedem as escritas; eventos de mouse são agrupados por quadro.
- A preferência de movimento reduzido é lida ao carregar a página: sem loops, digitação, contadores animados ou abertura do easter egg.
- Navegação por teclado, foco visível, link para pular conteúdo e anúncios do modo Cabuloso para leitores de tela.

## Verificação local

Sem dependências de build. Verifique a sintaxe com `node --check script.js` e sirva os arquivos por HTTP.
Confira desktop e celular, a sequência `cruzeiro`, a saída com Escape e a preferência de movimento reduzido.
A fluidez em 120/144 Hz precisa ser conferida em um monitor e navegador configurados nessa frequência.
