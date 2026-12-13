# Stories de corrida

Página única (HTML + canvas, sem backend) que transforma uma atividade do Strava em figurinhas transparentes para stories do Instagram.

- Cole o texto da atividade (strava.com → Ctrl+A, Ctrl+C) ou envie o GPX exportado.
- 15 modelos: Grandão, Linha fina, Coluna, Cronômetro, Rota, Parciais, Recibo, Altimetria, Selo, Revista, Ingresso e outros.
- Copie o PNG e cole no story, ou baixe o story pronto com a sua foto.

## Testes

- `node tests/parse.test.mjs`: leitor de texto (figurinha, prints, site do Strava, parciais) e contas de ritmo.
- `tests/render.html`: aberto por um servidor local, desenha todos os modelos com vários treinos e aponta erros, texto saindo da borda e valores inválidos. Com `?sheet=run` mostra as figurinhas.
