# Planejamento das Sprints — Almanak

Jogo em que o aluno monta blocos de programação e vê um personagem executar o programa num mapa.

- Repositório: <https://github.com/lluuiizz/Almanak>
- Quadro: <https://github.com/users/lluuiizz/projects/5>
- Requisitos e histórias: [requisitos.md](requisitos.md)
- Telas: [interfaces.md](interfaces.md)
- Relatório final: [relatorio.pdf](relatorio.pdf)

## 1. Equipe e Papéis

| Integrante | Papel |
| --- | --- |
| Daniel Bigonha | Product Owner e frontend |
| Luiz Guilherme Costa da Silva | Desenvolvedor (API) e backlog |
| Lucas de Oliveira Barboza | Desenvolvedor (motor do jogo) |
| Rafael Stylita | Testes e integração contínua |
| Arthur Teixeira | Banco de dados |

**Capacidade:** 5 integrantes, sprints de 2 semanas. O grupo não registrou horas por pessoa.

**Apresentação final:** 16/12/2026, no fim da Sprint 4.

## 2. Calendário e Milestones

| Sprint | Início | Fim | Objetivo | Milestone | Situação |
| --- | --- | --- | --- | --- | --- |
| 1 | 22/10/2026 | 04/11/2026 | Repositório, integração contínua, banco no Docker e base do frontend prontos para a fase 1 | [Sprint 1](https://github.com/lluuiizz/Almanak/milestone/1) | fechada |
| 2 | 05/11/2026 | 18/11/2026 | O jogador monta os movimentos da fase 1, aperta Play e o servidor diz se chegou ao destino | [Sprint 2](https://github.com/lluuiizz/Almanak/milestone/2) | fechada |
| 3 | 19/11/2026 | 02/12/2026 | O jogador completa a curva e desvia do muro com um sensor e um se; a tela passa a ser conduzida pela API | [Sprint 3](https://github.com/lluuiizz/Almanak/milestone/3) | fechada |
| 4 | 03/12/2026 | 16/12/2026 | As doze fases jogáveis, testes, correções e apresentação | [Sprint 4](https://github.com/lluuiizz/Almanak/milestone/4) | corrente |

Todos os milestones: <https://github.com/lluuiizz/Almanak/milestones>

## 3. Backlog e Retrospectiva por Sprint

### Sprint 1 — [milestone](https://github.com/lluuiizz/Almanak/milestone/1)

| História | Tarefas | Responsável | Issue |
| --- | --- | --- | --- |
| Fundação | Estruturar o repositório e o .gitignore | Rafael Stylita | [#59](https://github.com/lluuiizz/Almanak/issues/59) |
| Fundação | Subir a pipeline de CI | Rafael Stylita | [#58](https://github.com/lluuiizz/Almanak/issues/58) |
| Fundação | Subir o Postgres no Docker Compose | Rafael Stylita e Arthur Teixeira | [#53](https://github.com/lluuiizz/Almanak/issues/53), [#48](https://github.com/lluuiizz/Almanak/issues/48) |
| H11 | Modelar os dados | Arthur Teixeira | [#52](https://github.com/lluuiizz/Almanak/issues/52), [#47](https://github.com/lluuiizz/Almanak/issues/47) |
| H01 | Configurar React, Vite, TypeScript e o Dockerfile | Daniel Bigonha | [#57](https://github.com/lluuiizz/Almanak/issues/57) |
| Fundação | Escrever o README e apontar para o quadro | Luiz Guilherme Costa da Silva | [#1](https://github.com/lluuiizz/Almanak/issues/1), [#42](https://github.com/lluuiizz/Almanak/issues/42) |

**Retrospectiva:** a fundação do repositório e da CI ficou pronta no prazo. A modelagem do banco e o projeto do frontend só foram mergeados em 08/11, no começo da Sprint 2. As issues #47 e #48 repetiam a #52 e a #53 e foram fechadas juntas.

### Sprint 2 — [milestone](https://github.com/lluuiizz/Almanak/milestone/2)

| História | Tarefas | Responsável | Issue |
| --- | --- | --- | --- |
| H02 | Definir stack, pastas e o contrato da API | Luiz Guilherme Costa da Silva | [#2](https://github.com/lluuiizz/Almanak/issues/2) |
| H01, H02 | Representar a árvore de blocos compartilhada | Luiz Guilherme Costa da Silva | [#3](https://github.com/lluuiizz/Almanak/issues/3) |
| H02 | Expor catálogo, abertura da tentativa e execução | Luiz Guilherme Costa da Silva | [#18](https://github.com/lluuiizz/Almanak/issues/18) |
| H02 | Modelar fase, tentativa, progresso e talento | Lucas de Oliveira Barboza | [#4](https://github.com/lluuiizz/Almanak/issues/4) |
| H02 | Simular a grade, o olhar e o movimento | Lucas de Oliveira Barboza | [#5](https://github.com/lluuiizz/Almanak/issues/5) |
| H02 | Executar uma sequência plana, um passo por bloco | Lucas de Oliveira Barboza | [#6](https://github.com/lluuiizz/Almanak/issues/6) |
| H03 | Encerrar a tentativa e preservar o programa | Lucas de Oliveira Barboza | [#7](https://github.com/lluuiizz/Almanak/issues/7) |
| H04 | Publicar o mapa do tutorial (fase 1) | Lucas de Oliveira Barboza | [#30](https://github.com/lluuiizz/Almanak/issues/30) |
| H01 | Montar a tela com programador, paleta, mapa e Play | Daniel Bigonha | [#20](https://github.com/lluuiizz/Almanak/issues/20), [#66](https://github.com/lluuiizz/Almanak/issues/66) |
| H01 | Arrastar, reordenar e remover os blocos de movimento | Daniel Bigonha | [#21](https://github.com/lluuiizz/Almanak/issues/21) |
| H02 | Animar o personagem só depois do Play | Daniel Bigonha | [#22](https://github.com/lluuiizz/Almanak/issues/22) |
| H03 | Explicar o fim da tentativa e oferecer outra | Daniel Bigonha | [#27](https://github.com/lluuiizz/Almanak/issues/27) |
| H11 | Escrever os scripts de inicialização do banco | Arthur Teixeira | [#54](https://github.com/lluuiizz/Almanak/issues/54), [#49](https://github.com/lluuiizz/Almanak/issues/49) |

**Retrospectiva:** a fase 1 ficou jogável de ponta a ponta, com o Play decidido pelo servidor. Duas entregas do motor (PRs #60 e #61) foram mergeadas na main antes de passar pela develop e precisaram ser revertidas no PR #62. A issue #49 repetia a #54.

### Sprint 3 — [milestone](https://github.com/lluuiizz/Almanak/milestone/3)

| História | Tarefas | Responsável | Issue |
| --- | --- | --- | --- |
| H05 | Avaliar os sensores do mundo | Lucas de Oliveira Barboza | [#8](https://github.com/lluuiizz/Almanak/issues/8) |
| H05 | Executar se, senão se e senão | Lucas de Oliveira Barboza | [#9](https://github.com/lluuiizz/Almanak/issues/9) |
| H04 | Fase 2, a curva, e fase 3, o muro | Lucas de Oliveira Barboza | [#31](https://github.com/lluuiizz/Almanak/issues/31), [#32](https://github.com/lluuiizz/Almanak/issues/32) |
| H02 | Responder virar, avançar, atacar e pegar na execução | Lucas de Oliveira Barboza | [#83](https://github.com/lluuiizz/Almanak/issues/83) |
| H02 | Desenhar o mapa com células, entidades e neblina | Daniel Bigonha | [#23](https://github.com/lluuiizz/Almanak/issues/23) |
| H05 | Editar blocos-caixa aninhados | Daniel Bigonha | [#24](https://github.com/lluuiizz/Almanak/issues/24) |
| H04 | Listar fases e liberar blocos pela progressão | Daniel Bigonha | [#28](https://github.com/lluuiizz/Almanak/issues/28), [#74](https://github.com/lluuiizz/Almanak/issues/74), [#75](https://github.com/lluuiizz/Almanak/issues/75), [#79](https://github.com/lluuiizz/Almanak/issues/79) |
| H02 | Conduzir a tela da fase pela API | Daniel Bigonha | [#70](https://github.com/lluuiizz/Almanak/issues/70), [#76](https://github.com/lluuiizz/Almanak/issues/76), [#77](https://github.com/lluuiizz/Almanak/issues/77) |
| H11 | Reidratar as fases concluídas e ler o progresso | Daniel Bigonha | [#71](https://github.com/lluuiizz/Almanak/issues/71), [#78](https://github.com/lluuiizz/Almanak/issues/78) |
| H11 | Validar o banco de dados | Rafael Stylita | [#50](https://github.com/lluuiizz/Almanak/issues/50), [#55](https://github.com/lluuiizz/Almanak/issues/55) |

**Retrospectiva:** o motor ganhou sensores e condicionais e a tela passou a ser conduzida pela API. O PR do motor (#85) ficou sem revisão até o fim da sprint e acabou incorporado ao PR #90 na Sprint 4. As issues #72, #73, #80, #81 e #82 não fecharam e foram para a Sprint 4.

### Sprint 4 — [milestone](https://github.com/lluuiizz/Almanak/milestone/4)

| História | Tarefas | Responsável | Issue |
| --- | --- | --- | --- |
| H06 | Executar enquanto e repetir N vezes | Lucas de Oliveira Barboza | [#10](https://github.com/lluuiizz/Almanak/issues/10), [#11](https://github.com/lluuiizz/Almanak/issues/11) |
| H08 | Definir e chamar rotinas | Lucas de Oliveira Barboza | [#12](https://github.com/lluuiizz/Almanak/issues/12) |
| H09 | Vida, ataque, comparações e alforje | Lucas de Oliveira Barboza | [#13](https://github.com/lluuiizz/Almanak/issues/13), [#14](https://github.com/lluuiizz/Almanak/issues/14) |
| H10 | Talentos como constantes | Lucas de Oliveira Barboza | [#15](https://github.com/lluuiizz/Almanak/issues/15) |
| H05 | Operadores não, e e ou | Lucas de Oliveira Barboza | [#16](https://github.com/lluuiizz/Almanak/issues/16) |
| H04, H12 | Catálogo das 12 fases com semente | Lucas de Oliveira Barboza | [#17](https://github.com/lluuiizz/Almanak/issues/17) |
| H04 | Fases 4 a 12 | Lucas de Oliveira Barboza | [#33](https://github.com/lluuiizz/Almanak/issues/33), [#34](https://github.com/lluuiizz/Almanak/issues/34), [#35](https://github.com/lluuiizz/Almanak/issues/35), [#36](https://github.com/lluuiizz/Almanak/issues/36), [#37](https://github.com/lluuiizz/Almanak/issues/37), [#38](https://github.com/lluuiizz/Almanak/issues/38), [#39](https://github.com/lluuiizz/Almanak/issues/39), [#40](https://github.com/lluuiizz/Almanak/issues/40), [#41](https://github.com/lluuiizz/Almanak/issues/41) |
| H02 | API executa a árvore liberada com o talento | Lucas de Oliveira Barboza | [#73](https://github.com/lluuiizz/Almanak/issues/73), [#82](https://github.com/lluuiizz/Almanak/issues/82) |
| H02 | Corrigir o build do servidor | Lucas de Oliveira Barboza | [#100](https://github.com/lluuiizz/Almanak/issues/100) |
| H02 | Tela pela rota do contrato e blocos das fases 5 a 12 | Lucas de Oliveira Barboza | [#101](https://github.com/lluuiizz/Almanak/issues/101) |
| H07 | Casas do mundo em cada evento e narração passo a passo | Lucas de Oliveira Barboza | [#102](https://github.com/lluuiizz/Almanak/issues/102), [#104](https://github.com/lluuiizz/Almanak/issues/104) |
| H09, H10 | Nova interface, status do personagem e escolha do talento | Lucas de Oliveira Barboza | [#103](https://github.com/lluuiizz/Almanak/issues/103), [#26](https://github.com/lluuiizz/Almanak/issues/26), [#29](https://github.com/lluuiizz/Almanak/issues/29) |
| H05 | Registrar se e sensor nos blocos liberados | Arthur Teixeira | [#81](https://github.com/lluuiizz/Almanak/issues/81) |
| H04 | Completar o registro da fase para o INSERT | Arthur Teixeira | [#72](https://github.com/lluuiizz/Almanak/issues/72) |
| H04 | Publicar enunciado, dica e neblina | Arthur Teixeira | [#80](https://github.com/lluuiizz/Almanak/issues/80) |
| H11 | Persistir fases concluídas e talento | Arthur Teixeira | [#19](https://github.com/lluuiizz/Almanak/issues/19) |
| H11 | Scripts de backup, restore e exportação | Arthur Teixeira | [#51](https://github.com/lluuiizz/Almanak/issues/51), [#56](https://github.com/lluuiizz/Almanak/issues/56) |
| Entrega | Relatório final em PDF | Lucas de Oliveira Barboza | [#106](https://github.com/lluuiizz/Almanak/issues/106) |

**Retrospectiva:** o plano era só testar e corrigir, mas o grupo decidiu trazer as fases 4 a 12 para a Sprint 4, porque o motor já tinha testes para todas elas. Isso deixou a integração apertada: foram precisos PRs só para resolver conflitos entre banco, motor e develop (#92, #93, #95) e uma correção de build (#100) antes da apresentação.

### Depois da apresentação

Trabalho feito na branch `pos-apresentacao`, ainda na Sprint 4. A versão apresentada está marcada com a tag `apresentacao`.

| História | Tarefas | Responsável | Issue |
| --- | --- | --- | --- |
| H08 | Rotinas em abas, cada uma na sua folha | Lucas de Oliveira Barboza | [#25](https://github.com/lluuiizz/Almanak/issues/25) |
| RNF07 | Testes, tipos, lint e build na integração contínua | Lucas de Oliveira Barboza | [#109](https://github.com/lluuiizz/Almanak/issues/109) |
| H01 a H04 | Suíte de testes de interface com Selenium IDE | Lucas de Oliveira Barboza | [#110](https://github.com/lluuiizz/Almanak/issues/110) |
| Entrega | Requisitos, telas, sprints e README | Lucas de Oliveira Barboza | [#111](https://github.com/lluuiizz/Almanak/issues/111), [#112](https://github.com/lluuiizz/Almanak/issues/112), [#113](https://github.com/lluuiizz/Almanak/issues/113), [#114](https://github.com/lluuiizz/Almanak/issues/114) |
| Entrega | Responder os comentários da apresentação parcial | Lucas de Oliveira Barboza | [#67](https://github.com/lluuiizz/Almanak/issues/67) |
