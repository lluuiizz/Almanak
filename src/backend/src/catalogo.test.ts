import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FASES_COM_SORTEIO, IDS_DO_CATALOGO, faseDoCatalogo, montarCatalogo } from "./catalogo.js";
import type { BlocoLiberado, Fase } from "./tipos.js";

const SEMENTES = Array.from({ length: 50 }, (_, indice) => indice + 1);

const INTRODUZIDOS_EM: Record<string, string[]> = {
  "fase-1": ["mover:esquerda", "mover:direita", "mover:cima", "mover:baixo"],
  "fase-2": [],
  "fase-3": ["se", "sensor:parede_frente"],
  "fase-4": ["senao"],
  "fase-5": ["virar:esquerda", "virar:direita", "avancar", "enquanto", "nao"],
  "fase-6": ["atacar", "sensor:inimigo_frente", "sensor:destino"],
  "fase-7": ["repetir"],
  "fase-8": ["rotina"],
  "fase-9": ["pegar", "valor:vida", "valor:ataque", "valor:resistencia_porta", "comparacao:>="],
  "fase-10": ["usar", "alforje_contem"],
  "fase-11": ["valor:DANO_TALENTO", "soma", "sensor:armadilha_frente"],
  "fase-12": ["e", "ou", "comparacao:<=", "sensor:passagem_esquerda", "recuar"],
};

describe("catálogo das doze fases", () => {
  it("lista as fases de 1 a 12 em ordem", () => {
    assert.deepEqual(
      IDS_DO_CATALOGO,
      Array.from({ length: 12 }, (_, indice) => `fase-${indice + 1}`),
    );
    assert.deepEqual(
      montarCatalogo(1).map((fase) => fase.id),
      IDS_DO_CATALOGO,
    );
  });

  it("dá a cada fase um mapa completo, um início dentro dele, um destino, ainda que trancado, e a condição de vitória", () => {
    for (const fase of montarCatalogo(1)) {
      assert.equal(fase.casas.length, fase.largura * fase.altura, fase.id);
      assert.ok(dentro(fase, fase.inicio.posicao.x, fase.inicio.posicao.y), fase.id);
      assert.ok(fase.casas.some((casa) => casa.tipo === "destino" || casa.liberaDestino), fase.id);
      assert.ok(fase.inicio.vida > 0, fase.id);
      assert.ok(fase.limiteDePassos > 0, fase.id);
      assert.equal(fase.condicaoDeVitoria, "chegar_no_destino", fase.id);
    }
  });

  it("reproduz o mesmo catálogo para a mesma semente", () => {
    for (const semente of SEMENTES) {
      assert.deepEqual(montarCatalogo(semente), montarCatalogo(semente));
    }
  });

  it("sorteia o portão, o corredor, o guarda e a chave e mantém fixas as outras fases", () => {
    const variacoes = new Map(IDS_DO_CATALOGO.map((id) => [id, new Set<string>()]));
    for (const semente of SEMENTES) {
      for (const fase of montarCatalogo(semente)) {
        variacoes.get(fase.id)?.add(JSON.stringify(fase));
      }
    }

    const sorteadas = IDS_DO_CATALOGO.filter((id) => (variacoes.get(id)?.size ?? 0) > 1);
    assert.deepEqual(sorteadas, ["fase-4", "fase-5", "fase-6", "fase-10", "fase-12"]);
    assert.deepEqual([...FASES_COM_SORTEIO], sorteadas);
  });

  it("nunca tira um bloco já liberado e só introduz cada bloco na fase prevista", () => {
    let anteriores: string[] = [];
    for (const fase of montarCatalogo(1)) {
      const atuais = fase.blocosLiberados.map(chave);

      assert.deepEqual(atuais.slice(0, anteriores.length), anteriores, fase.id);
      assert.deepEqual(atuais.slice(anteriores.length), INTRODUZIDOS_EM[fase.id], fase.id);
      anteriores = atuais;
    }
  });

  it("entrega uma cópia, sem deixar o chamador alterar a fase do catálogo", () => {
    const fase = faseDoCatalogo("fase-9", 1);
    assert.ok(fase);
    fase.casas[0] = { tipo: "destino" };
    fase.inicio.vida = 99;

    assert.notDeepEqual(faseDoCatalogo("fase-9", 1)?.casas[0], { tipo: "destino" });
    assert.equal(faseDoCatalogo("fase-9", 1)?.inicio.vida, 5);
  });

  it("não encontra uma fase fora do catálogo", () => {
    assert.equal(faseDoCatalogo("fase-13", 1), null);
  });
});

function dentro(fase: Fase, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < fase.largura && y < fase.altura;
}

function chave(bloco: BlocoLiberado): string {
  switch (bloco.tipo) {
    case "mover":
      return `mover:${bloco.direcao}`;
    case "virar":
      return `virar:${bloco.sentido}`;
    case "sensor":
    case "valor":
      return `${bloco.tipo}:${bloco.nome}`;
    case "comparacao":
      return `comparacao:${bloco.operador}`;
    default:
      return bloco.tipo;
  }
}
