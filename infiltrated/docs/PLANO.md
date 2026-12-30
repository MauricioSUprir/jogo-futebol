# Plano técnico

## Decisões

| Tema | Escolha | Motivo |
|---|---|---|
| Regras | um módulo puro usado no servidor e no navegador | o jogo com robôs sem internet segue as mesmas regras do online |
| Tempo real | WebSocket, servidor autoritativo, 20 passos/s e 10 envios/s | funções e posições escondidas não chegam a quem não pode saber |
| Tela | Canvas 2D sem motor nem build | leve no celular, abre rápido, sem dependência no navegador |
| Banco | PostgreSQL, com arquivo como reserva | o mesmo código roda em casa e na nuvem |
| Hospedagem | um processo só (site + API + WebSocket) | cabe num plano grátis |

## Fases

1. **Partida completa (0.1.0, esta)**: salas, 2 mapas, 25 funções, 6 modos, reunião, robôs, conta e identidade visual.
2. **Social e conta**: banco permanente, amigos, grupos, convites, perfil, duas etapas, recuperação por e-mail.
3. **Mapas em lotes**: 14 mapas, cada um com sabotagem própria, tarefas (2 visuais) e mecânica própria.
4. **Modos restantes**: Double Agent, Escape e Prop Hunt.
5. **Progressão**: loja com IC, raridades, conquistas, maestria, missões, prestígio.
6. **Competitivo e replay**: divisões, temporadas, rankings, busca por habilidade, gravação de partidas.
7. **Acabamento**: eventos sazonais, moderação, tutorial, medição em aparelhos reais.

## Riscos

- **Hospedagem grátis**: dorme sem visitas e as horas do mês são divididas com os outros projetos da conta. Com público,
  será preciso um plano pago.
- **Uma instância**: a carga medida cabe com folga; crescer pede dividir salas entre processos.
- **Menores de idade**: chat livre com desconhecidos exige moderação humana antes de divulgar amplamente. Hoje há filtro,
  denúncia guardada no banco e só frases prontas para quem declara menos de 13 anos.

## Esperam decisão do dono

- Onde ficará o banco permanente das contas.
- Divisão das horas grátis do Render com o MindTrack.
- Quem lê as denúncias.
