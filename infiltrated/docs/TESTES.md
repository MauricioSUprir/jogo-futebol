# Relatório de testes — 0.1.0, 30/12/2026

Rodados numa máquina Linux de 4 núcleos, com Node 22 e o Chromium do Playwright.

| Teste | O que confere | Resultado |
|---|---|---|
| `unidade` | caminhos e paredes dos 2 mapas, configuração, funções, filtro, traduções completas | 8 de 8 |
| `partida` | partidas inteiras simuladas: funções, Copiador, votação, sabotagens, modos, robôs | 12 de 12 |
| `servidor` | contas, salas, reconexão, segredo das funções, limites e pedidos malformados | 7 de 7 com arquivo; 7 de 7 com PostgreSQL 16 |
| `navegador` | uma pessoa no PC e outra no celular: menu, sala, tarefa, mapa, reunião, voto e fim; nada cortado nem sobreposto | 45 de 45 |
| `robos` | partida com 9 robôs e o servidor **desligado**: eliminar, sabotar, passagens, câmeras, outros modos | 12 de 12 |
| `minijogos` | cada minijogo resolvido com mouse e toque, 3 dificuldades, PC e celular em pé | todos |
| `carga` | 10 salas com 12 conexões cada (120) | 4,6% de um núcleo, 90 MB, 1,6 KB/s por pessoa, envio p99 105 ms |

O resultado com PostgreSQL é de antes da nova identidade visual, que não mexeu no banco; o CI repete em todo PR.

## Não testado

- iPhone, iPad e Android de verdade; Safari e Firefox.
- Pessoas reais em redes ruins; mais de 120 conexões.
- O servidor hospedado: a publicação ainda não foi feita.
