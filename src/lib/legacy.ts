/**
 * Until December 2026 the data model used Portuguese names, both in localStorage and in backup
 * files. This is the only place that knows them. The result still goes through validation when
 * it is restored.
 */

type LegacyObject = Record<string, unknown>;

const ENTRIES_KEY = "saldoteca:v1";
const TAGS_KEY = "saldoteca:etiquetas:v1";
const LIMITS_KEY = "saldoteca:limites:v1";
const CLOSINGS_KEY = "saldoteca:fechamentos:v1";

export const LEGACY_KEYS = [ENTRIES_KEY, TAGS_KEY, LIMITS_KEY, CLOSINGS_KEY];

const TYPES: Record<string, string> = {
  entrada: "income",
  gasto: "expense",
  investimento: "investment",
};
const CARRIED_OVER: Record<string, string> = { sobra: "surplus", falta: "shortfall" };

const isObject = (x: unknown): x is LegacyObject => typeof x === "object" && x !== null;
const objectsIn = (x: unknown) => (Array.isArray(x) ? x.filter(isObject) : []);

function convertEntry(entry: LegacyObject) {
  const { id, tipo, descricao, centavos, data, resgate, parcela } = entry;
  return {
    id,
    type: TYPES[String(tipo)],
    description: descricao,
    cents: centavos,
    date: data,
    ...(resgate === true && { withdrawal: true }),
    ...(isObject(parcela) && {
      installment: { purchaseId: parcela.compra, number: parcela.numero, total: parcela.total },
    }),
  };
}

export function convertLegacyData(saved: LegacyObject) {
  const tags = saved[TAGS_KEY];
  const closings = saved[CLOSINGS_KEY];
  return {
    entries: objectsIn(saved[ENTRIES_KEY]).map(convertEntry),
    // Undefined means "never customized", which restores the default tags.
    tags: isObject(tags)
      ? Object.fromEntries(Object.entries(TYPES).map(([from, to]) => [to, tags[from]]))
      : undefined,
    limits: objectsIn(saved[LIMITS_KEY]).map(({ nome, centavos }) => ({
      name: nome,
      cents: centavos,
    })),
    closings: isObject(closings)
      ? Object.fromEntries(
          Object.entries(closings).map(([month, value]) => [month, CARRIED_OVER[String(value)]]),
        )
      : {},
  };
}

/** Returns null if the file is already in the current format. */
export function convertLegacyBackup(file: LegacyObject) {
  if (!isObject(file.dados)) return null;
  return { createdAt: file.criadaEm as string, data: convertLegacyData(file.dados) };
}
