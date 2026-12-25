/* Посолонь. Свои буквы: тонкие линии и круги, как разметка солнечных часов. Клетка 100 по высоте. */
(function (root) {
  'use strict';
  const P = root.P, r = n => Math.round(n * 10) / 10;
  const G = { // ширина, путь
    'П': [64, 'M0 100V0H64V100'], 'О': [100, 'M50 0A50 50 0 1 1 49.9 0Z'], 'С': [86, 'M84 13.5A50 50 0 1 0 84 86.5'], 'Л': [72, 'M0 100L36 0L72 100'], 'Н': [64, 'M0 0V100M64 0V100M0 50H64'], 'Ь': [54, 'M0 0V100H28A25 25 0 0 0 28 50H0'], 'Р': [54, 'M0 100V0H27A27 27 0 0 1 27 54H0'], 'А': [72, 'M0 100L36 0L72 100M12.6 65H59.4'],
    'В': [56, 'M0 48H28A24 24 0 0 0 28 0H0V100H30A26 26 0 0 0 30 48'], 'Е': [48, 'M48 0H0V100H48M0 50H42'], 'Т': [66, 'M0 0H66M33 0V100'], 'У': [66, 'M0 0L34 58M66 0L22 100H8'], 'Д': [78, 'M0 100V82H78V100M11 82L39 0L67 82'], 'Ч': [60, 'M0 0V28A28 28 0 0 0 28 56H60M60 0V100'], 'К': [58, 'M0 0V100M56 0L2 54M17 40L58 100'], 'З': [54, 'M3 14A25 25 0 1 1 27 48A26 26 0 1 1 1 84'], ' ': [36, '']
  };
  const K = { 'ТР': -6, 'ЛО': -4, 'ОЛ': -4, 'АК': -2, 'АТ': -12, 'КА': -6, 'УТ': -6, 'ЗА': -4, 'РА': -8, 'АС': -4, 'ОН': 0, 'ЛД': -2, 'РО': -4, 'СС': 0 };
  /* слово → {svg, w}: каждая буква отдельным путём; o(i) — что нарисовать внутри буквы О */
  P.word = function (s, gap, o) { gap = gap === undefined ? 24 : gap; let x = 0, d = '', n = 0; for (let i = 0; i < s.length; i++) { const g = G[s[i]]; if (!g) continue; if (i) x += gap + (K[s[i - 1] + s[i]] || 0); d += `<g transform="translate(${r(x)} 0)">${s[i] === 'О' && o ? o(n++) : ''}<path d="${g[1]}" pathLength="1"/></g>`; x += g[0]; } return { d, w: x }; };
  P.wordSVG = function (s, cls, gap) { const w = P.word(s, gap); return `<svg class="word ${cls || ''}" viewBox="-5 -5 ${r(w.w + 10)} 110" role="img" aria-label="${s[0] + s.slice(1).toLowerCase()}">${w.d}</svg>`; };
  /* логотип: три «О» — восход, полдень, заход */
  P.logoSVG = function (cls, id) { const c = (n) => `<clipPath id="${id}${n}"><circle cx="50" cy="50" r="46"/></clipPath><g clip-path="url(#${id}${n})"><circle class="sun s${n}" cx="50" cy="${n === 1 ? 50 : 88}" r="${n === 1 ? 37 : 46}"/></g>`, w = P.word('ПОСОЛОНЬ', 24, c); return `<svg class="logo ${cls || ''}" viewBox="-5 -5 ${r(w.w + 10)} 110" role="img" aria-label="Посолонь">${w.d}</svg>`; };
})(typeof globalThis !== 'undefined' ? globalThis : window);
