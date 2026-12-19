# Stories de corrida

Página única (HTML + canvas, sem backend) que transforma uma atividade do Strava em figurinhas transparentes para stories do Instagram.

- Cole o texto da atividade (strava.com → Ctrl+A, Ctrl+C) ou envie o GPX exportado.
- Mais de 100 modelos: números, texto, rota e mapa, parciais, crossfit e hybrid, Murph, logo do grupo, dia da semana e mês.
- Dia da semana e Mês: a data vem do treino, ou você escolhe o dia ou o mês nos botões em cima dos modelos. O texto pode ser o nome, a forma curta ou "Sextou" e "Olá, dezembro". Também em inglês ("Friday", "Happy Friday", "Hello, December").
- Copie o PNG e cole no story, ou baixe o story pronto com a sua foto.
- Música: cole o link do YouTube Music e o app busca nome, artista e capa no YouTube (sem login). São até 5 músicas, com 9 modelos. A figurinha é só a imagem: o som continua sendo o do Instagram.

## Testes

- `node tests/parse.test.mjs`: leitor de texto (figurinha, prints, site do Strava, parciais) e contas de ritmo.
- `tests/render.html`: aberto por um servidor local, desenha todos os modelos com vários treinos e aponta erros, texto saindo da borda e valores inválidos. Com `?sheet=run` mostra as figurinhas.

## Conexão com o Strava

A função `api/strava.js` (Vercel) faz a autorização e busca os treinos. Ela precisa de duas variáveis de ambiente na Vercel:
`STRAVA_CLIENT_ID` e `STRAVA_CLIENT_SECRET` (do aplicativo criado em strava.com/settings/api, com o domínio de retorno `run-stories.vercel.app`).
Sem elas, o botão do Strava não aparece e o resto do app funciona igual. Os códigos de acesso ficam em cookies HttpOnly.

## Logos do grupo

Coloque as imagens na pasta `logos/` e rode `node tools/logos.mjs` para atualizar `logos/logos.json`.
No app, elas aparecem em Estilo → Logo do grupo. Também dá para enviar uma logo pelo celular (fica salva só naquele aparelho).
