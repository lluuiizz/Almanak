# Requisitos — Almanak

## 1. Visão do Produto

O Almanak é um jogo para crianças aprenderem lógica de programação sem precisar digitar código. Em cada fase o jogador monta um programa com blocos (movimentos, se, enquanto, repetir, rotinas, sensores e operadores), aperta Play e vê o personagem executar o programa num mapa. As doze fases formam uma trilha em que cada uma apresenta um conceito novo, da sequência simples até a combinação de perguntas com e e ou. O resultado de cada tentativa é decidido no servidor, e o programa nunca se perde quando o personagem erra: a criança corrige e tenta de novo. Isso diferencia o Almanak de um quebra-cabeça comum, porque o jogador aprende pelo ciclo de montar, testar e corrigir.

## 2. Papéis de Usuário

| Papel | Descrição |
| --- | --- |
| Jogador | Criança ou iniciante em programação. Monta programas com blocos, executa e avança pela trilha de fases. |
| Professor | Usa o jogo em aula para apresentar conceitos de lógica. Neste semestre ele usa a mesma tela do jogador. |

## 3. Histórias de Usuário

### H01 — Montar um programa com blocos (Essencial)

**Como** jogador, **eu quero** arrastar ou clicar em blocos para montar um programa **para** dizer ao personagem o que fazer sem digitar código.

**Critérios de aceitação:**
- [x] A paleta mostra só os blocos liberados na fase atual.
- [x] Um bloco pode ser colocado por arraste ou por clique no espaço escolhido.
- [x] Blocos podem ser reordenados e removidos.
- [x] Caixas (se, enquanto, repetir) aceitam blocos dentro delas e uma pergunta no cabeçalho.

### H02 — Executar o programa e ver o resultado (Essencial)

**Como** jogador, **eu quero** apertar Play e ver o personagem andar no mapa **para** saber se o meu programa funciona.

**Critérios de aceitação:**
- [x] O Play só fica ligado quando há pelo menos um bloco e nenhuma pergunta vazia.
- [x] O servidor executa o programa e devolve os passos, e a tela anima um passo por vez.
- [x] O bloco em execução fica destacado durante a animação.

### H03 — Entender por que a tentativa acabou e tentar de novo (Essencial)

**Como** jogador, **eu quero** ver uma mensagem clara quando a tentativa termina **para** corrigir o programa sem começar do zero.

**Critérios de aceitação:**
- [x] Vitória, parede, inimigo, vida zerada e limite de passos têm mensagens diferentes.
- [x] Depois de uma falha o programa continua montado no programador.
- [x] O botão Recomeçar devolve o personagem ao início.

### H04 — Avançar pela trilha de fases (Essencial)

**Como** jogador, **eu quero** ver todas as fases numa trilha **para** saber onde estou e o que vem depois.

**Critérios de aceitação:**
- [x] A fase seguinte só abre depois que a anterior é vencida.
- [x] Fases vencidas aparecem com estrela e podem ser jogadas de novo.
- [x] Cada fase mostra o conceito que ensina.

### H05 — Tomar decisões com se e sensores (Essencial)

**Como** jogador, **eu quero** usar se, senão se e senão com perguntas sobre o mapa **para** que o personagem reaja ao que está à frente.

**Critérios de aceitação:**
- [x] Os sensores olham para a casa à frente do personagem no momento da execução.
- [x] O senão e o senão se só aparecem nas fases que os liberam.
- [x] Uma pergunta pode usar não, e e ou nas fases que os liberam.

### H06 — Repetir ações com laços (Essencial)

**Como** jogador, **eu quero** usar enquanto e repetir N vezes **para** resolver caminhos longos sem empilhar blocos iguais.

**Critérios de aceitação:**
- [x] O repetir aceita de 1 a 20 vezes.
- [x] Um enquanto que nunca termina é interrompido pelo servidor, sem travar o jogo.
- [x] O corredor da fase 5 tem tamanho sorteado e só é vencido com o enquanto.

### H07 — Executar passo a passo com narração (Importante)

**Como** jogador, **eu quero** executar um bloco por vez e ler o que aconteceu **para** entender onde o programa errou.

**Critérios de aceitação:**
- [x] O botão Um passo executa só o próximo evento.
- [x] Uma frase curta conta o que o personagem fez ou o que mudou no mapa.

### H08 — Criar rotinas em folhas separadas (Importante)

**Como** jogador, **eu quero** dar nome a uma sequência de blocos e chamá-la quantas vezes precisar **para** não repetir a mesma sequência no programa.

**Critérios de aceitação:**
- [x] O botão Nova rotina pede um nome e abre uma folha própria para o corpo.
- [x] A paleta passa a oferecer chamar a rotina, e a chamada é um bloco só na folha principal.
- [x] Editar o corpo da rotina muda o que todas as chamadas executam.

### H09 — Usar vida, ataque e alforje (Importante)

**Como** jogador, **eu quero** ver a vida, o ataque e os itens do personagem **para** planejar combates e usar a chave na hora certa.

**Critérios de aceitação:**
- [x] O topo da tela mostra vida, ataque e os espaços do alforje.
- [x] Pegar um item coloca no alforje, e usar a chave abre a porta trancada.
- [x] Atacar um guarda reduz a vida dele e pode derrubá-lo.

### H10 — Escolher um talento permanente (Importante)

**Como** jogador, **eu quero** escolher um talento depois da porta lacrada **para** que essa escolha mude como eu resolvo as fases seguintes.

**Critérios de aceitação:**
- [x] A escolha aparece uma vez só, depois da fase 9.
- [x] Pulso firme soma 1 a todo ataque, e olhar atento libera o sensor de armadilha.
- [x] O talento não pode ser trocado depois.

### H11 — Guardar o progresso (Importante)

**Como** jogador, **eu quero** que as fases vencidas e o talento fiquem salvos **para** continuar de onde parei.

**Critérios de aceitação:**
- [x] Ao abrir o jogo, as fases vencidas e o talento vêm do banco.
- [x] Vencer uma fase grava o menor número de passos.

### H12 — Sortear outro mapa (Desejável)

**Como** jogador, **eu quero** jogar a mesma fase com outro mapa **para** conferir se o meu programa funciona em qualquer caso.

**Critérios de aceitação:**
- [x] Fases com sorteio mostram o botão Sortear outro mapa.
- [x] O mesmo número de semente sempre gera o mesmo mapa.

### H13 — Entrar com uma conta (Fora do escopo)

**Como** jogador, **eu quero** entrar com usuário e senha **para** jogar de outro computador.

### H14 — Acompanhar a turma (Fora do escopo)

**Como** professor, **eu quero** ver em que fase cada aluno está **para** ajudar quem está travado.

## 4. Priorização de Requisitos

| Prioridade | Histórias |
| --- | --- |
| Essencial | H01, H02, H03, H04, H05, H06 |
| Importante | H07, H08, H09, H10, H11 |
| Desejável | H12 |
| Fora do escopo | H13, H14 |

Neste semestre o jogo usa um jogador local fixo, sem cadastro nem login, e não tem painel do professor.

## 5. Requisitos Não Funcionais

| ID | Requisito |
| --- | --- |
| RNF01 | O resultado da tentativa é decidido no servidor. Blocos que a fase não liberou são recusados mesmo que a tela seja alterada. |
| RNF02 | Nenhum programa trava o jogo: laços sem fim, rotinas com mais de 64 chamadas aninhadas e programas acima do limite de passos da fase são interrompidos pelo servidor. |
| RNF03 | A execução de um programa responde em menos de 1 segundo numa máquina comum. |
| RNF04 | O sistema inteiro (banco, API e tela) sobe com um único `docker compose up`. |
| RNF05 | A tela funciona nas versões atuais do Chrome e do Firefox em computador. |
| RNF06 | A interface usa frases curtas, ícones e cores para ser entendida por crianças, e todo bloco pode ser usado por clique, sem depender de arrastar. |
| RNF07 | Todo PR para `main` e `develop` roda os testes, a checagem de tipos e o lint na integração contínua. |
