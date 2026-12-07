export {
  executarFase1,
  tentativaDaFase1,
  abrirTentativa,
  concluirFase,
  escolherTalento,
  progressoInicial,
  BLOCOS_DA_FASE_1,
  FASE_1,
} from "./fase1.js";
export {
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
export { IDS_DO_CATALOGO, faseDoCatalogo, montarCatalogo } from "./catalogo.js";
export { executar } from "./motor.js";
export type {
  Bloco,
  BlocoLiberado,
  Evento,
  Fase,
  NomeSensorCatalogo,
  Progresso,
  Resultado,
  Tentativa,
  Veredito,
} from "./tipos.js";
