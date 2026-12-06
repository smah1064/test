// qb-: the sample story (ux-spec.md section 2), one place. Invented data only (example.com, 0100 123 4567 are nobody's).
(function (root) {
  const D = {
    sara: { name: 'سارة أحمد', title: 'مصممة جرافيك', phone: '01001234567', email: 'sara@example.com' },
    wa: { text: 'https://wa.me/201001234567', phone: '01001234567' },
    portfolio: { text: 'https://sara-ahmed.example/work', link: 'https://sara-ahmed.example/work' },
    menu: { text: 'https://cafenile.example/menu', link: 'https://cafenile.example/menu' },
    wifi: { text: 'WIFI:T:WPA;S:CafeNile;P:nile2026;;', name: 'CafeNile', pass: 'nile2026' },
    dense: { link: 'https://cafenile.example/menu/branch-1/2026?utm_source=qr&utm_medium=print&campaign=ramadan-menu-2026-nile-corniche' },
  };
  if (typeof module === 'object' && module.exports) module.exports = D; else root.QBDATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
