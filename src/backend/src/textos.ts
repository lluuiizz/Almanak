export interface TextosDaFase {
  nome: string;
  conceito: string;
  descricao: string;
  enunciado: string;
  dica: string;
}

/** Textos das doze fases, na ordem do catálogo. */
export const TEXTOS: readonly TextosDaFase[] = [
  {
    nome: "Tutorial",
    conceito: "Sequência",
    descricao: "Um e dois passos até o destino.",
    enunciado:
      "Leve o personagem até o Destino. Clique nos blocos para montar o caminho e aperte Play.",
    dica: "O Destino está a dois passos para a direita.",
  },
  {
    nome: "A curva",
    conceito: "Ordem",
    descricao: "A sequência fica longa e a ordem passa a importar.",
    enunciado:
      "O caminho faz uma curva. A ordem dos movimentos importa: descer cedo demais encosta o personagem na parede.",
    dica: "Siga à direita até o canto e só depois desça até o Destino.",
  },
  {
    nome: "O muro",
    conceito: "se e sensor",
    descricao: "A reta está fechada; é preciso perguntar antes de andar.",
    enunciado:
      "Um muro fecha a reta e o destino está no desvio de baixo. Agora o personagem olha para onde andou.",
    dica: "Ande dois passos e use o se com o sensor: existe parede à frente? Dentro dele, contorne por baixo.",
  },
  {
    nome: "O portão",
    conceito: "senão",
    descricao: "A mesma fase tem duas configurações.",
    enunciado:
      "O portão às vezes está fechado e às vezes aberto, por sorteio. Monte um programa que funcione nos dois casos.",
    dica: "Se existe parede à frente, contorne por baixo; senão, atravesse o portão.",
  },
  {
    nome: "O corredor cego",
    conceito: "enquanto",
    descricao: "O tamanho muda; o laço relê \"existe parede à frente?\".",
    enunciado:
      "Neblina! Você só vê as casas vizinhas, e o tamanho do corredor muda. No fim há uma parede, e o destino fica à direita dela.",
    dica: "Contar passos não funciona. Enquanto não existe parede à frente, avance.",
  },
  {
    nome: "A patrulha",
    conceito: "se dentro de enquanto",
    descricao: "O guarda aparece num ponto sorteado.",
    enunciado:
      "Um guarda está no corredor, cada vez em um lugar. Ataque antes de avançar contra ele.",
    dica: "Repita enquanto não chegou ao destino. A cada volta, pergunte: há inimigo à frente?",
  },
  {
    nome: "A escada",
    conceito: "repetir N vezes",
    descricao: "O motivo se repete um número visível de vezes.",
    enunciado:
      "A escada repete três vezes o mesmo motivo: dois passos à direita e um para cima.",
    dica: "Conte os degraus no mapa: esse é o número de voltas. Cuidado: mover-se para cima muda o olhar.",
  },
  {
    nome: "Três alcovas",
    conceito: "Rotina",
    descricao: "A mesma sequência ganha um nome e é chamada.",
    enunciado:
      "Três paredes iguais estão no caminho. Crie uma rotina que dá a volta em uma delas e use três vezes.",
    dica: "Na rotina, contorne um bloco por cima e termine olhando para a frente. Depois, chame-a dentro de um repetir.",
  },
  {
    nome: "A porta lacrada",
    conceito: "Variável, comparação",
    descricao: "Vida e ataque mudam, e a porta lê o valor.",
    enunciado:
      "A porta só abre com ataque 3 ou mais. A espada do baú dá +2 de ataque. Cuidado: espinhos tiram 2 de vida.",
    dica: "Compare: ataque >= resistência da porta? Se ainda não dá, busque a espada antes de golpear.",
  },
  {
    nome: "O alforje",
    conceito: "Array",
    descricao: "A chave ocupa uma posição sorteada na bolsa.",
    enunciado:
      "Seu alforje (bolsa) tem quatro espaços. Um dos baús tem a chave da porta, cada vez em um lugar.",
    dica: "Repita até o destino: se algum item do alforje é chave, use a chave e avance; senão, avance e pegue.",
  },
  {
    nome: "O talento",
    conceito: "Constante",
    descricao: "Um atributo permanente entra na conta e não se reatribui.",
    enunciado:
      "Use seu talento: ele nunca muda. Em cima há uma armadilha escondida; embaixo, um guardião de força 2.",
    dica: "Olhar atento desvia da armadilha por cima. Pulso firme derruba o guardião de um golpe por baixo.",
  },
  {
    nome: "A encruzilhada",
    conceito: "e, ou",
    descricao: "A decisão depende de mais de um booleano ao mesmo tempo.",
    enunciado:
      "O portão pode estar aberto ou fechado, e há um guarda. Uma pergunta só não basta: junte perguntas com \"e\" e \"ou\".",
    dica: "Vire à esquerda e avance quando houver parede à frente e passagem à esquerda; recue quando houver inimigo à frente ou vida <= 2; no resto, avance.",
  },
];
