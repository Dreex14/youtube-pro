/**
 * YouTube Pro — clasificación de idiomas de audio y subtítulos.
 *
 * YouTube describe las pistas de formas muy distintas según la interfaz, el
 * idioma de la cuenta y la API: "Español (España)", "Spanish (Spain)", "es-ES",
 * "es-419.4", "Español (Latinoamérica) doblado automáticamente"… Este módulo
 * extrae de un texto (o de una lista de campos) el idioma, la variante y varias
 * marcas (automático, doblaje automático, original) y calcula una prioridad.
 *
 * Es puro (sin DOM ni chrome.*), así que se puede probar con Node (tests/).
 */
(function (root) {
  'use strict';

  function norm(s) {
    return String(s == null ? '' : s)
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase();
  }

  /**
   * @param {string|string[]} input  etiqueta visible, códigos o ambos
   * @returns {{lang:'es'|'en'|'other', variant:'castilian'|'generic'|'latam'|null,
   *            auto:boolean, dubbed:boolean, original:boolean}}
   */
  function classify(input) {
    const raw = Array.isArray(input) ? input.filter(Boolean).join(' | ') : input;
    const t = norm(raw);
    const tokens = t.split(/[\s|,;()]+/).filter(Boolean);
    // Marcas internas de YouTube (xtags): acont=dubbed-auto:lang=es-US
    const lm = /lang=([a-z0-9-]+)/.exec(t);
    if (lm) tokens.push(lm[1]);
    const codeTok = (re) => tokens.some((x) => re.test(x));

    const dubbed = /(dubbed-auto|doblad[oa]s?\s+automaticamente|doblaje\s+automatico|auto-?\s?dubbed|automatically\s+dubbed|dubbed\s*\(?auto)/.test(t);
    const auto = !dubbed && /(generad[oa]s?\s+automaticamente|autogenerad|auto-?\s?generated|automatic(ally)?\s+generated|generados?\s+auto|\basr\b)/.test(t);
    const original = /\b(original)\b|acont=original/.test(t);

    let lang = 'other';
    let variant = null;

    const isEs = /\b(espanol|spanish|castellano|castilian)\b/.test(t) || codeTok(/^es([-_][a-z0-9]+)?(\.\d+)?$/);
    const isEn = /\b(english|ingles)\b/.test(t) || codeTok(/^en([-_][a-z0-9]+)?(\.\d+)?$/);

    if (isEs) {
      lang = 'es';
      if (/(latinoam|latin america|america latina|\b419\b|mexic|estados unidos|united states)/.test(t) ||
          codeTok(/^es[-_](419|mx|us|ar|co|cl|pe|ve|uy|ec|bo|py|cr|pa|do|gt|hn|ni|sv|pr|cu)(\.\d+)?$/)) {
        variant = 'latam';
      } else if (/(\bespana\b|\bspain\b|castellano|castilian|european spanish|espanol de europa)/.test(t) ||
                 codeTok(/^es[-_]es(\.\d+)?$/)) {
        variant = 'castilian';
      } else {
        variant = 'generic';
      }
    } else if (isEn) {
      lang = 'en';
    }
    return { lang, variant, auto, dubbed, original };
  }

  /**
   * Prioridad de una pista de SUBTÍTULOS (menor = mejor, null = irrelevante).
   * Orden pedido: castellano nativo, latino nativo, automático en español,
   * (traducción automática a español, gestionada aparte con rank 4), inglés.
   */
  function rankSubtitle(info) {
    if (info.lang === 'es') {
      if (info.auto) return 3;
      return { castilian: 0, generic: 1, latam: 2 }[info.variant];
    }
    if (info.lang === 'en') return info.auto ? 6 : 5;
    return null;
  }

  /** Prioridad de una pista de AUDIO. El doblaje automático penaliza ligeramente. */
  function rankAudio(info) {
    let r = null;
    if (info.lang === 'es') r = { castilian: 0, generic: 1, latam: 2 }[info.variant];
    else if (info.lang === 'en') r = 5;
    if (r == null) return null;
    return r + (info.dubbed ? 0.5 : 0);
  }

  root.YTPro = root.YTPro || {};
  root.YTPro.lang = { classify, rankSubtitle, rankAudio, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.YTPro.lang;
})(typeof globalThis !== 'undefined' ? globalThis : this);
