# Telas — Almanak

As histórias citadas estão em [requisitos.md](requisitos.md).

| Tela | Histórias | Sprint | Status |
| --- | --- | --- | --- |
| T01 — Jogo da fase | H01, H02 | 2 | pronta |
| T02 — Trilha das fases | H04, H11 | 3 | pronta |
| T03 — Execução passo a passo | H07 | 4 | pronta |
| T04 — Resultado da tentativa | H03 | 2 | pronta |
| T05 — Caixas e perguntas | H05, H06 | 3 | pronta |
| T06 — Folhas de rotina | H08 | 4 | pronta |
| T07 — Escolha do talento | H10 | 4 | pronta |
| T08 — Vida, ataque e alforje | H09 | 4 | pronta |
| T09 — Neblina e sorteio do mapa | H06, H12 | 4 | pronta |

## T01 — Jogo da fase

**Histórias:** H01, H02 · **Sprint:** 2

Tela principal. No topo ficam as abas Jogar e Trilha das fases, os números das doze fases e o status do personagem. À esquerda fica o programa, ao centro o enunciado da fase com o botão Ver dica e o mapa, e à direita a paleta com os blocos liberados na fase. O jogador coloca blocos por arraste ou por clique, reordena com as setas e remove com o ×. Abaixo do mapa ficam os botões Play, Um passo e Recomeçar.

![Tela do jogo na fase 1 com dois blocos no programa](img/t01-jogo.png)

## T02 — Trilha das fases

**Histórias:** H04, H11 · **Sprint:** 3

Mostra as doze fases em cartões, com número, conceito, nome e uma frase sobre o desafio. Fases vencidas têm estrela e o botão Jogar de novo. A próxima fase tem o botão Jogar agora, e as demais aparecem trancadas com o aviso de qual fase vencer antes. O progresso vem do banco ao abrir o jogo.

![Trilha das fases com todas as fases vencidas](img/t02-trilha.png)

## T03 — Execução passo a passo

**Histórias:** H07 · **Sprint:** 4

O botão Um passo executa só o próximo evento do programa. O bloco que acabou de rodar fica com borda escura no programa, a paleta fica desligada e uma frase abaixo do mapa conta o que aconteceu, como "Mover-se à direita" ou "A porta abriu!".

![Execução passo a passo com o primeiro bloco destacado](img/t03-passo-a-passo.png)

## T04 — Resultado da tentativa

**Histórias:** H03 · **Sprint:** 2

Ao fim da execução aparece um quadro abaixo do mapa. Na vitória, o quadro é verde, o mapa mostra "Chegou!" com três estrelas e a próxima fase é liberada. Na falha, o quadro é vermelho, explica o motivo (parede, inimigo, vida zerada ou limite de passos) e oferece o botão Arrumar o programa. O programa continua montado.

![Vitória na fase 1](img/t04-vitoria.png)

![Falha por bater no limite do mapa](img/t04-falha.png)

## T05 — Caixas e perguntas

**Histórias:** H05, H06 · **Sprint:** 3

As caixas se, enquanto e repetir aparecem em laranja no programa, com o corpo recuado. O cabeçalho do se e do enquanto tem um encaixe de pergunta, que recebe sensores e operadores da paleta verde. O se ganha os botões + senão se e + senão quando a fase os libera, e o repetir tem um campo com o número de vezes.

![Fase 6 com se e senão dentro de um enquanto](img/t05-caixas.png)

## T06 — Folhas de rotina

**Histórias:** H08 · **Sprint:** 4 (depois da apresentação)

A partir da fase 8 o programa ganha abas: Principal e uma aba para cada rotina. O botão + Nova rotina pede um nome e abre a folha da rotina, onde o corpo é montado com os mesmos blocos. A paleta passa a oferecer Chamar com o nome da rotina, e a chamada entra na folha principal como um bloco só. O × da aba apaga a rotina e as chamadas a ela. Durante a execução, a aba da rotina abre sozinha quando o personagem está dentro dela.

![Folha da rotina contornar](img/t06-rotinas.png)

## T07 — Escolha do talento

**Histórias:** H10 · **Sprint:** 4

Depois de vencer a porta lacrada (fase 9), aparece no topo um quadro com os dois talentos: Pulso firme, que soma 1 de dano a todo ataque, e Olhar atento, que libera o sensor "existe armadilha à frente?". A escolha é definitiva e passa a aparecer na medalha do topo.

![Escolha do talento](img/t07-talento.png)

## T08 — Vida, ataque e alforje

**Histórias:** H09 · **Sprint:** 4

O topo da tela mostra os corações de vida, o ataque e, nas fases com alforje, os quatro espaços com os itens pegos durante a execução. No mapa, guardas e portas mostram a força ou a resistência.

![Alforje com tocha e pedra durante a fase 10](img/t08-alforje.png)

## T09 — Neblina e sorteio do mapa

**Histórias:** H06, H12 · **Sprint:** 4

Na fase 5 o mapa começa coberto de neblina, e o jogador só vê a casa ao lado do personagem. A neblina se abre por onde ele passa. Fases com sorteio mostram o botão Sortear outro mapa, que abre uma nova tentativa com outra semente e mantém o programa.

![Fase 5 com neblina](img/t09-neblina.png)
