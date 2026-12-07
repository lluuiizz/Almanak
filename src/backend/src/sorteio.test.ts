import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sortear } from "./sorteio.js";

const SEMENTES = Array.from({ length: 200 }, (_, indice) => indice + 1);

describe("sorteio por semente", () => {
  it("devolve sempre a mesma opção para a mesma semente", () => {
    for (const semente of SEMENTES) {
      assert.equal(sortear(["a", "b", "c"], semente), sortear(["a", "b", "c"], semente));
    }
  });

  it("alcança todas as opções ao variar a semente", () => {
    const sorteadas = new Set(SEMENTES.map((semente) => sortear([4, 7, 9], semente)));

    assert.deepEqual([...sorteadas].sort((a, b) => a - b), [4, 7, 9]);
  });

  it("recusa uma lista vazia de opções", () => {
    assert.throws(() => sortear([], 1));
  });
});
