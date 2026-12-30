// Tradução centralizada: uma linha por chave, "chave|português|inglês|espanhol". {x} = argumento.
const T = `
jogar|Jogar|Play|Jugar
competitivo|Competitivo|Ranked|Competitivo
personalizacao|Personalização|Customize|Personalización
carreira|Carreira|Career|Trayectoria
config|Configurações|Settings|Ajustes
novidades|Novidades|What's new|Novedades
conta|Conta|Account|Cuenta
voltar|Voltar|Back|Volver
fechar|Fechar|Close|Cerrar
ok|OK|OK|OK
cancelar|Cancelar|Cancel|Cancelar
confirmar|Confirmar|Confirm|Confirmar
sair|Sair|Leave|Salir
lema|Ninguém é quem parece.|No one is who they seem.|Nadie es quien parece.
criarSala|Criar sala|Create room|Crear sala
d_criarSala|Você é o anfitrião e escolhe as regras|You host and choose the rules|Eres el anfitrión y eliges las reglas
encontrar|Partida pública|Public match|Partida pública
d_encontrar|Entre numa sala aberta|Join an open room|Entra en una sala abierta
porCodigo|Entrar por código|Join by code|Entrar con código
d_porCodigo|Use o código de 6 letras do convite|Use the 6-letter invite code|Usa el código de 6 letras
suaFuncao|Sua função é:|Your role is:|Tu rol es:
quemInf|Quem é o infiltrado?|Who is the infiltrator?|¿Quién es el infiltrado?
lemaL|Dedução social multiplayer|Social deduction multiplayer|Deducción social multijugador
competitivoM|Competitivo|Ranked|Competitivo
lojaM|Loja|Shop|Tienda
amigosM|Amigos|Friends|Amigos
breve|Em breve|Soon|Pronto
treino|Jogar com robôs|Play with bots|Jugar con bots
d_treino|Partida completa, até sem internet|Full match, even offline|Partida completa, incluso sin conexión
reconectar|Reconectar|Reconnect|Reconectar
codigo|Código|Code|Código
entrar|Entrar|Join|Entrar
logar|Entrar na conta|Log in|Iniciar sesión
rapida|Jogar agora|Play now|Jugar ahora
semSalas|Nenhuma sala aberta agora. Use “Jogar agora” para abrir uma, ou crie a sua.|No open rooms right now. Use “Play now” to open one, or create your own.|No hay salas abiertas ahora. Usa “Jugar ahora” para abrir una o crea la tuya.
atualizar|Atualizar|Refresh|Actualizar
qualquer|Qualquer|Any|Cualquiera
quemE|Como quer ser chamado?|What should we call you?|¿Cómo quieres que te llamemos?
apelido|Apelido|Nickname|Apodo
avisoApelido|Não use seu nome completo.|Don't use your full name.|No uses tu nombre completo.
faixa|Sua idade|Your age|Tu edad
faixa_menor|Menos de 13|Under 13|Menos de 13
faixa_13|13 a 17|13 to 17|13 a 17
faixa_18|18 ou mais|18 or older|18 o más
avisoFaixa|Menores de 13 anos usam só o chat rápido.|Players under 13 use quick chat only.|Los menores de 13 años usan solo el chat rápido.
continuar|Continuar|Continue|Continuar
email|E-mail|Email|Correo
senha|Senha|Password|Contraseña
novaSenha|Nova senha|New password|Nueva contraseña
contaTemp|Atenção: por enquanto este servidor apaga as contas quando reinicia.|Heads up: for now this server deletes accounts when it restarts.|Atención: por ahora este servidor borra las cuentas cuando se reinicia.
soRobos|O jogo online ainda não abriu. Por enquanto, jogue com robôs.|Online play is not open yet. For now, play with bots.|El juego en línea aún no está abierto. Por ahora, juega con robots.
visitanteN|Visitante|Guest|Invitado
criarConta|Criar conta|Create account|Crear cuenta
jaTenho|Já tenho conta|I have an account|Ya tengo cuenta
esqueci|Esqueci a senha|Forgot password|Olvidé la contraseña
codRec|Código de recuperação|Recovery code|Código de recuperación
guardeCod|Guarde este código. Ele é a única forma de recuperar a conta se você esquecer a senha.|Save this code. It is the only way to recover the account if you forget the password.|Guarda este código. Es la única forma de recuperar la cuenta si olvidas la contraseña.
guardei|Já guardei|I saved it|Ya lo guardé
sairConta|Sair da conta|Sign out|Cerrar sesión
apagarConta|Excluir conta|Delete account|Eliminar cuenta
apagarAviso|Apaga para sempre a conta, as estatísticas e o histórico. Digite a senha para confirmar.|Permanently deletes your account, stats and history. Type your password to confirm.|Elimina para siempre la cuenta, las estadísticas y el historial. Escribe la contraseña para confirmar.
visitante|Você está como visitante. Com uma conta, o progresso fica salvo e segue para outros aparelhos.|You are a guest. With an account your progress is saved and follows you to other devices.|Eres invitado. Con una cuenta tu progreso se guarda y te sigue a otros dispositivos.
nivel|Nível {n}|Level {n}|Nivel {n}
prontoB|Estou pronto|I'm ready|Estoy listo
prontoN|Cancelar pronto|Not ready|No estoy listo
comecar|Começar|Start|Empezar
esperando|Esperando o anfitrião começar|Waiting for the host to start|Esperando a que el anfitrión empiece
comecaEm|Começa em {n}|Starting in {n}|Empieza en {n}
jogadores|Jogadores|Players|Jugadores
anfitriao|Anfitrião|Host|Anfitrión
pronto|Pronto|Ready|Listo
naoPronto|Não pronto|Not ready|No listo
desconectado|Desconectado|Disconnected|Desconectado
robo|BOT|BOT|BOT
addBot|Adicionar robô|Add bot|Añadir bot
encherBots|Completar com robôs|Fill with bots|Completar con bots
avisoBots|Partidas com robôs não dão XP.|Matches with bots give no XP.|Las partidas con bots no dan XP.
publicaS|Sala pública|Public room|Sala pública
privadaS|Sala privada|Private room|Sala privada
copiar|Copiar convite|Copy invite|Copiar invitación
copiado|Convite copiado|Invite copied|Invitación copiada
expulsar|Remover da sala|Remove from room|Quitar de la sala
assistir|Assistir|Spectate|Ver partida
jogarT|Voltar a jogar|Play again|Volver a jugar
plateia|Espectador|Spectator|Espectador
regras|Regras da partida|Match rules|Reglas de la partida
verRegras|Ver regras|See rules|Ver reglas
colarCod|Colar código de regras|Paste rules code|Pegar código de reglas
copiarCod|Copiar código de regras|Copy rules code|Copiar código de reglas
codCopiado|Código copiado|Code copied|Código copiado
codRuim|Código de regras inválido|Invalid rules code|Código de reglas no válido
restaurar|Restaurar padrão|Reset to default|Restaurar valores
chat|Chat|Chat|Chat
escreva|Escreva uma mensagem|Write a message|Escribe un mensaje
enviar|Enviar|Send|Enviar
rapidoT|Chat rápido|Quick chat|Chat rápido
silenciar|Silenciar|Mute|Silenciar
reativar|Ouvir de novo|Unmute|Volver a oír
denunciar|Denunciar|Report|Denunciar
m_ofensa|Ofensa ou assédio|Abuse or harassment|Ofensa o acoso
m_trapaca|Trapaça|Cheating|Trampas
m_nome|Nome impróprio|Inappropriate name|Nombre inapropiado
m_spam|Spam|Spam|Spam
m_outro|Outro motivo|Other|Otro motivo
gr_geral|Geral|General|General
gr_jogador|Jogadores|Players|Jugadores
gr_reuniao|Reuniões e votação|Meetings and voting|Reuniones y votación
gr_tarefa|Tarefas|Tasks|Tareas
gr_sabotagem|Sabotagens|Sabotages|Sabotajes
gr_funcoes|Funções|Roles|Roles
c_modo|Modo|Mode|Modo
c_mapa|Mapa|Map|Mapa
c_jogadores|Máximo de jogadores|Max players|Máximo de jugadores
c_infiltrados|Infiltrados|Infiltrators|Infiltrados
c_duracaoMax|Duração máxima (min)|Time limit (min)|Duración máxima (min)
c_rotacao|Trocar de mapa a cada partida|Rotate map every match|Cambiar de mapa en cada partida
c_espectadores|Permitir espectadores|Allow spectators|Permitir espectadores
c_inicioAuto|Começar sozinho com a sala cheia|Auto-start when full|Empezar solo con la sala llena
c_inatividade|Remover inativos|Remove idle players|Quitar inactivos
c_velocidade|Velocidade|Speed|Velocidad
c_visaoIno|Visão dos inocentes|Innocent vision|Visión de inocentes
c_visaoInf|Visão dos infiltrados|Infiltrator vision|Visión de infiltrados
c_recargaMatar|Recarga de eliminação (s)|Elimination cooldown (s)|Recarga de eliminación (s)
c_distanciaMatar|Alcance de eliminação|Elimination range|Alcance de eliminación
c_noturno|Modo noturno|Night mode|Modo nocturno
c_reunioes|Reuniões por jogador|Meetings per player|Reuniones por jugador
c_esperaReuniao|Espera do botão (s)|Button cooldown (s)|Espera del botón (s)
c_discussao|Discussão (s)|Discussion (s)|Discusión (s)
c_votacao|Votação (s)|Voting (s)|Votación (s)
c_confirmaExpulsao|Mostrar quem foi expulso|Show who was ejected|Mostrar quién fue expulsado
c_confirmaEquipe|Revelar a equipe|Reveal team|Revelar el equipo
c_confirmaFuncao|Revelar a função|Reveal role|Revelar el rol
c_votosAnonimos|Votos anônimos|Anonymous votes|Votos anónimos
c_votosEditaveis|Pode trocar o voto|Votes can be changed|Se puede cambiar el voto
c_podePular|Pode pular|Skipping allowed|Se puede saltar
c_segundoTurno|Segundo turno no empate|Runoff on ties|Segunda vuelta en empate
c_maioria|Maioria|Majority|Mayoría
c_defesa|Defesa do mais votado|Defense for top voted|Defensa del más votado
c_tempoDefesa|Tempo de defesa (s)|Defense time (s)|Tiempo de defensa (s)
c_tarefas|Tarefas por jogador|Tasks per player|Tareas por jugador
c_dificuldade|Dificuldade das tarefas|Task difficulty|Dificultad de las tareas
c_tarefasVisuais|Animação pública das tarefas visuais|Public animation of visual tasks|Animación pública de tareas visuales
c_barra|Barra de progresso|Progress bar|Barra de progreso
c_tarefasMortos|Eliminados fazem tarefas|Eliminated players do tasks|Los eliminados hacen tareas
c_chatMortos|Chat dos eliminados|Eliminated chat|Chat de eliminados
c_sabRecarga|Recarga das sabotagens (s)|Sabotage cooldown (s)|Recarga de sabotajes (s)
c_sabDificuldade|Dificuldade do conserto|Repair difficulty|Dificultad de reparación
c_sabParticipantes|Pessoas por painel|People per panel|Personas por panel
c_sabSimultaneas|Sabotagens ao mesmo tempo|Simultaneous sabotages|Sabotajes simultáneos
c_sabMortos|Infiltrado eliminado sabota|Eliminated infiltrators sabotage|Infiltrado eliminado sabotea
c_repetirFuncoes|Repetir funções|Repeat roles|Repetir roles
c_balancear|Balanceamento automático|Automatic balancing|Balanceo automático
op_simples|Simples|Simple|Simple
op_absoluta|Absoluta|Absolute|Absoluta
op_instante|Na hora|Instant|Al instante
op_reunioes|Nas reuniões|At meetings|En reuniones
op_oculta|Oculta|Hidden|Oculta
op_d1|Fácil|Easy|Fácil
op_d2|Normal|Normal|Normal
op_d3|Difícil|Hard|Difícil
op_a0|Curto|Short|Corto
op_a1|Médio|Medium|Medio
op_a2|Longo|Long|Largo
ilimitada|Sem limite|No limit|Sin límite
sim|Sim|Yes|Sí
nao|Não|No|No
chance|Chance (%)|Chance (%)|Probabilidad (%)
maximo|Máximo|Maximum|Máximo
duracao|Duração (s)|Duration (s)|Duración (s)
recarga|Recarga (s)|Cooldown (s)|Recarga (s)
usos|Usos|Uses|Usos
tarefasNec|Tarefas necessárias|Tasks needed|Tareas necesarias
av_infiltrados|Infiltrados demais para esta quantidade de jogadores.|Too many infiltrators for this many players.|Demasiados infiltrados para esta cantidad de jugadores.
av_tarefas|Este mapa tem 16 tarefas: cada jogador recebe no máximo 16.|This map has 16 tasks: each player gets at most 16.|Este mapa tiene 16 tareas: cada jugador recibe como máximo 16.
av_funcoesInf|Há mais funções de infiltrado com 100% do que infiltrados: algumas ficam de fora.|More infiltrator roles at 100% than infiltrators: some won't appear.|Hay más roles de infiltrado al 100% que infiltrados: algunos quedan fuera.
av_votacao|Votação curta sem troca de voto: atenção ao tempo.|Short voting without vote changes: mind the time.|Votación corta sin cambio de voto: cuidado con el tiempo.
modo_classico|Classic|Classic|Classic
modo_esconde|Hide & Seek|Hide & Seek|Hide & Seek
modo_infeccao|Infection|Infection|Infection
modo_blackout|Blackout|Blackout|Blackout
modo_misterio|Mystery|Mystery|Mystery
modo_aleatorio|Random|Random|Random
md_classico|Complete tarefas, reúna o grupo e descubra os infiltrados.|Complete tasks, call meetings and find the infiltrators.|Completa tareas, convoca reuniones y descubre a los infiltrados.
md_esconde|Todos sabem quem é o infiltrado. Fuja até o tempo acabar.|Everyone knows the infiltrator. Survive until time runs out.|Todos saben quién es el infiltrado. Sobrevive hasta que acabe el tiempo.
md_infeccao|Quem é capturado passa para o outro lado.|Whoever is caught switches sides.|Quien es capturado cambia de bando.
md_blackout|O mapa está às escuras. Cada tarefa acende o setor dela.|The map is dark. Each task lights up its area.|El mapa está a oscuras. Cada tarea enciende su sector.
md_misterio|Ninguém sabe quantos infiltrados há nem quais funções existem.|No one knows how many infiltrators or which roles exist.|Nadie sabe cuántos infiltrados hay ni qué roles existen.
md_aleatorio|O jogo sorteia um dos modos.|The game picks one of the modes.|El juego sortea uno de los modos.
mapa_condominio|Condomínio|Condominium|Condominio
mapa_estacao|Estação Espacial|Space Station|Estación Espacial
s_casaA|Casa 1|House 1|Casa 1
s_casaB|Casa 2|House 2|Casa 2
s_academia|Academia|Gym|Gimnasio
s_salao|Salão de festas|Party hall|Salón de fiestas
s_adm|Administração|Office|Administración
s_portaria|Portaria|Gatehouse|Portería
s_piscina|Piscina|Pool|Piscina
s_quadra|Quadra|Court|Cancha
s_estac|Estacionamento|Parking lot|Estacionamiento
s_jardim|Jardim|Garden|Jardín
s_lab|Laboratório|Laboratory|Laboratorio
s_enfermaria|Enfermaria|Medbay|Enfermería
s_observatorio|Observatório|Observatory|Observatorio
s_nucleo|Núcleo|Core|Núcleo
s_comando|Centro de comando|Command center|Centro de mando
s_engenharia|Engenharia|Engineering|Ingeniería
s_comunicacoes|Comunicações|Communications|Comunicaciones
s_dormitorios|Dormitórios|Quarters|Dormitorios
s_saguao|Saguão|Lobby|Vestíbulo
fora|Área externa|Outdoors|Exterior
corredor|Corredor|Corridor|Pasillo
eq_ino|Inocentes|Innocents|Inocentes
eq_inf|Infiltrados|Infiltrators|Infiltrados
um_ino|Inocente|Innocent|Inocente
um_inf|Infiltrado|Infiltrator|Infiltrado
obj_ino|Complete as tarefas e descubra os infiltrados.|Complete the tasks and find the infiltrators.|Completa las tareas y descubre a los infiltrados.
obj_inf|Elimine sem ser visto, sabote e engane a votação.|Eliminate unseen, sabotage and mislead the vote.|Elimina sin ser visto, sabotea y engaña en la votación.
objetivo|Objetivo|Objective|Objetivo
habilidade|Habilidade|Ability|Habilidad
seusParceiros|Com você: {n}|With you: {n}|Contigo: {n}
haInf|{n} infiltrado(s) entre nós|{n} infiltrator(s) among us|{n} infiltrado(s) entre nosotros
haInfX|Não se sabe quantos infiltrados há|No one knows how many infiltrators|No se sabe cuántos infiltrados hay
f_tripulante|Tripulante|Crewmate|Tripulante
f_cientista|Cientista|Scientist|Científico
f_engenheiro|Engenheiro|Engineer|Ingeniero
f_anjo|Anjo da Guarda|Guardian Angel|Ángel de la Guarda
f_rastreador|Rastreador|Tracker|Rastreador
f_barulhento|Barulhento|Noisemaker|Ruidoso
f_detetive|Detetive|Detective|Detective
f_influenciador|Influenciador|Influencer|Influenciador
f_juiz|Juiz|Judge|Juez
f_medico|Médico|Medic|Médico
f_seguranca|Segurança|Security|Seguridad
f_prefeito|Prefeito|Mayor|Alcalde
f_revelador|Revelador|Revealer|Revelador
f_analista|Analista|Analyst|Analista
f_impostor|Impostor|Impostor|Impostor
f_metamorfo|Metamorfo|Shapeshifter|Metamorfo
f_fantasma|Fantasma|Phantom|Fantasma
f_vibora|Víbora|Viper|Víbora
f_ilusionista|Ilusionista|Illusionist|Ilusionista
f_hacker|Hacker|Hacker|Hacker
f_teletransportador|Teletransportador|Teleporter|Teletransportador
f_camuflador|Camuflador|Camouflager|Camuflador
f_cronomante|Cronomante|Chronomancer|Cronomante
f_distorcedor|Distorcedor|Distorter|Distorsionador
f_copiador|Copiador|Copier|Copiador
fd_tripulante|Sem habilidade especial: sua força é observar e completar tarefas.|No special ability: your strength is watching and finishing tasks.|Sin habilidad especial: tu fuerza es observar y completar tareas.
fd_cientista|Consulta os sinais vitais de qualquer lugar.|Checks vital signs from anywhere.|Consulta los signos vitales desde cualquier lugar.
fd_engenheiro|Usa as passagens de ventilação por tempo limitado.|Uses the vents for a limited time.|Usa los conductos de ventilación por tiempo limitado.
fd_anjo|Depois de eliminado, protege um jogador vivo por alguns segundos.|After being eliminated, shields a living player for a few seconds.|Tras ser eliminado, protege a un jugador vivo unos segundos.
fd_rastreador|Acompanha no mapa a posição de um jogador.|Tracks a player's position on the map.|Sigue en el mapa la posición de un jugador.
fd_barulhento|Ao ser eliminado, dispara um alerta com o local.|When eliminated, triggers an alert showing the place.|Al ser eliminado, lanza una alerta con el lugar.
fd_detetive|Examina uma eliminação: há quanto tempo foi, para onde o culpado saiu e quantos estavam perto.|Examines an elimination: how long ago, which way the culprit left and how many were near.|Examina una eliminación: hace cuánto fue, hacia dónde salió el culpable y cuántos estaban cerca.
fd_influenciador|Depois de eliminado, envia até três símbolos como pista a um jogador vivo.|After being eliminated, sends up to three symbols as clues to a living player.|Tras ser eliminado, envía hasta tres símbolos como pista a un jugador vivo.
fd_juiz|Depois de cumprir tarefas, julga alguém na votação uma vez. Se errar, quem sai é você.|After doing tasks, judges someone during voting once. If wrong, you are ejected.|Tras cumplir tareas, juzga a alguien en la votación una vez. Si falla, sales tú.
fd_medico|Dá um escudo temporário a um jogador próximo.|Gives a temporary shield to a nearby player.|Da un escudo temporal a un jugador cercano.
fd_seguranca|Abre as câmeras de qualquer lugar.|Opens the cameras from anywhere.|Abre las cámaras desde cualquier lugar.
fd_prefeito|Uma vez por partida, seu voto vale dois.|Once per match, your vote counts twice.|Una vez por partida, tu voto vale doble.
fd_revelador|Uma vez por partida, descobre a equipe de um jogador próximo.|Once per match, learns a nearby player's team.|Una vez por partida, descubre el equipo de un jugador cercano.
fd_analista|Descobre quantos infiltrados continuam ativos.|Learns how many infiltrators are still active.|Descubre cuántos infiltrados siguen activos.
fd_impostor|Elimina, sabota e usa as passagens.|Eliminates, sabotages and uses vents.|Elimina, sabotea y usa los conductos.
fd_metamorfo|Assume a aparência de outro jogador.|Takes another player's appearance.|Adopta la apariencia de otro jugador.
fd_fantasma|Fica invisível por alguns segundos.|Becomes invisible for a few seconds.|Se vuelve invisible unos segundos.
fd_vibora|O marcador das suas eliminações se desfaz aos poucos.|The marker of your eliminations slowly dissolves.|El marcador de tus eliminaciones se deshace poco a poco.
fd_ilusionista|Cria uma cópia sua que sai andando.|Creates a copy of you that walks away.|Crea una copia tuya que sale caminando.
fd_hacker|Bloqueia as habilidades de um jogador.|Blocks a player's abilities.|Bloquea las habilidades de un jugador.
fd_teletransportador|Viaja entre os pontos de teleporte do mapa.|Travels between the map's teleport pads.|Viaja entre los puntos de teletransporte del mapa.
fd_camuflador|Deixa todos idênticos por alguns segundos.|Makes everyone look identical for a few seconds.|Deja a todos idénticos unos segundos.
fd_cronomante|Volta para onde estava há cinco segundos.|Returns to where you were five seconds ago.|Vuelve a donde estaba hace cinco segundos.
fd_distorcedor|Causa interferência na tela de quem está perto.|Causes interference on nearby players' screens.|Causa interferencias en la pantalla de quienes están cerca.
fd_copiador|Escolhe uma função existente na partida e usa a habilidade dela uma vez.|Chooses a role present in the match and uses its ability once.|Elige un rol presente en la partida y usa su habilidad una vez.
usarHab|Usar|Use|Usar
prontaHab|Pronta|Ready|Lista
bloqueada|Bloqueada {n}s|Blocked {n}s|Bloqueada {n}s
soMorto|Só depois de eliminado|Only after elimination|Solo tras ser eliminado
soReuniao|Durante a votação|During voting|Durante la votación
passivaT|Automática|Automatic|Automática
semUsos|Já usada|Already used|Ya usada
copiarF|Copiar uma função|Copy a role|Copiar un rol
copiarA|Escolha única na partida. A habilidade poderá ser usada uma vez e você continua na sua equipe.|One choice per match. The ability can be used once and you stay on your team.|Una sola elección por partida. La habilidad se usa una vez y sigues en tu equipo.
copiou|Copiada: {f}|Copied: {f}|Copiado: {f}
escolhaJog|Escolha um jogador|Choose a player|Elige un jugador
escolhaSimb|Escolha um símbolo|Choose a symbol|Elige un símbolo
escolhaPonto|Escolha o destino|Choose a destination|Elige el destino
eliminar|Eliminar|Eliminate|Eliminar
reportar|Reportar|Report|Reportar
examinar|Examinar|Examine|Examinar
reuniaoB|Convocar reunião|Call meeting|Convocar reunión
usarT|Usar|Use|Usar
consertar|Consertar|Repair|Reparar
passagem|Passagem|Vent|Conducto
sairPass|Sair da passagem|Leave vent|Salir del conducto
sabotar|Sabotar|Sabotage|Sabotear
verMapa|Mapa|Map|Mapa
cameras|Câmeras|Cameras|Cámaras
vitais|Sinais vitais|Vital signs|Signos vitales
ocupacao|Ocupação|Occupancy|Ocupación
proteger|Proteger|Shield|Proteger
revelar|Revelar|Reveal|Revelar
bloquear|Bloquear|Block|Bloquear
rastrear|Rastrear|Track|Rastrear
imitar|Imitar|Mimic|Imitar
teleportar|Teleportar|Teleport|Teletransportar
vivo|Ativo|Active|Activo
morto|Eliminado|Eliminated|Eliminado
saiuP|Saiu|Left|Salió
sb_luz|Apagão|Lights out|Apagón
sb_com|Comunicações|Communications|Comunicaciones
sb_portas|Portas|Doors|Puertas
sb_monitor|Monitoramento|Monitoring|Monitoreo
sb_critica|Emergência crítica|Critical emergency|Emergencia crítica
sb_mapa|Mapa|Map|Mapa
sb_sobrecarga|Sobrecarga|Overload|Sobrecarga
sb_alarme|Alarme falso|False alarm|Falsa alarma
sb_interferencia|Interferência|Interference|Interferencia
sb_energia|Falha geral de energia|Total power failure|Fallo general de energía
sb_oxigenio|Alerta de oxigênio|Oxygen alert|Alerta de oxígeno
sa_luz|Luzes apagadas. Conserte o quadro.|Lights are out. Fix the panel.|Luces apagadas. Repara el panel.
sa_com|Comunicações fora do ar. Lista de tarefas indisponível.|Communications down. Task list unavailable.|Comunicaciones caídas. Lista de tareas no disponible.
sa_portas|Portas trancadas: {s}|Doors locked: {s}|Puertas cerradas: {s}
sa_monitor|Câmeras e sinais vitais desligados.|Cameras and vitals are off.|Cámaras y signos vitales apagados.
sa_critica|Emergência crítica! Conserte os 2 painéis.|Critical emergency! Repair both panels.|¡Emergencia crítica! Repara los 2 paneles.
sa_mapa|Mapa fora do ar.|Map offline.|Mapa fuera de servicio.
sa_sobrecarga|Sobrecarga: tarefas paradas.|Overload: tasks halted.|Sobrecarga: tareas detenidas.
sa_alarme|Emergência crítica! Conserte os 2 painéis.|Critical emergency! Repair both panels.|¡Emergencia crítica! Repara los 2 paneles.
sa_interferencia|Interferência: sem indicadores de localização.|Interference: no location indicators.|Interferencia: sin indicadores de ubicación.
sa_energia|Sem energia no condomínio! Religue os 2 painéis.|Power is out! Restart both panels.|¡Sin energía! Reactiva los 2 paneles.
sa_oxigenio|Oxigênio acabando! Conserte os 2 painéis.|Oxygen running out! Repair both panels.|¡Se acaba el oxígeno! Repara los 2 paneles.
escolhaSala|Toque na sala que quer trancar|Tap the room to lock|Toca la sala que quieres cerrar
esperaSab|Sabotagem em {n}s|Sabotage in {n}s|Sabotaje en {n}s
tarefasT|Tarefas|Tasks|Tareas
falsas|Tarefas falsas (só disfarce)|Fake tasks (cover only)|Tareas falsas (solo disfraz)
semCom|Lista indisponível|List unavailable|Lista no disponible
t_c_fios|Consertar a fiação|Fix the wiring|Reparar el cableado
t_c_encomendas|Organizar encomendas|Sort packages|Organizar paquetes
t_c_piscina|Limpar a piscina|Clean the pool|Limpiar la piscina
t_c_plantas|Regar as plantas|Water the plants|Regar las plantas
t_c_materiais|Guardar o material da quadra|Store the court gear|Guardar el material
t_c_reciclar|Separar o lixo reciclável|Sort the recycling|Separar el reciclaje
t_c_esteira|Calibrar a esteira|Calibrate the treadmill|Calibrar la cinta
t_c_senha|Memorizar a senha do portão|Memorize the gate code|Memorizar la clave del portón
t_c_cartao|Passar o cartão de acesso|Swipe the access card|Pasar la tarjeta de acceso
t_c_cameras|Transferir as gravações|Transfer the recordings|Transferir las grabaciones
t_c_luzes|Ajustar as luzes da festa|Set the party lights|Ajustar las luces de la fiesta
t_c_retrato|Montar o retrato|Piece together the picture|Armar el retrato
t_c_detetive|Achar as diferenças na sala|Spot the differences|Encontrar las diferencias
t_c_vaga|Alinhar o carro na vaga|Align the parked car|Alinear el coche
t_c_som|Testar o som do palco|Test the stage sound|Probar el sonido
t_c_mesa|Carregar a mesa (melhor em dupla)|Carry the table (best in pairs)|Cargar la mesa (mejor en pareja)
t_e_fios|Consertar os cabos|Fix the cables|Reparar los cables
t_e_amostras|Classificar amostras|Sort samples|Clasificar muestras
t_e_antena|Calibrar a antena|Calibrate the antenna|Calibrar la antena
t_e_scan|Fazer o escaneamento|Take the body scan|Hacer el escaneo
t_e_telescopio|Focar o telescópio|Focus the telescope|Enfocar el telescopio
t_e_dados|Transferir os dados|Transfer the data|Transferir los datos
t_e_senha|Memorizar o código da comporta|Memorize the airlock code|Memorizar el código de la compuerta
t_e_cartao|Registrar o crachá|Register the badge|Registrar la credencial
t_e_filtro|Limpar o filtro de ar|Clean the air filter|Limpiar el filtro de aire
t_e_reator|Repetir a sequência do reator|Repeat the reactor sequence|Repetir la secuencia del reactor
t_e_estrelas|Comparar mapas estelares|Compare star charts|Comparar mapas estelares
t_e_circuitos|Ligar os circuitos|Light up the circuits|Encender los circuitos
t_e_rota|Montar o mapa da rota|Assemble the route map|Armar el mapa de la ruta
t_e_combustivel|Abastecer os tanques|Fill the tanks|Llenar los tanques
t_e_beliche|Arrumar os armários|Tidy the lockers|Ordenar los armarios
t_e_painel|Abrir o painel solar (melhor em dupla)|Deploy the solar panel (best in pairs)|Abrir el panel solar (mejor en pareja)
mg_fios|Ligue cada fio ao símbolo igual|Connect each wire to the matching symbol|Conecta cada cable con el símbolo igual
mg_separar|Arraste cada item para a caixa do mesmo símbolo|Drag each item to the matching box|Arrastra cada objeto a la caja del mismo símbolo
mg_limpar|Arraste para limpar tudo|Drag to clean everything|Arrastra para limpiar todo
mg_encher|Segure para encher e solte na faixa|Hold to fill and release in the band|Mantén para llenar y suelta en la franja
mg_ponteiro|Toque quando o ponteiro estiver na faixa|Tap when the needle is in the band|Toca cuando la aguja esté en la franja
mg_senha|Memorize e digite a senha|Memorize and type the code|Memoriza y escribe la clave
mg_cartao|Arraste o cartão até o fim, sem correr|Swipe the card all the way, not too fast|Desliza la tarjeta hasta el final, sin correr
mg_transferir|Toque para iniciar a transferência|Tap to start the transfer|Toca para iniciar la transferencia
mg_logica|Acenda todas: cada uma troca as vizinhas|Light them all: each one flips its neighbors|Enciende todas: cada una cambia las vecinas
mg_quebra|Toque em duas peças para trocá-las|Tap two pieces to swap them|Toca dos piezas para intercambiarlas
mg_diferencas|Ache as {n} diferenças no quadro da direita|Find the {n} differences on the right|Encuentra las {n} diferencias a la derecha
mg_alinhar|Arraste até alinhar com a marca|Drag until it lines up with the mark|Arrastra hasta alinear con la marca
mg_sequencia|Repita a sequência|Repeat the sequence|Repite la secuencia
mg_escanear|Fique parado até o fim|Stand still until it ends|Quédate quieto hasta el final
mg_coop|Segure junto com outro jogador (sozinho demora mais)|Hold together with another player (slower alone)|Sostén junto a otro jugador (solo tarda más)
mg_luz|Ligue todas as chaves|Turn on every switch|Enciende todos los interruptores
mg_com|Arraste até o sinal ficar limpo|Drag until the signal is clean|Arrastra hasta que la señal quede limpia
mg_critica|Digite o código do painel|Type the panel code|Escribe el código del panel
mg_tema|Digite o código do painel|Type the panel code|Escribe el código del panel
mg_simples|Segure para concluir|Hold to complete|Mantén para completar
mg_feito|Concluída!|Done!|¡Completada!
iniciarT|Iniciar|Start|Iniciar
pessoas|Pessoas: {n}|People: {n}|Personas: {n}
reuniaoT|Reunião|Meeting|Reunión
convocou|{n} convocou a reunião|{n} called the meeting|{n} convocó la reunión
reportou|{n} encontrou {m} · {s}|{n} found {m} · {s}|{n} encontró a {m} · {s}
et_discussao|Discussão|Discussion|Discusión
et_votacao|Votação|Voting|Votación
et_turno2|Segundo turno|Runoff|Segunda vuelta
et_defesa|Defesa de {n}|{n}'s defense|Defensa de {n}
et_decisao|Expulsar {n}?|Eject {n}?|¿Expulsar a {n}?
et_resultado|Resultado|Result|Resultado
pular|Pular voto|Skip vote|Saltar voto
manter|Manter no grupo|Keep in the group|Mantener en el grupo
votarB|Votar|Vote|Votar
votou|Votou|Voted|Votó
votoDuplo|Voto duplo|Double vote|Voto doble
duploAtivo|Voto duplo ativo|Double vote active|Voto doble activo
julgar|Julgar|Judge|Juzgar
julgarN|Faltam tarefas para julgar|More tasks needed to judge|Faltan tareas para juzgar
expulsoR|{n} foi expulso(a).|{n} was ejected.|{n} fue expulsado(a).
ninguemR|Ninguém foi expulso.|No one was ejected.|Nadie fue expulsado.
empateR|Empate: ninguém foi expulso.|Tie: no one was ejected.|Empate: nadie fue expulsado.
juizCerto|O Juiz acertou.|The Judge was right.|El Juez acertó.
juizErrado|O Juiz errou e deixou o grupo.|The Judge was wrong and left the group.|El Juez falló y dejó el grupo.
eraEq|Era da equipe: {e}.|Team: {e}.|Era del equipo: {e}.
eraFu|Função: {f}.|Role: {f}.|Rol: {f}.
restam|Infiltrados restantes: {n}|Infiltrators left: {n}|Infiltrados restantes: {n}
caderno|Caderno|Notebook|Cuaderno
cadernoD|Só você vê as marcas e as anotações.|Only you see the marks and notes.|Solo tú ves las marcas y las notas.
mk_0|Não classificado|Unmarked|Sin clasificar
mk_1|Confiável|Trusted|Confiable
mk_2|Em dúvida|Unsure|En duda
mk_3|Suspeito|Suspect|Sospechoso
historicoR|Reuniões anteriores|Previous meetings|Reuniones anteriores
eliminados|Eliminados|Eliminated|Eliminados
vitoria|Vitória|Victory|Victoria
derrota|Derrota|Defeat|Derrota
venceram|{e} venceram|{e} win|Ganan los {e}
fm_tarefas|Todas as tarefas foram concluídas.|All tasks were completed.|Se completaron todas las tareas.
fm_expulsos|Todos os infiltrados foram descobertos.|All infiltrators were found.|Todos los infiltrados fueron descubiertos.
fm_maioria|Os infiltrados dominaram o grupo.|The infiltrators took over the group.|Los infiltrados dominaron el grupo.
fm_critica|A emergência não foi resolvida a tempo.|The emergency was not solved in time.|La emergencia no se resolvió a tiempo.
fm_tempo|O tempo acabou.|Time ran out.|Se acabó el tiempo.
fm_infeccao|Todos foram infectados.|Everyone was infected.|Todos fueron infectados.
fm_desistencia|Os infiltrados deixaram a partida.|The infiltrators left the match.|Los infiltrados dejaron la partida.
voltarSaguao|Voltar ao saguão|Back to lobby|Volver al vestíbulo
esperaSaguao|O anfitrião leva todos de volta ao saguão.|The host takes everyone back to the lobby.|El anfitrión lleva a todos de vuelta al vestíbulo.
g_naovale|Partida com robôs, curta ou com menos de 4 pessoas: sem XP.|Match with bots, too short or under 4 people: no XP.|Partida con bots, corta o con menos de 4 personas: sin XP.
g_semconta|Crie uma conta para guardar XP e estatísticas.|Create an account to keep XP and stats.|Crea una cuenta para guardar XP y estadísticas.
g_erro|Não foi possível salvar o progresso desta partida.|Could not save this match's progress.|No se pudo guardar el progreso de esta partida.
ganhou|+{x} XP · +{i} IC|+{x} XP · +{i} IC|+{x} XP · +{i} IC
subiuNivel|Você chegou ao nível {n}!|You reached level {n}!|¡Llegaste al nivel {n}!
foiEliminado|Você foi eliminado|You were eliminated|Fuiste eliminado
foiEliminadoD|Como fantasma você atravessa paredes e ainda pode ajudar com tarefas.|As a ghost you pass through walls and can still help with tasks.|Como fantasma atraviesas paredes y aún puedes ayudar con tareas.
porQuem|por {n}|by {n}|por {n}
a_inativo|Você está parado há muito tempo. Mexa-se para não sair da partida.|You've been idle too long. Move to stay in the match.|Llevas mucho tiempo inactivo. Muévete para seguir en la partida.
a_inativoSaiu|Você saiu da partida por inatividade.|You were removed for being idle.|Saliste de la partida por inactividad.
a_protegido|O alvo estava protegido.|The target was shielded.|El objetivo estaba protegido.
a_protecaoUsada|Sua proteção evitou uma eliminação.|Your shield stopped an elimination.|Tu protección evitó una eliminación.
a_infectado|Você foi infectado! Agora capture os outros.|You were infected! Now catch the others.|¡Te infectaron! Ahora captura a los demás.
a_botaoEspera|O botão ainda está recarregando.|The button is still recharging.|El botón aún se está recargando.
a_botaoSab|Resolva a emergência antes de convocar reunião.|Solve the emergency before calling a meeting.|Resuelve la emergencia antes de convocar una reunión.
a_sobrecarga|Sobrecarga: espere para fazer tarefas.|Overload: wait to do tasks.|Sobrecarga: espera para hacer tareas.
a_tarefaRecusada|A tarefa não foi aceita. Tente de novo.|The task wasn't accepted. Try again.|La tarea no fue aceptada. Inténtalo de nuevo.
a_maisUm|Falta mais uma pessoa neste painel.|One more person is needed at this panel.|Falta una persona más en este panel.
a_semMonitor|Monitoramento desligado.|Monitoring is off.|Monitoreo apagado.
a_bloqueado|Sua habilidade está bloqueada.|Your ability is blocked.|Tu habilidad está bloqueada.
a_escudoDado|Escudo ativado.|Shield activated.|Escudo activado.
a_novoAnfitriao|{n} agora é o anfitrião.|{n} is now the host.|{n} ahora es el anfitrión.
a_devagar|Espere um instante para enviar de novo.|Wait a moment before sending again.|Espera un momento para enviar de nuevo.
a_soRapido|Use o chat rápido.|Use quick chat.|Usa el chat rápido.
a_denunciado|Denúncia registrada. Obrigado.|Report recorded. Thank you.|Denuncia registrada. Gracias.
revelouE|{n} é da equipe: {e}|{n}'s team: {e}|{n} es del equipo: {e}
analiseN|Infiltrados ativos: {n}|Active infiltrators: {n}|Infiltrados activos: {n}
periciaT|Aconteceu há {s}s. {r} Pessoas por perto: {p}.|It happened {s}s ago. {r} People nearby: {p}.|Ocurrió hace {s}s. {r} Personas cerca: {p}.
rumoT|O culpado saiu para {d}.|The culprit left {d}.|El culpable salió hacia {d}.
rumoX|Sem pistas da direção.|No direction clues.|Sin pistas de la dirección.
d0|o leste|to the east|el este
d1|o sudeste|to the southeast|el sureste
d2|o sul|to the south|el sur
d3|o sudoeste|to the southwest|el suroeste
d4|o oeste|to the west|el oeste
d5|o noroeste|to the northwest|el noroeste
d6|o norte|to the north|el norte
d7|o nordeste|to the northeast|el noreste
simboloR|Alguém que já saiu te enviou um símbolo|Someone who is gone sent you a symbol|Alguien que ya no está te envió un símbolo
alertaR|Alerta! Alguém foi eliminado.|Alert! Someone was eliminated.|¡Alerta! Alguien fue eliminado.
noiteT|Noite|Night|Noche
diaT|Dia|Day|Día
gravT|Gravidade baixa|Low gravity|Gravedad baja
idioma|Idioma|Language|Idioma
musica|Música|Music|Música
efeitos|Efeitos|Effects|Efectos
ambiente|Sons ambientes|Ambient sounds|Sonido ambiente
tamTexto|Tamanho do texto|Text size|Tamaño del texto
daltonico|Símbolos nas cores (daltonismo)|Color symbols (color blindness)|Símbolos en colores (daltonismo)
menosMov|Reduzir movimento|Reduce motion|Reducir movimiento
menosFlash|Reduzir flashes e distorções|Reduce flashes and distortion|Reducir destellos y distorsión
minSimples|Minijogos simplificados|Simplified minigames|Minijuegos simplificados
qualidade|Qualidade gráfica|Graphics quality|Calidad gráfica
ql_auto|Automática|Automatic|Automática
ql_alta|Alta|High|Alta
ql_baixa|Leve|Light|Ligera
mostrarFps|Mostrar FPS|Show FPS|Mostrar FPS
telaCheia|Tela cheia|Full screen|Pantalla completa
instalar|Instalar o jogo|Install the game|Instalar el juego
instalarIos|No iPhone: Compartilhar → Adicionar à Tela de Início.|On iPhone: Share → Add to Home Screen.|En iPhone: Compartir → Añadir a pantalla de inicio.
privacidade|Privacidade|Privacy|Privacidad
corR|Cor|Color|Color
peleR|Pele|Skin|Piel
cabeloR|Cabelo|Hair|Cabello
corCabeloR|Cor do cabelo|Hair color|Color del cabello
chapeuR|Chapéu|Hat|Sombrero
rostoR|Rosto|Face|Rostro
roupaR|Roupa|Outfit|Ropa
mochilaR|Mochila|Backpack|Mochila
calcadoR|Calçado|Shoes|Calzado
aleatorio|Sortear|Randomize|Al azar
nenhum|Nenhum|None|Ninguno
statsT|Estatísticas|Statistics|Estadísticas
historicoT|Histórico|History|Historial
funcoesT|Funções|Roles|Roles
st_jogadas|Partidas|Matches|Partidas
st_vitorias|Vitórias|Wins|Victorias
st_derrotas|Derrotas|Losses|Derrotas
st_aprov|Aproveitamento|Win rate|Efectividad
st_horas|Horas jogadas|Hours played|Horas jugadas
st_inocente|Como inocente|As innocent|Como inocente
st_infiltrado|Como infiltrado|As infiltrator|Como infiltrado
st_tarefas|Tarefas concluídas|Tasks completed|Tareas completadas
st_eliminacoes|Eliminações feitas|Eliminations made|Eliminaciones hechas
st_eliminado|Vezes eliminado|Times eliminated|Veces eliminado
st_sabotagens|Sabotagens|Sabotages|Sabotajes
st_consertos|Consertos|Repairs|Reparaciones
st_habilidades|Habilidades usadas|Abilities used|Habilidades usadas
st_votosCertos|Votos corretos|Correct votes|Votos correctos
st_votosErrados|Votos incorretos|Wrong votes|Votos incorrectos
st_pulos|Votos pulados|Skipped votes|Votos saltados
st_reunioes|Reuniões convocadas|Meetings called|Reuniones convocadas
st_reportes|Reportes|Reports|Reportes
st_maiorSeq|Maior sequência de vitórias|Longest win streak|Mayor racha de victorias
semHist|Nenhuma partida registrada ainda.|No matches recorded yet.|Aún no hay partidas registradas.
comecarTreino|Começar|Start|Empezar
tr_funcao|Sua função|Your role|Tu rol
sortear|Sortear|Random|Al azar
d_sortear|Você descobre quando a partida começar|You find out when the match starts|Lo descubres cuando empiece la partida
tr_robos|Robôs|Bots|Bots
tr_livre|Explorar sem fim de partida|Explore without an ending|Explorar sin fin de partida
tr_equipe|Equipe do Copiador|Copier's team|Equipo del Copiador
dicaMover|Toque no chão para andar. Toque em você para ver suas ações.|Tap the ground to walk. Tap yourself to see your actions.|Toca el suelo para caminar. Tócate para ver tus acciones.
conectando|Conectando ao servidor…|Connecting to the server…|Conectando con el servidor…
acordando|O servidor estava descansando e está acordando. Pode levar até um minuto.|The server was asleep and is waking up. It can take up to a minute.|El servidor estaba en reposo y está despertando. Puede tardar hasta un minuto.
semServidor|Sem conexão com o servidor. O treinamento offline continua funcionando.|No connection to the server. Offline training still works.|Sin conexión con el servidor. El entrenamiento sin conexión sigue funcionando.
reconectando|Conexão perdida. Reconectando…|Connection lost. Reconnecting…|Conexión perdida. Reconectando…
manutencao|O servidor está reiniciando para manutenção. A partida foi encerrada.|The server is restarting for maintenance. The match ended.|El servidor se está reiniciando por mantenimiento. La partida terminó.
outraAba|O jogo foi aberto em outra aba.|The game was opened in another tab.|El juego se abrió en otra pestaña.
usarAqui|Jogar nesta aba|Play in this tab|Jugar en esta pestaña
expulsoSala|O anfitrião removeu você da sala.|The host removed you from the room.|El anfitrión te quitó de la sala.
e_poucos|São precisos pelo menos 4 jogadores.|At least 4 players are needed.|Se necesitan al menos 4 jugadores.
e_prontos|Ainda há jogadores que não estão prontos.|Some players are not ready yet.|Aún hay jugadores que no están listos.
e_infiltrados|Infiltrados demais para esta quantidade de jogadores.|Too many infiltrators for this many players.|Demasiados infiltrados para esta cantidad de jugadores.
e_cheia|A sala está cheia.|The room is full.|La sala está llena.
e_banido|Você foi removido desta sala.|You were removed from this room.|Te quitaron de esta sala.
e_andamento|A partida já começou.|The match has already started.|La partida ya empezó.
e_plateia|Esta sala não aceita espectadores.|This room doesn't allow spectators.|Esta sala no acepta espectadores.
e_codigoSala|Nenhuma sala com esse código.|No room with that code.|No hay ninguna sala con ese código.
e_lotado|O servidor está lotado. Tente em alguns minutos.|The server is full. Try again in a few minutes.|El servidor está lleno. Inténtalo en unos minutos.
e_sala|A sala teve um erro e foi fechada.|The room had an error and was closed.|La sala tuvo un error y se cerró.
e_servidor|Erro no servidor. Tente de novo.|Server error. Try again.|Error del servidor. Inténtalo de nuevo.
e_versao|Há uma versão nova do jogo. Recarregue a página.|There's a new version. Reload the page.|Hay una versión nueva. Recarga la página.
e_limite|Muitas tentativas. Espere alguns minutos.|Too many attempts. Wait a few minutes.|Demasiados intentos. Espera unos minutos.
e_email|E-mail inválido.|Invalid email.|Correo no válido.
e_senha|A senha precisa de 8 caracteres ou mais.|Password needs at least 8 characters.|La contraseña necesita 8 caracteres o más.
e_nome|Apelido inválido: use de 2 a 14 letras ou números.|Invalid nickname: use 2 to 14 letters or numbers.|Apodo no válido: usa de 2 a 14 letras o números.
e_faixa|Escolha sua idade.|Choose your age.|Elige tu edad.
e_existe|Já existe uma conta com esse e-mail.|An account with that email already exists.|Ya existe una cuenta con ese correo.
e_login|E-mail ou senha incorretos.|Wrong email or password.|Correo o contraseña incorrectos.
e_codigo|E-mail ou código de recuperação incorretos.|Wrong email or recovery code.|Correo o código de recuperación incorrectos.
e_dados|Dados inválidos.|Invalid data.|Datos no válidos.
emBreve|Em desenvolvimento|In development|En desarrollo
cr_acusacao|Acusação|Accusation|Acusación
cr_defesa|Defesa|Defense|Defensa
cr_perguntas|Perguntas|Questions|Preguntas
cr_informacoes|Informações|Information|Información
cr_funcoes|Funções|Roles|Roles
cr_votacao|Votação|Voting|Votación
cr_confianca|Confiança|Trust|Confianza
cr_respostas|Respostas|Answers|Respuestas
cr_tarefas|Tarefas|Tasks|Tareas
cr_sabotagens|Sabotagens|Sabotages|Sabotajes
cr_locais|Localizações|Locations|Ubicaciones
q_acho|Acho que {j} é infiltrado|I think {j} is an infiltrator|Creo que {j} es infiltrado
q_vimatar|Vi {j} eliminar alguém|I saw {j} eliminate someone|Vi a {j} eliminar a alguien
q_estranho|{j} está agindo estranho|{j} is acting strange|{j} actúa raro
q_duto|Vi {j} sair de uma passagem|I saw {j} leave a vent|Vi a {j} salir de un conducto
q_seguindo|{j} estava me seguindo|{j} was following me|{j} me estaba siguiendo
q_naofui|Não fui eu|It wasn't me|No fui yo
q_estavacom|Eu estava com {j}|I was with {j}|Yo estaba con {j}
q_provo|Posso provar com uma tarefa visual|I can prove it with a visual task|Puedo probarlo con una tarea visual
q_porque|Por que eu?|Why me?|¿Por qué yo?
q_onde|Onde você estava?|Where were you?|¿Dónde estabas?
q_onde_j|{j}, onde você estava?|{j}, where were you?|{j}, ¿dónde estabas?
q_quem|Quem é suspeito?|Who is suspicious?|¿Quién es sospechoso?
q_quemviu|Quem viu {j}?|Who saw {j}?|¿Quién vio a {j}?
q_corpo|Onde foi?|Where was it?|¿Dónde fue?
q_suafuncao|{j}, qual é a sua função?|{j}, what's your role?|{j}, ¿cuál es tu rol?
q_vi|Vi {j} em: {l}|I saw {j} at: {l}|Vi a {j} en: {l}
q_corpoem|Foi em: {l}|It was at: {l}|Fue en: {l}
q_ninguem|Não havia ninguém em: {l}|There was no one at: {l}|No había nadie en: {l}
q_juntos|Eu e {j} estávamos juntos|{j} and I were together|{j} y yo estábamos juntos
q_minha|Minha função é {f}|My role is {f}|Mi rol es {f}
q_diz|Acho que {j} é {f}|I think {j} is {f}|Creo que {j} es {f}
q_naodigo|Prefiro não dizer minha função|I'd rather not say my role|Prefiero no decir mi rol
q_votar|Vamos votar em {j}|Let's vote for {j}|Votemos por {j}
q_pular|Vamos pular|Let's skip|Saltemos
q_esperem|Esperem para votar|Wait before voting|Esperen para votar
q_votei|Já votei|I already voted|Ya voté
q_confio|Confio em {j}|I trust {j}|Confío en {j}
q_naoconfio|Não confio em {j}|I don't trust {j}|No confío en {j}
q_limpo|{j} é inocente|{j} is innocent|{j} es inocente
q_sim|Sim|Yes|Sí
q_nao|Não|No|No
q_talvez|Talvez|Maybe|Quizás
q_naosei|Não sei|I don't know|No sé
q_ola|Olá!|Hello!|¡Hola!
q_bj|Boa partida!|Good game!|¡Buena partida!
q_tarefa|Estava completando uma tarefa|I was doing a task|Estaba haciendo una tarea
q_tarefaem|Fazia tarefa em: {l}|I was doing a task at: {l}|Hacía una tarea en: {l}
q_acabei|Terminei minhas tarefas|I finished my tasks|Terminé mis tareas
q_visual|Vi {j} fazer uma tarefa visual|I saw {j} do a visual task|Vi a {j} hacer una tarea visual
q_consertei|Eu consertei a sabotagem|I fixed the sabotage|Reparé el sabotaje
q_consertando|Estava resolvendo uma sabotagem|I was fixing a sabotage|Estaba resolviendo un sabotaje
q_sabem|Ajudem no conserto em: {l}|Help repair at: {l}|Ayuden a reparar en: {l}
q_estava|Eu estava em: {l}|I was at: {l}|Yo estaba en: {l}
q_indo|Estou indo para: {l}|I'm going to: {l}|Voy a: {l}
q_passei|Passei por: {l}|I passed by: {l}|Pasé por: {l}
privTexto|Guardamos só o necessário: e-mail e senha cifrada (se você criar conta), apelido, faixa de idade, aparência e estatísticas. Nada de nome real, localização ou anúncios. Perfis públicos não mostram e-mail nem idade. O chat não é gravado, exceto o trecho anexado a uma denúncia. Você pode excluir a conta a qualquer momento e tudo é apagado na hora.|We keep only what's needed: email and hashed password (if you create an account), nickname, age range, look and stats. No real name, location or ads. Public profiles never show email or age. Chat isn't stored, except the excerpt attached to a report. You can delete your account anytime and everything is erased immediately.|Guardamos solo lo necesario: correo y contraseña cifrada (si creas cuenta), apodo, rango de edad, apariencia y estadísticas. Sin nombre real, ubicación ni anuncios. Los perfiles públicos no muestran correo ni edad. El chat no se guarda, salvo el fragmento adjunto a una denuncia. Puedes eliminar la cuenta cuando quieras y todo se borra al instante.
nv_1|Primeira versão jogável: 2 mapas, 25 funções, 5 modos e o sorteio Random, 32 tarefas, 11 sabotagens, salas para até 20 pessoas, contas, treinamento offline e três idiomas.|First playable version: 2 maps, 25 roles, 5 modes plus Random, 32 tasks, 11 sabotages, rooms for up to 20 people, accounts, offline training and three languages.|Primera versión jugable: 2 mapas, 25 roles, 5 modos y el sorteo Random, 32 tareas, 11 sabotajes, salas de hasta 20 personas, cuentas, entrenamiento sin conexión y tres idiomas.
nv_prox|Próximas etapas: amigos e grupos, loja, conquistas, maestria, replays, competitivo, mais 14 mapas e os modos Double Agent, Escape e Prop Hunt.|Next steps: friends and groups, shop, achievements, mastery, replays, ranked, 14 more maps and the Double Agent, Escape and Prop Hunt modes.|Próximas etapas: amigos y grupos, tienda, logros, maestría, repeticiones, competitivo, 14 mapas más y los modos Double Agent, Escape y Prop Hunt.
`;
export const LINGUAS = ['pt', 'en', 'es'];
export const TEXTOS = new Map(T.trim().split('\n').map((l) => { const [k, ...v] = l.split('|'); return [k, v]; }));
let atual = 0;
export function definirLingua(l) { atual = Math.max(0, LINGUAS.indexOf(l)); }
export const lingua = () => LINGUAS[atual];
export function t(k, a) {
  const v = TEXTOS.get(k); let s = v ? v[atual] : k;
  if (a) for (const x of Object.keys(a)) s = s.replaceAll('{' + x + '}', a[x]);
  return s;
}
