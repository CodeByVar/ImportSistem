// Ordenamiento inteligente para Reposición a Tienda:
// 1. Prioriza marcas en orden operativo de almacén: UYUSTOOLS -> TOTAL -> AQUASTRONG -> WALTEK -> KAMASA -> FERRAWYY -> WYYMET -> otras marcas (A-Z)
// 2. Dentro de cada marca, ordena alfabéticamente (A-Z con orden numérico natural: 1", 2", 3"... 10")
// 3. Las filas vacías siempre se quedan al final para no mover el cursor al escribir.

const BRAND_PRIORITY_RULES = [
  { key: 'UYUSTOOLS', rank: 0, match: (b) => b.includes('UYUS') },
  { key: 'TOTAL', rank: 1, match: (b) => b.includes('TOTAL') },
  { key: 'AQUASTRONG', rank: 2, match: (b) => b.includes('AQUA') },
  { key: 'WALTEK', rank: 3, match: (b) => b.includes('WALTEK') },
  { key: 'KAMASA', rank: 4, match: (b) => b.includes('KAMASA') },
  { key: 'FERRAWYY', rank: 5, match: (b) => b.includes('FERRAWYY') || b.includes('FERRA') },
  { key: 'WYYMET', rank: 6, match: (b) => b.includes('WYYMET') }
];

export function resolveItemBrand(item, productsById = null) {
  let raw = String(item?.brand || item?.product?.brand || '').trim();
  if (!raw && productsById && item?.product_id != null) {
    const prod = productsById.get(item.product_id);
    if (prod?.brand) raw = String(prod.brand).trim();
  }
  const upper = raw.toUpperCase();
  if (upper) return upper;

  const desc = String(item?.description || item?.name || item?.product?.name || '').toUpperCase();
  for (const rule of BRAND_PRIORITY_RULES) {
    if (rule.match(desc)) return rule.key;
  }
  return '';
}

export function getBrandPriorityRank(brandUpper) {
  if (!brandUpper) return 99;
  for (const rule of BRAND_PRIORITY_RULES) {
    if (rule.match(brandUpper)) return rule.rank;
  }
  return 50;
}

export function sortRestockItemsByBrand(items = [], products = []) {
  const productsById = new Map();
  for (const p of products || []) {
    if (p?.id != null) productsById.set(p.id, p);
  }

  return [...items].sort((a, b) => {
    const aEmpty = !a?.product_id && !String(a?.sku || '').trim() && !String(a?.description || a?.name || a?.product?.name || '').trim();
    const bEmpty = !b?.product_id && !String(b?.sku || '').trim() && !String(b?.description || b?.name || b?.product?.name || '').trim();
    if (aEmpty && bEmpty) return 0;
    if (aEmpty) return 1;
    if (bEmpty) return -1;

    const brandA = resolveItemBrand(a, productsById);
    const brandB = resolveItemBrand(b, productsById);
    const rankA = getBrandPriorityRank(brandA);
    const rankB = getBrandPriorityRank(brandB);

    if (rankA !== rankB) return rankA - rankB;
    if (brandA !== brandB) {
      return brandA.localeCompare(brandB, 'es', { sensitivity: 'base', numeric: true });
    }

    const nameA = String(a?.description || a?.name || a?.product?.name || '').trim();
    const nameB = String(b?.description || b?.name || b?.product?.name || '').trim();
    const nameCmp = nameA.localeCompare(nameB, 'es', { sensitivity: 'base', numeric: true });
    if (nameCmp !== 0) return nameCmp;

    const skuA = String(a?.sku || a?.product?.sku || '').trim();
    const skuB = String(b?.sku || b?.product?.sku || '').trim();
    return skuA.localeCompare(skuB, 'es', { sensitivity: 'base', numeric: true });
  });
}

export function getBrandBadgeStyle(brandUpper) {
  if (!brandUpper) {
    return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
  if (brandUpper.includes('UYUS')) {
    return 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40';
  }
  if (brandUpper.includes('TOTAL')) {
    return 'bg-cyan-100 text-cyan-900 border-cyan-300 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500/40';
  }
  if (brandUpper.includes('AQUA')) {
    return 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/40';
  }
  if (brandUpper.includes('WALTEK') || brandUpper.includes('KAMASA')) {
    return 'bg-violet-100 text-violet-900 border-violet-300 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-500/40';
  }
  return 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40';
}
