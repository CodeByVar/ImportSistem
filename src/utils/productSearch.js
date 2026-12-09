// ============================================================================
// SISCONTROL — Buscador Inteligente de Productos (Código Primero + Abreviaturas)
// Prioridad estricta:
//   1. Coincidencia EXACTA de código SKU (ej. "DEM1X6" o "dem 1x6")
//   2. Código SKU EMPIEZA CON la búsqueda (ej. "DEM" -> DEM1X6, DEM4X6... ANTES que DEMOLEDOR)
//   3. Primer término coincide con inicio de SKU + resto coincide en SKU/Nombre (ej. "DEM 6")
//   4. Código SKU CONTIENE la búsqueda (ej. "1502" -> TAKTMT1502)
//   5. Nombre del producto EMPIEZA CON la búsqueda (ej. "DEMOLEDOR")
//   6. Palabras, abreviaturas y sinónimos de ferretería en Nombre / Marca / Categoría / Bodega
// ============================================================================

const HARDWARE_ABBREVIATIONS = {
  dest: ['destornillador', 'desarmador'],
  desarm: ['destornillador', 'desarmador'],
  destorn: ['destornillador', 'desarmador'],
  alic: ['alicate', 'pinza'],
  pinz: ['pinza', 'alicate'],
  tal: ['taladro', 'rotomartillo'],
  tala: ['taladro', 'rotomartillo'],
  amol: ['amoladora', 'esmeril', 'esmeriladora'],
  esmer: ['esmeril', 'esmeriladora', 'amoladora'],
  demo: ['demoledor', 'rotomartillo'],
  mart: ['martillo', 'combo', 'mazo'],
  llav: ['llave', 'llaves'],
  mix: ['mixta', 'mixto', 'combinada'],
  comb: ['combinada', 'mixta', 'combo'],
  dado: ['dado', 'dados', 'tubo', 'copa'],
  broc: ['broca', 'mecha'],
  mech: ['mecha', 'broca'],
  disc: ['disco', 'discos'],
  sierr: ['sierra', 'serrucho', 'caladora'],
  serr: ['serrucho', 'sierra'],
  cand: ['candado', 'candados'],
  cint: ['cinta', 'flexometro', 'wincha'],
  flex: ['flexometro', 'wincha', 'cinta'],
  winch: ['wincha', 'flexometro', 'cinta'],
  mang: ['manguera'],
  pint: ['pintura', 'brocha', 'rodillo', 'pistola'],
  broch: ['brocha', 'pincel'],
  sold: ['soldadora', 'soldar', 'electrodo', 'cautin'],
  comp: ['compresor', 'compresora'],
  guant: ['guante', 'guantes'],
  cort: ['corta', 'cortador', 'cortadora', 'tijera'],
  prens: ['prensa', 'sargento'],
  niv: ['nivel'],
  alarg: ['alargador', 'extension'],
  ext: ['extension', 'alargador'],
  calib: ['calibrador', 'pie de rey'],
  jgo: ['juego', 'set', 'kit'],
  set: ['set', 'juego', 'kit'],
  kit: ['kit', 'set', 'juego'],
  pzs: ['pzs', 'pcs', 'piezas', 'pz'],
  pcs: ['pcs', 'pzs', 'piezas', 'pz'],
  elec: ['electrico', 'electrica', 'inalambrico'],
  inal: ['inalambrico', 'inalambrica', 'bateria'],
  bat: ['bateria', 'inalambrico'],
  univ: ['universal'],
  pt: ['punta'],
  pulg: ['pulgada', '"', "''"],
  uyus: ['uyustools', 'uyus'],
  dong: ['dongcheng'],
  tot: ['total']
};

export function normalizeSearchText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/×/g, 'x')
    .replace(/\s+/g, ' ')
    .trim();
}

export function compactCode(str) {
  return normalizeSearchText(str).replace(/[^a-z0-9]/g, '');
}

function getTokenVariants(token) {
  const clean = normalizeSearchText(token);
  if (!clean) return [];
  const variants = new Set([clean]);
  if (HARDWARE_ABBREVIATIONS[clean]) {
    for (const v of HARDWARE_ABBREVIATIONS[clean]) variants.add(v);
  }
  // También soportar abreviaturas truncadas de 3+ letras (ej. "destor" -> destornillador)
  if (clean.length >= 3) {
    for (const [abbr, list] of Object.entries(HARDWARE_ABBREVIATIONS)) {
      if (abbr.length >= 3 && (clean.startsWith(abbr) || abbr.startsWith(clean))) {
        for (const v of list) {
          if (v.startsWith(clean) || clean.startsWith(abbr)) {
            variants.add(v);
          }
        }
      }
    }
  }
  return Array.from(variants);
}

const normalizedProductCache = new WeakMap();

function getNormalizedFields(product, skuField, nameField) {
  if (product && typeof product === 'object' && skuField === 'sku' && nameField === 'name') {
    const cached = normalizedProductCache.get(product);
    if (cached && cached._sku === product.sku && cached._name === product.name) {
      return cached;
    }
    const skuRaw = product.sku ?? product.product_code ?? '';
    const nameRaw = product.name ?? product.product_name ?? product.description ?? '';
    const brandRaw = product.brand ?? '';
    const catRaw = product.category ?? '';
    const whRaw = product.warehouse ?? '';
    const policyRaw = product.customs_policy ?? '';
    const yearRaw = product.entry_year ?? '';

    const skuNorm = normalizeSearchText(skuRaw);
    const skuCompact = compactCode(skuRaw);
    const nameNorm = normalizeSearchText(nameRaw);
    const nameCompact = compactCode(nameRaw);
    const brandNorm = normalizeSearchText(brandRaw);
    const extraNorm = normalizeSearchText(`${brandRaw} ${catRaw} ${whRaw} ${policyRaw} ${yearRaw}`);
    const entry = {
      _sku: product.sku,
      _name: product.name,
      skuNorm,
      skuCompact,
      nameNorm,
      nameCompact,
      nameWords: nameNorm.split(/[\s/\-(),.'"]+/).filter(Boolean),
      brandNorm,
      extraNorm,
      fullNorm: `${skuNorm} ${nameNorm} ${extraNorm}`
    };
    normalizedProductCache.set(product, entry);
    return entry;
  }

  const skuRaw = product?.[skuField] ?? product?.product_code ?? '';
  const nameRaw = product?.[nameField] ?? product?.product_name ?? product?.description ?? '';
  const brandRaw = product?.brand ?? '';
  const catRaw = product?.category ?? '';
  const whRaw = product?.warehouse ?? '';
  const policyRaw = product?.customs_policy ?? '';
  const notesRaw = product?.notes ?? '';
  const yearRaw = product?.entry_year ?? '';

  const skuNorm = normalizeSearchText(skuRaw);
  const skuCompact = compactCode(skuRaw);
  const nameNorm = normalizeSearchText(nameRaw);
  const nameCompact = compactCode(nameRaw);
  const brandNorm = normalizeSearchText(brandRaw);
  const extraNorm = normalizeSearchText(`${brandRaw} ${catRaw} ${whRaw} ${policyRaw} ${yearRaw} ${notesRaw}`);
  return {
    skuNorm,
    skuCompact,
    nameNorm,
    nameCompact,
    nameWords: nameNorm.split(/[\s/\-(),.'"]+/).filter(Boolean),
    brandNorm,
    extraNorm,
    fullNorm: `${skuNorm} ${nameNorm} ${extraNorm}`
  };
}

/**
 * Calcula un puntaje de relevancia para un producto dada una consulta de búsqueda.
 * Retorna 0 si no coincide; mayor puntaje = aparece primero.
 * Siempre prioriza CÓDIGO (SKU) antes que NOMBRE.
 */
export function scoreProductMatch(product, rawQuery, options = {}) {
  const qNorm = normalizeSearchText(rawQuery);
  if (!qNorm) return 1;

  const qCompact = compactCode(qNorm);
  const tokens = qNorm.split(/\s+/).filter(Boolean);

  const skuField = options.skuField || 'sku';
  const nameField = options.nameField || 'name';

  const {
    skuNorm,
    skuCompact,
    nameNorm,
    nameCompact,
    nameWords,
    brandNorm,
    extraNorm,
    fullNorm
  } = getNormalizedFields(product, skuField, nameField);

  // 1. COINCIDENCIA EXACTA DE CÓDIGO SKU (máxima prioridad absoluta)
  if (skuCompact && qCompact && (skuNorm === qNorm || skuCompact === qCompact)) {
    return 10000;
  }

  // 2. CÓDIGO SKU EMPIEZA CON LA BÚSQUEDA COMPLETA (ej. "DEM" -> DEM1X6, DEM4X6 ANTES que DEMOLEDOR)
  if (skuCompact && qCompact && (skuNorm.startsWith(qNorm) || skuCompact.startsWith(qCompact))) {
    // Preferir códigos más cortos / cercanos a la consulta
    const lenPenalty = Math.min(400, Math.max(0, skuCompact.length - qCompact.length) * 12);
    return 8500 - lenPenalty;
  }

  // Verificar coincidencia de cada término (soportando código, abreviaturas y múltiples palabras)
  let skuTokenStartHits = 0;
  let skuTokenContainHits = 0;
  let nameWordStartHits = 0;
  let nameExactWordHits = 0;
  let brandHits = 0;
  let firstTokenStartsSku = false;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const tokCompact = compactCode(tok);
    const variants = getTokenVariants(tok);

    const startsSku = Boolean(skuCompact && tokCompact && (skuNorm.startsWith(tok) || skuCompact.startsWith(tokCompact)));
    const inSku = Boolean(skuCompact && tokCompact && (skuNorm.includes(tok) || skuCompact.includes(tokCompact)));

    let matchedThisToken = false;

    if (startsSku) {
      skuTokenStartHits++;
      if (i === 0) firstTokenStartsSku = true;
      matchedThisToken = true;
    } else if (inSku) {
      skuTokenContainHits++;
      matchedThisToken = true;
    }

    // Buscar el término o cualquiera de sus abreviaturas/sinónimos en nombre, marca, categoría o bodega
    let matchedInName = false;
    for (const v of variants) {
      if (nameWords.some(w => w === v)) {
        nameExactWordHits++;
        nameWordStartHits++;
        matchedInName = true;
        break;
      }
      if (nameWords.some(w => w.startsWith(v))) {
        nameWordStartHits++;
        matchedInName = true;
        break;
      }
      if (nameNorm.includes(v) || (v.length >= 2 && nameCompact.includes(compactCode(v)))) {
        matchedInName = true;
        break;
      }
    }

    if (matchedInName) {
      matchedThisToken = true;
    } else {
      for (const v of variants) {
        if (brandNorm.includes(v)) {
          brandHits++;
          matchedThisToken = true;
          break;
        }
        if (extraNorm.includes(v) || fullNorm.includes(v)) {
          matchedThisToken = true;
          break;
        }
      }
    }

    if (!matchedThisToken) {
      return 0; // Todos los términos escritos deben coincidir
    }
  }

  // 3. Primer término coincide con inicio de SKU + resto de palabras coinciden (ej. "DEM 1X6" o "DEM 6" o "DEM UYUS")
  if (firstTokenStartsSku) {
    return 7000 + skuTokenContainHits * 150 + nameWordStartHits * 80;
  }

  // 4. Código SKU contiene la consulta completa contigua (ej. "1502" -> TAKTMT1502)
  if (skuCompact && qCompact.length >= 2 && (skuNorm.includes(qNorm) || skuCompact.includes(qCompact))) {
    return 5600 - Math.min(200, skuCompact.indexOf(qCompact) * 8);
  }

  // 5. Algún término coincide directamente con el SKU (ej. "destornillador dem" o "uyus dem4")
  if (skuTokenStartHits > 0 || skuTokenContainHits > 0) {
    return 4400 + skuTokenStartHits * 250 + skuTokenContainHits * 140 + nameWordStartHits * 60;
  }

  // 6. El NOMBRE empieza exactamente con la consulta completa (ej. "DEMOLEDOR")
  if (nameNorm.startsWith(qNorm)) {
    return 3200 + nameExactWordHits * 100;
  }

  // 7. Alguna palabra del NOMBRE empieza con la consulta completa
  if (tokens.length === 1 && nameWords.some(w => w.startsWith(qNorm))) {
    return 2500;
  }

  // 8. Coincidencia general inteligente por palabras / abreviaturas / marca / categoría
  return 1500 + nameExactWordHits * 180 + nameWordStartHits * 120 + brandHits * 80;
}

const naturalSkuCollator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

/**
 * Filtra y ordena una lista de productos priorizando SIEMPRE Código SKU primero,
 * y luego relevancia por nombre, abreviaturas y marca.
 */
export function smartSearchProducts(products, rawQuery, options = {}) {
  if (!Array.isArray(products) || products.length === 0) return [];
  const q = normalizeSearchText(rawQuery);
  if (!q) return products;

  const skuField = options.skuField || 'sku';
  const nameField = options.nameField || 'name';

  const scored = [];
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const score = scoreProductMatch(p, q, options);
    if (score > 0) {
      scored.push({ product: p, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // Dentro del mismo nivel de coincidencia de código (score >= 4400), ordenar naturalmente por código SKU (DEM1X6, DEM2X3, DEM4X6...)
    if (a.score >= 4400) {
      const skuA = String(a.product?.[skuField] ?? a.product?.product_code ?? '');
      const skuB = String(b.product?.[skuField] ?? b.product?.product_code ?? '');
      const cmp = naturalSkuCollator.compare(skuA, skuB);
      if (cmp !== 0) return cmp;
    }
    const nameA = String(a.product?.[nameField] ?? a.product?.product_name ?? '');
    const nameB = String(b.product?.[nameField] ?? b.product?.product_name ?? '');
    return naturalSkuCollator.compare(nameA, nameB);
  });

  return scored.map(s => s.product);
}
