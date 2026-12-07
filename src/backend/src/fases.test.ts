import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BlocoNaoLiberado, validarPrograma, type Expressao, type NoPrograma } from "./arvore.js";
import { abrirTentativa } from "./fase1.js";
import {
  FASE_2,
  FASE_3,
  FASE_7,
  FASE_8,
  FASE_9,
  FASE_11,
  criarFase4,
  criarFase5,
  criarFase6,
  criarFase10,
  criarFase12,
} from "./fases.js";
import { executar } from "./motor.js";
import { OLHAR_ATENTO, PULSO_FIRME } from "./talentos.js";
import type { Bloco, Casa, Fase } from "./tipos.js";

const direita: Bloco = { tipo: "mover", direcao: "direita" };
const baixo: Bloco = { tipo: "mover", direcao: "baixo" };
const SEMENTES = Array.from({ length: 50 }, (_, indice) => indice + 1);

describe("fase 2, a curva", () => {
  it("desenha quatro passos à direita a partir de P e a descida até o destino", () => {
    assert.deepEqual(desenhar(FASE_2), ["P....", "####.", "####D"]);
  });

  it("vence com quatro movimentos à direita e dois para baixo", () => {
    const resultado = jogar(FASE_2, [direita, direita, direita, direita, baixo, baixo]);

    assert.equal(resultado.veredito, "vitoria");
    assert.deepEqual(resultado.personagem.posicao, { x: 4, y: 2 });
  });

  it("encerra na borda ao descer antes de completar a linha e preserva o programa", () => {
    const programa = [direita, direita, baixo, direita, direita, baixo];
    const resultado = jogar(FASE_2, programa);

    assert.equal(resultado.veredito, "parede");
    assert.deepEqual(resultado.personagem.posicao, FASE_2.inicio.posicao);
    assert.deepEqual(resultado.programa, programa);
  });

  it("oferece só os quatro movimentos, sem bloco de decisão", () => {
    assert.deepEqual(
      FASE_2.blocosLiberados.map((item) => item.tipo),
      ["mover", "mover", "mover", "mover"],
    );
  });
});

describe("fase 3, o muro", () => {
  it("põe a parede no terceiro passo à direita e o destino no desvio de baixo", () => {
    assert.deepEqual(desenhar(FASE_3), ["P..###", "##...D"]);
  });

  it("libera os movimentos, o sensor de parede e o bloco se", () => {
    assert.deepEqual(FASE_3.blocosLiberados, [
      { tipo: "mover", direcao: "esquerda" },
      { tipo: "mover", direcao: "direita" },
      { tipo: "mover", direcao: "cima" },
      { tipo: "mover", direcao: "baixo" },
      { tipo: "se" },
      { tipo: "sensor", nome: "parede_frente" },
    ]);
  });

  it("vence com a solução do README, a condicional em volta do desvio", () => {
    const resultado = jogar(FASE_3, [
      direita,
      direita,
      {
        tipo: "se",
        pergunta: { tipo: "sensor", nome: "parede_frente" },
        entao: [baixo, direita, direita, direita],
      },
    ]);

    assert.equal(resultado.veredito, "vitoria");
    assert.deepEqual(resultado.personagem.posicao, { x: 5, y: 1 });
  });

  it("encerra no muro com três movimentos à direita sem pergunta", () => {
    const resultado = jogar(FASE_3, [direita, direita, direita]);

    assert.equal(resultado.veredito, "parede");
    assert.deepEqual(resultado.eventos.at(-1)?.personagem.posicao, { x: 2, y: 0 });
  });
});

describe("fase 4, o portão", () => {
  const programa: NoPrograma[] = [
    direita,
    direita,
    {
      tipo: "se",
      pergunta: { tipo: "sensor", nome: "parede_frente" },
      entao: [baixo, direita, direita, direita],
      senao: [direita, direita],
    },
  ];

  it("sorteia o portão aberto ou fechado e repete o desenho para a mesma semente", () => {
    const desenhos = new Set(SEMENTES.map((semente) => desenhar(criarFase4(semente)).join("/")));

    assert.deepEqual([...desenhos].sort(), ["P..GD#/##...D", "P..gD#/##...D"]);
    for (const semente of SEMENTES) {
      assert.deepEqual(criarFase4(semente), criarFase4(semente));
    }
  });

  it("acrescenta o senão aos blocos da fase 3", () => {
    assert.deepEqual(criarFase4(1).blocosLiberados, [...FASE_3.blocosLiberados, { tipo: "senao" }]);
  });

  it("vence pelo desvio com o portão fechado e pela reta com o portão aberto", () => {
    const fechado = jogar(faseComPortao(false), programa);
    const aberto = jogar(faseComPortao(true), programa);

    assert.equal(fechado.veredito, "vitoria");
    assert.deepEqual(fechado.personagem.posicao, { x: 5, y: 1 });
    assert.equal(aberto.veredito, "vitoria");
    assert.deepEqual(aberto.personagem.posicao, { x: 4, y: 0 });
  });

  it("resolve só uma das versões com a solução da fase 3, sem o senão", () => {
    const semSenao: NoPrograma[] = [
      direita,
      direita,
      { tipo: "se", pergunta: { tipo: "sensor", nome: "parede_frente" }, entao: [baixo, direita, direita, direita] },
    ];

    assert.equal(jogar(faseComPortao(false), semSenao).veredito, "vitoria");
    assert.equal(jogar(faseComPortao(true), semSenao).veredito, "sem_vitoria");
  });

  it("trata o portão fechado como parede ao andar contra ele", () => {
    const resultado = jogar(faseComPortao(false), [direita, direita, direita]);

    assert.equal(resultado.veredito, "parede");
  });
});

describe("fase 5, o corredor cego", () => {
  const avancar: Bloco = { tipo: "avancar" };
  const virarDireita: Bloco = { tipo: "virar", sentido: "direita" };
  const programa: NoPrograma[] = [
    { tipo: "enquanto", pergunta: { tipo: "nao", operando: { tipo: "sensor", nome: "parede_frente" } }, corpo: [avancar] },
    virarDireita,
    avancar,
  ];

  it("sorteia um corredor de 4, 7 ou 9 passos terminando em parede, com o destino após a curva", () => {
    const comprimentos = new Set(SEMENTES.map((semente) => criarFase5(semente).largura - 2));

    assert.deepEqual([...comprimentos].sort((a, b) => a - b), [4, 7, 9]);
    assert.deepEqual(desenhar(faseDoCorredor(4)), ["P....#", "####D#"]);
  });

  it("repete o mesmo corredor para a mesma semente e cobre o mapa de neblina", () => {
    for (const semente of SEMENTES) {
      assert.deepEqual(criarFase5(semente), criarFase5(semente));
      assert.equal(criarFase5(semente).temNeblina, true);
    }
  });

  it("libera o enquanto, o não, o avançar e os giros", () => {
    assert.deepEqual(criarFase5(1).blocosLiberados, [
      ...criarFase4(1).blocosLiberados,
      { tipo: "virar", sentido: "esquerda" },
      { tipo: "virar", sentido: "direita" },
      { tipo: "avancar" },
      { tipo: "enquanto" },
      { tipo: "nao" },
    ]);
  });

  it("vence com a solução do README em qualquer comprimento", () => {
    for (const comprimento of [4, 7, 9]) {
      const resultado = jogar(faseDoCorredor(comprimento), programa);

      assert.equal(resultado.veredito, "vitoria");
      assert.deepEqual(resultado.personagem.posicao, { x: comprimento, y: 1 });
    }
  });

  it("falha ao contar os passos na mão quando o corredor muda", () => {
    const contado = [avancar, avancar, avancar, avancar, virarDireita, avancar];

    assert.equal(jogar(faseDoCorredor(4), contado).veredito, "vitoria");
    assert.equal(jogar(faseDoCorredor(7), contado).veredito, "parede");
  });

  it("encerra no limite de passos com o aviso quando a condição nunca fica falsa", () => {
    const resultado = jogar(faseDoCorredor(4), [
      { tipo: "enquanto", pergunta: { tipo: "nao", operando: { tipo: "sensor", nome: "destino" } }, corpo: [virarDireita] },
    ]);

    assert.equal(resultado.veredito, "limite_de_passos");
    assert.equal(resultado.aviso, "repeticao_sem_fim");
  });
});

describe("fase 6, a patrulha", () => {
  const avancar: Bloco = { tipo: "avancar" };
  const naoChegou = { tipo: "nao", operando: { tipo: "sensor", nome: "destino" } } as const;
  const programa: NoPrograma[] = [
    {
      tipo: "enquanto",
      pergunta: naoChegou,
      corpo: [
        {
          tipo: "se",
          pergunta: { tipo: "sensor", nome: "inimigo_frente" },
          entao: [{ tipo: "atacar" }],
          senaoSe: [
            { pergunta: { tipo: "sensor", nome: "parede_frente" }, entao: [{ tipo: "virar", sentido: "esquerda" }] },
          ],
          senao: [avancar],
        },
      ],
    },
  ];

  it("sorteia o guarda numa casa livre do corredor, nunca no início nem no destino", () => {
    const desenhos = new Set(SEMENTES.map((semente) => desenhar(criarFase6(semente))[0]));

    assert.deepEqual([...desenhos].sort(), ["P..ID", "P.I.D", "PI..D"]);
    for (const semente of SEMENTES) {
      assert.deepEqual(criarFase6(semente), criarFase6(semente));
    }
  });

  it("libera o atacar e os sensores de inimigo e de destino", () => {
    assert.deepEqual(criarFase6(1).blocosLiberados, [
      ...criarFase5(1).blocosLiberados,
      { tipo: "atacar" },
      { tipo: "sensor", nome: "inimigo_frente" },
      { tipo: "sensor", nome: "destino" },
    ]);
  });

  it("vence com o se dentro do enquanto em qualquer casa do guarda", () => {
    for (const fase of fasesDistintas(criarFase6)) {
      const resultado = jogar(fase, programa);

      assert.equal(resultado.veredito, "vitoria");
      assert.deepEqual(resultado.personagem.posicao, { x: 4, y: 0 });
    }
  });

  it("encerra contra o guarda ao só avançar", () => {
    for (const fase of fasesDistintas(criarFase6)) {
      const resultado = jogar(fase, [{ tipo: "enquanto", pergunta: naoChegou, corpo: [avancar] }]);

      assert.equal(resultado.veredito, "inimigo");
    }
  });
});

describe("fase 7, a escada", () => {
  const cima: Bloco = { tipo: "mover", direcao: "cima" };
  const degrau = [direita, direita, cima];

  it("desenha o motivo de dois passos à direita e um para cima, três vezes", () => {
    assert.deepEqual(desenhar(FASE_7), ["######D", "####...", "##...##", "P..####"]);
  });

  it("libera o repetir", () => {
    assert.deepEqual(FASE_7.blocosLiberados, [...criarFase6(1).blocosLiberados, { tipo: "repetir" }]);
  });

  it("vence repetindo três vezes o degrau", () => {
    const resultado = jogar(FASE_7, [{ tipo: "repetir", vezes: 3, corpo: degrau }]);

    assert.equal(resultado.veredito, "vitoria");
    assert.deepEqual(resultado.personagem.posicao, { x: 6, y: 0 });
  });

  it("também conclui com enquanto não chegou ao destino", () => {
    const resultado = jogar(FASE_7, [
      { tipo: "enquanto", pergunta: { tipo: "nao", operando: { tipo: "sensor", nome: "destino" } }, corpo: degrau },
    ]);

    assert.equal(resultado.veredito, "vitoria");
  });

  it("bate na parede com avançar depois de subir, porque o olhar passa a ser o norte", () => {
    const avancar: Bloco = { tipo: "avancar" };
    const resultado = jogar(FASE_7, [{ tipo: "repetir", vezes: 3, corpo: [avancar, avancar, cima] }]);

    assert.equal(resultado.veredito, "parede");
  });
});

describe("fase 8, três alcovas", () => {
  const avancar: Bloco = { tipo: "avancar" };
  const esquerda: Bloco = { tipo: "virar", sentido: "esquerda" };
  const direitaGiro: Bloco = { tipo: "virar", sentido: "direita" };
  const contornar: NoPrograma = {
    tipo: "rotina",
    nome: "contornar",
    corpo: [esquerda, avancar, direitaGiro, avancar, avancar, direitaGiro, avancar, esquerda],
  };
  const chamarContornar: NoPrograma = { tipo: "chamar", nome: "contornar" };

  it("desenha três nichos no corredor e a passagem por cima", () => {
    assert.deepEqual(desenhar(FASE_8), [".......", "P#.#.#D"]);
  });

  it("libera as rotinas", () => {
    assert.deepEqual(FASE_8.blocosLiberados, [...FASE_7.blocosLiberados, { tipo: "rotina" }]);
  });

  it("vence chamando a rotina contornar três vezes", () => {
    const resultado = jogar(FASE_8, [contornar, { tipo: "repetir", vezes: 3, corpo: [chamarContornar] }]);

    assert.equal(resultado.veredito, "vitoria");
    assert.deepEqual(resultado.personagem.posicao, { x: 6, y: 1 });
    assert.equal(resultado.eventos.filter((evento) => evento.tipo === "chamada").length, 3);
  });

  it("para antes do destino ao chamar a rotina só duas vezes", () => {
    const resultado = jogar(FASE_8, [contornar, { tipo: "repetir", vezes: 2, corpo: [chamarContornar] }]);

    assert.equal(resultado.veredito, "sem_vitoria");
    assert.deepEqual(resultado.personagem.posicao, { x: 4, y: 1 });
  });
});

describe("fase 9, a porta lacrada", () => {
  const cima: Bloco = { tipo: "mover", direcao: "cima" };
  const solucao: NoPrograma[] = [
    direita,
    direita,
    direita,
    {
      tipo: "se",
      pergunta: {
        tipo: "comparacao",
        operador: ">=",
        esquerda: { tipo: "valor", nome: "ataque" },
        direita: { tipo: "valor", nome: "resistencia_porta" },
      },
      entao: [{ tipo: "atacar" }],
      senao: [cima, { tipo: "pegar" }],
    },
    direita,
    { tipo: "atacar" },
    { tipo: "avancar" },
  ];

  it("desenha o baú da espada em cima, a porta que tranca o destino e os espinhos no desvio", () => {
    assert.deepEqual(desenhar(FASE_9), ["###i.T", "P...##", "#S####"]);
    assert.deepEqual(casaEm(FASE_9, 3, 0), { tipo: "item", conteudo: "espada" });
    assert.deepEqual(casaEm(FASE_9, 5, 0), { tipo: "porta", resistencia: 3, liberaDestino: true });
    assert.deepEqual(casaEm(FASE_9, 1, 2), { tipo: "espinhos", dano: 2 });
  });

  it("começa com vida 5 e ataque 1", () => {
    assert.equal(FASE_9.inicio.vida, 5);
    assert.equal(FASE_9.inicio.ataque, 1);
  });

  it("libera pegar, os valores vida, ataque e resistência da porta e a comparação maior ou igual", () => {
    assert.deepEqual(FASE_9.blocosLiberados, [
      ...FASE_8.blocosLiberados,
      { tipo: "pegar" },
      { tipo: "valor", nome: "vida" },
      { tipo: "valor", nome: "ataque" },
      { tipo: "valor", nome: "resistencia_porta" },
      { tipo: "comparacao", operador: ">=" },
    ]);
  });

  it("vence pegando a espada no senão, abrindo a porta e entrando no destino", () => {
    const resultado = jogar(FASE_9, solucao);

    assert.equal(resultado.veredito, "vitoria");
    assert.deepEqual(resultado.personagem.posicao, { x: 5, y: 0 });
    assert.equal(resultado.personagem.ataque, 3);
  });

  it("não abre a porta sem a espada e encerra contra ela", () => {
    const resultado = jogar(FASE_9, [direita, direita, direita, cima, direita, { tipo: "atacar" }, { tipo: "avancar" }]);

    assert.equal(resultado.veredito, "parede");
  });

  it("tira 2 de vida ao pisar nos espinhos", () => {
    const resultado = jogar(FASE_9, [direita, baixo]);

    assert.equal(resultado.eventos.at(-1)?.personagem.vida, 3);
  });
});

describe("fase 10, o alforje", () => {
  const avancar: Bloco = { tipo: "avancar" };
  const naoChegou = { tipo: "nao", operando: { tipo: "sensor", nome: "destino" } } as const;
  const solucao: NoPrograma[] = [
    {
      tipo: "enquanto",
      pergunta: naoChegou,
      corpo: [
        {
          tipo: "se",
          pergunta: { tipo: "alforje_contem", item: "chave" },
          entao: [{ tipo: "usar", item: "chave" }, avancar],
          senao: [avancar, { tipo: "pegar" }],
        },
      ],
    },
  ];

  it("sorteia o espaço da chave e completa a fileira com tocha, pedra e poção", () => {
    const fileiras = new Set(SEMENTES.map((semente) => itensDoCorredor(criarFase10(semente)).join(",")));

    assert.deepEqual([...fileiras].sort(), [
      "chave,tocha,pedra,pocao",
      "tocha,chave,pedra,pocao",
      "tocha,pedra,chave,pocao",
      "tocha,pedra,pocao,chave",
    ]);
    for (const semente of SEMENTES) {
      assert.deepEqual(criarFase10(semente), criarFase10(semente));
    }
  });

  it("põe a porta trancada entre a fileira e o destino e dá um alforje de quatro espaços", () => {
    const fase = criarFase10(1);

    assert.deepEqual(desenhar(fase), ["PiiiiTD"]);
    assert.equal(casaEm(fase, 5, 0).tipo, "porta");
    assert.deepEqual(fase.inicio.alforje, []);
    assert.equal(fase.inicio.capacidadeDoAlforje, 4);
  });

  it("libera usar e a pergunta sobre o alforje", () => {
    assert.deepEqual(criarFase10(1).blocosLiberados, [
      ...FASE_9.blocosLiberados,
      { tipo: "usar" },
      { tipo: "alforje_contem" },
    ]);
  });

  it("vence com a solução do README em qualquer espaço da chave", () => {
    for (const fase of fasesDistintasPorItens()) {
      const resultado = jogar(fase, solucao);

      assert.equal(resultado.veredito, "vitoria");
      assert.equal(resultado.personagem.alforje.includes("chave"), false);
    }
  });

  it("não atravessa a porta sem usar a chave", () => {
    const semChave: NoPrograma[] = [{ tipo: "enquanto", pergunta: naoChegou, corpo: [avancar, { tipo: "pegar" }] }];
    const resultado = jogar(criarFase10(1), semChave);

    assert.equal(resultado.veredito, "parede");
  });
});

describe("fase 11, o talento", () => {
  const avancar: Bloco = { tipo: "avancar" };
  const atacar: Bloco = { tipo: "atacar" };
  const naoChegou = { tipo: "nao", operando: { tipo: "sensor", nome: "destino" } } as const;
  const comOlharAtento: NoPrograma[] = [
    {
      tipo: "enquanto",
      pergunta: naoChegou,
      corpo: [
        {
          tipo: "se",
          pergunta: { tipo: "sensor", nome: "armadilha_frente" },
          entao: [{ tipo: "virar", sentido: "esquerda" }, avancar, { tipo: "virar", sentido: "direita" }],
          senaoSe: [{ pergunta: { tipo: "sensor", nome: "inimigo_frente" }, entao: [atacar] }],
          senao: [avancar],
        },
      ],
    },
  ];
  const comPulsoFirme: NoPrograma[] = [
    baixo,
    { tipo: "virar", sentido: "esquerda" },
    {
      tipo: "enquanto",
      pergunta: naoChegou,
      corpo: [{ tipo: "se", pergunta: { tipo: "sensor", nome: "inimigo_frente" }, entao: [atacar], senao: [avancar] }],
    },
  ];

  it("desenha a armadilha no caminho de cima e o guardião no de baixo", () => {
    assert.deepEqual(desenhar(FASE_11), ["#...D", "P.A##", "..I.D"]);
    assert.deepEqual(casaEm(FASE_11, 2, 2), { tipo: "inimigo", resistencia: 2, dano: 1 });
    assert.equal(FASE_11.inicio.vida, 1);
  });

  it("libera a constante do talento, a soma e o sensor de armadilha", () => {
    assert.deepEqual(FASE_11.blocosLiberados, [
      ...criarFase10(1).blocosLiberados,
      { tipo: "valor", nome: "DANO_TALENTO" },
      { tipo: "soma" },
      { tipo: "sensor", nome: "armadilha_frente" },
    ]);
  });

  it("vence com olhar atento desviando da armadilha", () => {
    const resultado = jogarComTalento(FASE_11, comOlharAtento, OLHAR_ATENTO);

    assert.equal(resultado.veredito, "vitoria");
    assert.deepEqual(resultado.personagem.posicao, { x: 4, y: 0 });
  });

  it("vence com pulso firme derrubando o guardião num golpe", () => {
    const resultado = jogarComTalento(FASE_11, comPulsoFirme, PULSO_FIRME);

    assert.equal(resultado.veredito, "vitoria");
    assert.deepEqual(resultado.personagem.posicao, { x: 4, y: 2 });
  });

  it("perde a vida no revide do guardião sem o pulso firme", () => {
    assert.equal(jogarComTalento(FASE_11, comPulsoFirme, OLHAR_ATENTO).veredito, "vida_zerada");
  });

  it("recusa o sensor de armadilha sem o olhar atento", () => {
    assert.throws(() => jogarComTalento(FASE_11, comOlharAtento, PULSO_FIRME), BlocoNaoLiberado);
  });

  it("perde a vida ao pisar na armadilha", () => {
    const resultado = jogarComTalento(FASE_11, [{ tipo: "enquanto", pergunta: naoChegou, corpo: [avancar] }], null);

    assert.equal(resultado.veredito, "vida_zerada");
  });
});

describe("fase 12, a encruzilhada", () => {
  const avancar: Bloco = { tipo: "avancar" };
  const recuar: Bloco = { tipo: "recuar" };
  const virarEsquerda: Bloco = { tipo: "virar", sentido: "esquerda" };
  const sensor = (nome: "parede_frente" | "inimigo_frente" | "passagem_esquerda"): Expressao => ({ tipo: "sensor", nome });
  const enquantoNaoChegou = (corpo: NoPrograma[]): NoPrograma[] => [
    { tipo: "enquanto", pergunta: { tipo: "nao", operando: { tipo: "sensor", nome: "destino" } }, corpo },
  ];
  const solucao = enquantoNaoChegou([
    {
      tipo: "se",
      pergunta: { tipo: "e", esquerda: sensor("parede_frente"), direita: sensor("passagem_esquerda") },
      entao: [virarEsquerda, avancar],
      senaoSe: [
        {
          pergunta: {
            tipo: "ou",
            esquerda: sensor("inimigo_frente"),
            direita: {
              tipo: "comparacao",
              operador: "<=",
              esquerda: { tipo: "valor", nome: "vida" },
              direita: { tipo: "numero", valor: 2 },
            },
          },
          entao: [recuar],
        },
      ],
      senao: [avancar],
    },
  ]);

  it("sorteia a parede móvel entre o início e o guarda", () => {
    const desenhos = new Set(SEMENTES.map((semente) => desenhar(criarFase12(semente)).join("/")));

    assert.deepEqual([...desenhos].sort(), ["..##/.PGI/D.##", "..##/.PgI/D.##"]);
    for (const semente of SEMENTES) {
      assert.deepEqual(criarFase12(semente), criarFase12(semente));
    }
    assert.equal(criarFase12(1).inicio.vida, 3);
  });

  it("libera e, ou, menor ou igual, o sensor de passagem à esquerda e o recuar", () => {
    assert.deepEqual(criarFase12(1).blocosLiberados, [
      ...FASE_11.blocosLiberados,
      { tipo: "e" },
      { tipo: "ou" },
      { tipo: "comparacao", operador: "<=" },
      { tipo: "sensor", nome: "passagem_esquerda" },
      { tipo: "recuar" },
    ]);
  });

  it("vence com a condição composta do README com a parede móvel aberta ou fechada", () => {
    for (const aberta of [true, false]) {
      assert.equal(jogar(faseDaEncruzilhada(aberta), solucao).veredito, "vitoria");
    }
  });

  it("perde contra o guarda perguntando só pela parede", () => {
    const soParede = enquantoNaoChegou([
      { tipo: "se", pergunta: sensor("parede_frente"), entao: [virarEsquerda, avancar], senao: [avancar] },
    ]);

    assert.equal(jogar(faseDaEncruzilhada(false), soParede).veredito, "vitoria");
    assert.equal(jogar(faseDaEncruzilhada(true), soParede).veredito, "inimigo");
  });

  it("perde contra a parede móvel perguntando só pelo inimigo", () => {
    const soInimigo = enquantoNaoChegou([
      { tipo: "se", pergunta: sensor("inimigo_frente"), entao: [recuar], senao: [avancar] },
    ]);

    assert.equal(jogar(faseDaEncruzilhada(false), soInimigo).veredito, "parede");
  });

  it("recua dando meia-volta e andando uma casa", () => {
    const resultado = jogar(faseDaEncruzilhada(true), [avancar, recuar]);

    assert.deepEqual(resultado.personagem.posicao, { x: 1, y: 1 });
    assert.equal(resultado.personagem.olhar, "oeste");
  });

  it("aceita o recuar na árvore do programa", () => {
    assert.deepEqual(validarPrograma([{ tipo: "recuar" }]), [{ tipo: "recuar" }]);
  });
});

function faseDaEncruzilhada(aberta: boolean): Fase {
  const semente = SEMENTES.find((valor) => casaDoPortao(criarFase12(valor)).aberto === aberta);
  assert.ok(semente !== undefined);
  return criarFase12(semente);
}

function jogarComTalento(fase: Fase, programa: NoPrograma[], talento: string | null) {
  return executar(abrirTentativa(fase, programa, 1, talento));
}

function fasesDistintasPorItens(): Fase[] {
  const porFileira = new Map<string, Fase>();
  for (const semente of SEMENTES) {
    const fase = criarFase10(semente);
    porFileira.set(itensDoCorredor(fase).join(","), fase);
  }
  return [...porFileira.values()];
}

function itensDoCorredor(fase: Fase): string[] {
  return fase.casas.filter((casa) => casa.tipo === "item").map((casa) => casa.conteudo ?? "");
}

function casaEm(fase: Fase, x: number, y: number): Casa {
  return fase.casas[y * fase.largura + x];
}

function fasesDistintas(criar: (semente: number) => Fase): Fase[] {
  const porDesenho = new Map<string, Fase>();
  for (const semente of SEMENTES) {
    const fase = criar(semente);
    porDesenho.set(desenhar(fase).join("/"), fase);
  }
  return [...porDesenho.values()];
}

function faseDoCorredor(comprimento: number): Fase {
  const semente = SEMENTES.find((valor) => criarFase5(valor).largura - 2 === comprimento);
  assert.ok(semente !== undefined);
  return criarFase5(semente);
}

function faseComPortao(aberto: boolean): Fase {
  const semente = SEMENTES.find((valor) => casaDoPortao(criarFase4(valor)).aberto === aberto);
  assert.ok(semente !== undefined);
  return criarFase4(semente);
}

function casaDoPortao(fase: Fase): Casa {
  const casa = fase.casas.find((item) => item.tipo === "portao");
  assert.ok(casa);
  return casa;
}

function jogar(fase: Fase, programa: NoPrograma[]) {
  return executar(abrirTentativa(fase, programa, 1));
}

function desenhar(fase: Fase): string[] {
  const linhas: string[] = [];
  for (let y = 0; y < fase.altura; y += 1) {
    let linha = "";
    for (let x = 0; x < fase.largura; x += 1) {
      const casa = fase.casas[y * fase.largura + x];
      const inicio = fase.inicio.posicao.x === x && fase.inicio.posicao.y === y;
      linha += inicio ? "P" : simbolo(casa);
    }
    linhas.push(linha);
  }
  return linhas;
}

function simbolo(casa: Casa): string {
  switch (casa.tipo) {
    case "parede":
      return "#";
    case "destino":
      return "D";
    case "portao":
      return casa.aberto ? "g" : "G";
    case "inimigo":
      return "I";
    case "item":
      return "i";
    case "porta":
      return "T";
    case "espinhos":
      return "S";
    case "armadilha":
      return "A";
    default:
      return ".";
  }
}
