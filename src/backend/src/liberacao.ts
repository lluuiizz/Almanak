import { BlocoNaoLiberado, mesmaAcao, type Expressao, type NoPrograma, type Valor } from "./arvore.js";
import type { Bloco, BlocoLiberado } from "./tipos.js";

export function exigirBlocosLiberados(programa: NoPrograma[], liberados: BlocoLiberado[]): NoPrograma[] {
  const exigir = (condicao: boolean): void => {
    if (!condicao) {
      throw new BlocoNaoLiberado();
    }
  };
  const tem = (tipo: BlocoLiberado["tipo"]): boolean => liberados.some((item) => item.tipo === tipo);

  const conferirValor = (valor: Valor): void => {
    switch (valor.tipo) {
      case "numero":
        return;
      case "valor":
        exigir(liberados.some((item) => item.tipo === "valor" && item.nome === valor.nome));
        return;
      case "soma":
        exigir(tem("soma"));
        conferirValor(valor.esquerda);
        conferirValor(valor.direita);
        return;
    }
  };

  const conferirPergunta = (expressao: Expressao): void => {
    switch (expressao.tipo) {
      case "sensor":
        exigir(liberados.some((item) => item.tipo === "sensor" && item.nome === expressao.nome));
        return;
      case "nao":
        exigir(tem("nao"));
        conferirPergunta(expressao.operando);
        return;
      case "e":
      case "ou":
        exigir(tem(expressao.tipo));
        conferirPergunta(expressao.esquerda);
        conferirPergunta(expressao.direita);
        return;
      case "comparacao":
        exigir(liberados.some((item) => item.tipo === "comparacao" && item.operador === expressao.operador));
        conferirValor(expressao.esquerda);
        conferirValor(expressao.direita);
        return;
      case "alforje_contem":
        exigir(tem("alforje_contem"));
        return;
      case "item_da_vez_e":
        exigir(false);
        return;
    }
  };

  const conferirLista = (nos: NoPrograma[]): void => {
    for (const no of nos) {
      conferirNo(no);
    }
  };

  const conferirNo = (no: NoPrograma): void => {
    switch (no.tipo) {
      case "se":
        exigir(tem("se"));
        exigir((no.senao === undefined && (no.senaoSe ?? []).length === 0) || tem("senao"));
        conferirPergunta(no.pergunta);
        conferirLista(no.entao);
        for (const ramo of no.senaoSe ?? []) {
          conferirPergunta(ramo.pergunta);
          conferirLista(ramo.entao);
        }
        conferirLista(no.senao ?? []);
        return;
      case "enquanto":
        exigir(tem("enquanto"));
        conferirPergunta(no.pergunta);
        conferirLista(no.corpo);
        return;
      case "repetir":
        exigir(tem("repetir"));
        conferirLista(no.corpo);
        return;
      case "rotina":
        exigir(tem("rotina"));
        conferirLista(no.corpo);
        return;
      case "chamar":
        exigir(tem("rotina"));
        return;
      case "para_cada":
      case "valor":
        exigir(false);
        return;
      default:
        exigir(liberados.some((item) => ehAcao(item) && mesmaAcaoLiberada(item, no)));
    }
  };

  conferirLista(programa);
  return programa;
}

function ehAcao(item: BlocoLiberado): item is Bloco {
  return ["mover", "virar", "avancar", "recuar", "atacar", "pegar", "usar", "equipar"].includes(item.tipo);
}

function mesmaAcaoLiberada(liberado: Bloco, usado: Bloco): boolean {
  if (liberado.tipo === "usar" || liberado.tipo === "equipar") {
    return liberado.tipo === usado.tipo;
  }
  return mesmaAcao(liberado, usado);
}
