// da- lot (#350): the little the pictures need to be clickable in a browser (fold a group, open a sheet) and to be shot in place.
(function () {
  document.querySelectorAll('.da-gtoggle').forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', open);
      var body = document.getElementById(b.getAttribute('aria-controls')); if (body) body.hidden = !open;
    });
  });
  document.querySelectorAll('dialog .na-x, dialog .btn').forEach(function (b) { b.addEventListener('click', function () { var d = b.closest('dialog'); if (d) d.close(); }); });
  var foot = document.querySelector('.da-foot');
  if (foot) document.documentElement.style.setProperty('--da-foot', foot.offsetHeight + 'px');
  var go = document.body.getAttribute('data-scroll');
  if (go) { var el = document.querySelector(go), body = document.querySelector('.na-panel-body'); if (el && body) body.scrollTop = el.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 8; }
  document.querySelectorAll('dialog[data-open]').forEach(function (d) { if (!d.open) d.showModal(); });
  var f = document.querySelector('.da-foot'); if (f) document.documentElement.style.setProperty('--da-foot', f.offsetHeight + 'px');
})();
