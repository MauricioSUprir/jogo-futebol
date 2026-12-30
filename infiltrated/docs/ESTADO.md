# O que existe e o que falta — versão 0.1.0

A especificação (V1.0) continua inteira de pé. Nada foi cortado: o que não está na coluna "Pronto" está pendente.

| Item | Pedido | Pronto | Falta |
|---|---:|---:|---|
| Mapas | 16 | 2 | Hotel, Cruzeiro, Shopping, Escola, Laboratório Secreto, Antártida, Ilha Tropical, Aeroporto, Castelo, Parque, Base Submarina, Cidade Futurista, Cidade no Deserto, Mansão |
| Funções | 25 | 25 | — |
| Modos | 9 | 6 | Double Agent, Escape, Prop Hunt |
| Sabotagens | 25 | 11 | as 14 dos mapas que faltam |
| Tarefas | 60 ou mais | 32 | 28 ou mais, junto com os mapas |
| Tarefas visuais | 32 ou mais | 4 | 28, duas por mapa |
| Pessoas por sala | 20 | 20 | — |
| Cores | 30 | 30 | — |

## Pronto

- **Partida online**: PC e celular juntos; salas privadas por código, públicas com lista e busca rápida; o anfitrião escolhe
  as regras e o posto passa sozinho se ele sair; reconexão no meio da partida; proteção contra inativos; espectadores.
- **Com robôs**: até completar a sala online, ou sozinho e sem internet, escolhendo a função. Os robôs fazem tarefas,
  sabotam, eliminam, conversam por frases e votam. Partidas com robôs não dão XP.
- **Controles**: clicar ou tocar para andar, com desvio de obstáculos. Sem joystick e sem botões de movimento.
- **Mapas**: Condomínio e Estação Espacial, com câmeras, sinais vitais, painel de ocupação, passagens, minimapa,
  dia e noite (Condomínio), esteiras rolantes e gravidade variável (Estação).
- **Regras**: 42 ajustes, probabilidade, quantidade, recarga, duração e usos por função, e código para compartilhar regras.
- **Reunião**: discussão, votação, votos anônimos ou editáveis, maioria simples ou absoluta, segundo turno, defesa, marcação
  privada de suspeitos e caderno.
- **Copiador** com as 12 regras da especificação.
- **Chat** livre com filtro e chat rápido nos três idiomas; silenciar e denunciar.
- **Conta**: e-mail e senha, código de recuperação, visitante, exclusão, nível 1 a 100, estatísticas, histórico e IC.
- **Acessibilidade**: modo daltônico, textos em 4 tamanhos, menos movimento, menos flashes, minijogos simplificados.
- **Três idiomas**, música e sons próprios (gerados no navegador), instalação como aplicativo.

## Falta

- **Mapas**: clima, eventos aleatórios e surpresas.
- **Partida**: distribuição manual de funções, votação de mapa, intensidade de eventos, liga e desliga por sabotagem.
- **Social**: amigos, grupos, convites pelo jogo, jogadores recentes, bloqueio pela conta.
- **Conta**: entrar com Google e Apple, duas etapas, recuperação por e-mail, perfil público com controle de privacidade.
- **Progressão**: prestígio, maestria das funções, 100 conquistas, missões, tela de estatísticas por mapa e modo (os dados já
  são guardados).
- **Competitivo**: divisões, temporadas, rankings e busca por habilidade.
- **Loja**: raridades, coleções, lista de desejos. Hoje todos os itens são livres e os IC só acumulam.
- **Personalização**: companheiros, emotes, danças, animações, placas, banners, títulos e dez combinações salvas.
- **Outros**: replay, eventos sazonais, painel de moderação, envio de feedback e de erros, tutorial guiado.

No menu, Competitivo, Loja e Amigos aparecem marcados com "Em breve" e não fingem funcionar.

## Limitações conhecidas

- **iPhone e iPad**: o Safari não deixa o site travar a tela na horizontal. Com o aparelho em pé o jogo se desenha girado,
  sem tela de aviso; o teclado do sistema, porém, abre na posição do aparelho.
- **Reinício do servidor** encerra as partidas em andamento.
- **Sem `DATABASE_URL`** as contas ficam num arquivo. No Render grátis esse arquivo é apagado a cada reinício; a tela de
  criar conta avisa.
- **Quem foi eliminado ou assiste** vê o mapa todo e pode contar a alguém por fora do jogo.
- **60 quadros por segundo** não foram medidos em celulares de verdade, só no Chromium desta máquina.
