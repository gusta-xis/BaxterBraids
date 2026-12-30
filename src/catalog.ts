import { services, type Service } from "./data";

// O ID mantém a posição original, o tipo de preço e a referência do provador.
// Nunca copie textos ou preços antigos por cima de uma edição do painel.
const layout = new Map(services.map((item, index) => [item.id, { item, index }]));

export function presentCatalog<T extends Service>(rows: T[]): T[] {
  const rank = (row: T) => layout.get(row.id)?.index ?? services.length;
  return rows.map(row => {
    const original = layout.get(row.id)?.item;
    if (!original) return row;
    const samePhoto = original.image === row.image;
    return {
      ...row,
      curls: original.curls,
      startingAt: original.startingAt,
      cardFrame: samePhoto ? original.cardFrame : undefined,
      detailFrame: samePhoto ? original.detailFrame : undefined,
      mirrorDetail: samePhoto && original.mirrorDetail,
    };
  }).sort((a, b) => rank(a) - rank(b));
}

export function hasTryOnReference(row: Service) {
  return layout.get(row.id)?.item.image === row.image;
}
