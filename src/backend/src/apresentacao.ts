export interface Apresentacao {
  ordem: number;
  nome: string;
  conceito: string;
  descricao: string;
  enunciado: string;
  dica: string | null;
}

export const APRESENTACAO_DAS_FASES: Readonly<Record<string, Apresentacao>> = {
  "fase-1": {
    ordem: 1,
    nome: "Tutorial",
    conceito: "Sequência",
    descricao: "Um e dois passos até o destino.",
    enunciado:
      'Player, o seu objetivo é chegar até o quadrado escrito Destino. Para isso você dispõe das seguintes ações: mover-se à direita, mover-se à esquerda, mover-se para cima/baixo. Arraste os blocos de ações para o "Programador de ações" e aperte o botão de Play para que inicie a sequência.',
    dica: 'Um único bloco "mover-se à direita" faz o personagem dar um passo e parar no marco X. Coloque dois blocos "mover-se à direita" e aperte Play para alcançar o Destino!',
  },
  "fase-2": {
    ordem: 2,
    nome: "A curva",
    conceito: "Ordem",
    descricao: "A sequência fica longa e a ordem passa a importar.",
    enunciado:
      "Mapa em L. Ainda só sequência, agora longa o bastante para a ordem importar. Descer cedo encosta o personagem na borda e a tentativa acaba.",
    dica: 'Quatro vezes "mover-se à direita" e depois duas vezes "mover-se para baixo".',
  },
  "fase-3": {
    ordem: 3,
    nome: "O muro",
    conceito: "se e sensor",
    descricao: "A reta está fechada; é preciso perguntar antes de andar.",
    enunciado:
      "Um muro fecha a reta e o destino está no desvio de baixo. Use a caixa se com o sensor de parede: a pergunta é feita no momento da execução, olhando o quadrado à frente.",
    dica: 'Dois "mover-se à direita" e depois um se (existe parede à frente?) com a descida e três passos à direita dentro dele.',
  },
  "fase-4": {
    ordem: 4,
    nome: "O portão",
    conceito: "senão",
    descricao: "A mesma fase tem duas configurações.",
    enunciado:
      "O quadrado do muro às vezes é parede e às vezes é passagem. Monte uma única sequência que vença as duas versões: o ramo então contorna, o ramo senão atravessa o portão.",
    dica: "Sorteie outra semente para ver a outra versão do portão e confira se a mesma sequência vence.",
  },
  "fase-5": {
    ordem: 5,
    nome: "O corredor cego",
    conceito: "enquanto",
    descricao: "O tamanho muda; o laço relê “existe parede à frente?”.",
    enunciado:
      "Neblina cobre o mapa e o corredor tem quatro, sete ou nove passos. Contar na mão falha: use enquanto (não existe parede à frente?) para avançar até a parede, depois vire à direita e avance.",
    dica: "Se a condição nunca ficar falsa, a tentativa para no limite de passos com o aviso de repetição sem fim.",
  },
  "fase-6": {
    ordem: 6,
    nome: "A patrulha",
    conceito: "se dentro de enquanto",
    descricao: "O guarda aparece num ponto sorteado.",
    enunciado:
      "Um guarda ocupa algum quadrado do corredor. Enquanto não chegar ao destino, pergunte se há inimigo à frente para atacar, senão avance.",
    dica: "Atacar um quadrado vazio só gasta o passo; avançar contra o guarda encerra a tentativa.",
  },
  "fase-7": {
    ordem: 7,
    nome: "A escada",
    conceito: "repetir N vezes",
    descricao: "O motivo se repete um número visível de vezes.",
    enunciado:
      "O mapa repete três vezes o mesmo degrau: dois passos à direita e um para cima. Use repetir 3 vezes com o degrau dentro.",
    dica: 'Depois de "mover-se para cima" o olhar aponta para cima: use "mover-se à direita", não "avançar".',
  },
  "fase-8": {
    ordem: 8,
    nome: "Três alcovas",
    conceito: "Rotina",
    descricao: "A mesma sequência ganha um nome e é chamada.",
    enunciado:
      "Três blocos de parede interrompem o corredor e cada um é contornado por cima com a mesma sequência. Defina uma rotina com essa sequência e chame-a três vezes.",
    dica: "Rotina: virar à esquerda, avançar, virar à direita, avançar, avançar, virar à direita, avançar, virar à esquerda.",
  },
  "fase-9": {
    ordem: 9,
    nome: "A porta lacrada",
    conceito: "Variável e comparação",
    descricao: "Vida e ataque mudam, e a porta lê o valor.",
    enunciado:
      "Você entra com vida 5 e ataque 1. A porta tranca o destino e só cede a um ataque de 3 ou mais. A espada do baú soma 2 ao ataque; os espinhos tiram 2 de vida.",
    dica: "Compare ataque >= resistência da porta: se for verdade, ataque; senão, suba e pegue a espada antes.",
  },
  "fase-10": {
    ordem: 10,
    nome: "O alforje",
    conceito: "Array",
    descricao: "A chave ocupa uma posição sorteada na bolsa.",
    enunciado:
      "O alforje tem quatro espaços e a chave da porta está num quadrado sorteado do corredor, entre tocha, pedra e poção. Enquanto não chegar, se o alforje tem a chave, use-a e avance; senão, avance e pegue.",
    dica: "Usar a chave sem porta à frente só gasta o passo; a chave só sai do alforje ao abrir a porta.",
  },
  "fase-11": {
    ordem: 11,
    nome: "O talento",
    conceito: "Constante",
    descricao: "Um atributo permanente entra na conta e não se reatribui.",
    enunciado:
      "Você começa com vida 1. Em cima há uma armadilha invisível; embaixo, um guardião com resistência 2 que revida. Com Olhar atento, desvie da armadilha. Com Pulso firme, derrube o guardião num golpe.",
    dica: "Pulso firme: mover-se para baixo, virar à esquerda e, enquanto não chegar, atacar se houver inimigo, senão avançar.",
  },
  "fase-12": {
    ordem: 12,
    nome: "A encruzilhada",
    conceito: "e, ou",
    descricao: "A decisão depende de mais de um booleano ao mesmo tempo.",
    enunciado:
      "Um destino, um guarda e uma parede móvel que aparece aberta ou fechada. Nenhum sensor sozinho diz o caminho: combine perguntas com e e ou.",
    dica: "Se parede à frente e passagem à esquerda, vire à esquerda e avance; senão se inimigo à frente ou vida <= 2, recue; senão avance.",
  },
};
