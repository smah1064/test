// Lot A (prefix fa-): what its own static sheets share. Reads ?lang=en|ar (Arabic first), sets the page's language and
// direction before anything is drawn, waits for the fonts, then runs the page's build function.
(function () {
  const q = new URLSearchParams(location.search);
  const lang = q.get('lang') === 'en' ? 'en' : 'ar';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  const D = window.FINISH_DATA, W = window.FINISH_WORDS;
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  window.FA = {
    lang, ar: lang === 'ar', q,
    /** [English, Arabic] -> the page's language. */
    p: (pair) => D.t(pair, lang),
    /** A spec key's words in the page's language. */
    t: (key, vars) => W.t(key, lang, vars),
    el,
    /** A section of a sheet: a heading (with the part's class name) and its states, each a caption and some HTML or a node. */
    section(parent, title, code, states) {
      const s = el('<section class="fa-sec"><h2>' + D.t(title, lang) + (code ? ' <code>' + code + '</code>' : '') + '</h2></section>');
      states.forEach((st) => {
        if (st.cap) s.appendChild(el('<p class="fa-cap">' + D.t(st.cap, lang) + '</p>'));
        const box = el('<div' + (st.cls ? ' class="' + st.cls + '"' : '') + '></div>');
        if (typeof st.body === 'string') box.innerHTML = st.body; else if (st.body) (Array.isArray(st.body) ? st.body : [st.body]).forEach((n) => box.appendChild(n));
        s.appendChild(box);
      });
      parent.appendChild(s);
      return s;
    },
    /** Runs build() once the interface fonts are in (canvas text needs them), then marks the page as drawn for the shots. */
    async ready(build) {
      try {
        await Promise.all(['400 13px Cairo', '700 13px Cairo'].map((f) => document.fonts.load(f, 'روافد Rawafed ١٢٣')));
        await document.fonts.ready;
      } catch (e) { /* drawn with the fallback font */ }
      await build();
      document.body.setAttribute('data-drawn', '1');
    }
  };
})();
