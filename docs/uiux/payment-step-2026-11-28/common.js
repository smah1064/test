/* Mock-up only (nothing is saved or sent): the pay step in today's look. STATE is set by the first line. */
(function () {
  var ar = (document.documentElement.lang || 'ar') !== 'en';
  var T = function (a, e) { return ar ? a : e; };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  function checkout() {
    var box = document.querySelector('form .pay-box'); var btn = document.getElementById('place-order'); var total = document.getElementById('total');
    if (!box || !btn || !total || box.dataset.pm) return false;
    if (!/\d|[٠-٩]/.test(total.textContent)) return false;
    box.dataset.pm = '1';
    var f = document.createElement('fieldset'); f.className = 'pm-pick';
    f.innerHTML = '<legend>' + T('اختار طريقة الدفع', 'Choose how to pay') + '</legend>' +
      '<label class="dlv-opt"><input type="radio" name="paymethod" value="online" checked><span class="dlv-main"><strong>' + T('أونلاين دلوقتي', 'Online now') + '</strong><small>' + T('كارت أو محفظة. بيتأكد في ساعتها.', 'Card or wallet. Confirmed at once.') + '</small></span></label>' +
      '<label class="dlv-opt"><input type="radio" name="paymethod" value="transfer"><span class="dlv-main"><strong>' + T('تحويل فودافون كاش أو إنستاباي', 'Transfer by Vodafone Cash or InstaPay') + '</strong><small>' + T('هتلاقي بيانات التحويل في صفحة الطلب. بنراجع التحويلات خلال ساعات قليلة، والطباعة تبدأ بعدها.', 'The transfer details are on your order page. We check transfers within a few hours, then printing starts.') + '</small></span></label>';
    var methods = box.querySelector('.pay-methods'); if (methods) methods.hidden = true;
    box.appendChild(f);
    var nc = document.createElement('span'); nc.className = 'pm-nocancel'; nc.textContent = T('كل قطعة بتتطبع مخصوص ليك، فمفيش إلغاء بعد الدفع.', 'Every piece is printed just for you, so an order cannot be cancelled once it is paid.'); box.appendChild(nc);
    var label = function () {
      var m = (document.querySelector('input[name="paymethod"]:checked') || {}).value;
      var amount = total.textContent.trim();
      btn.textContent = (m === 'transfer' ? T('أكّد الطلب', 'Place order') : T('كمّل للدفع', 'Continue to payment')) + ' · ' + amount;
    };
    f.addEventListener('change', label); new MutationObserver(label).observe(total, { childList: true, characterData: true, subtree: true }); label();
    if (STATE === 'transfer') { f.querySelector('input[value="transfer"]').checked = true; label(); }
    if (STATE === 'credit') setTimeout(function () {
      var tl = total.closest('.line'); if (!tl || document.getElementById('pm-credit')) return;
      var c = document.createElement('div'); c.className = 'line'; c.id = 'pm-credit';
      c.innerHTML = '<span>' + T('رصيد محفظتك', 'Your wallet credit') + '</span><span style="color:#15803d;font-weight:700">' + T('− ٢٥ ج.م.', '− EGP 25') + '</span>';
      tl.parentNode.insertBefore(c, tl); total.textContent = T('٦٠٠ ج.م.', 'EGP 600');
    }, 1500);
    return true;
  }
  function order() {
    var placed = document.querySelector('.card.placed'); if (!placed || placed.dataset.pm) return false;
    var sum = placed.querySelector('.placed-sum'); var amount = sum && sum.querySelector('b') ? sum.querySelector('b').textContent.trim() : '';
    if (!amount) return false;
    placed.dataset.pm = '1'; document.body.classList.add('pm-on');
    var d = document.createElement('div');
    var M = function (n) { return ar ? String(n).replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[c]; }) + ' ج.م.' : 'EGP ' + n; };
    var slot = '<span class="pm-slot">' + T('رقم المحفظة وعنوان إنستاباي بيظهروا هنا', 'The wallet number and InstaPay address show here') + '</span>';
    var upload = function (again) { return '<span class="pm-ref"><button type="button" class="btn">' + T('اختار الصورة', 'Choose the picture') + '</button><button type="button" class="btn btn-primary">' + (again ? T('بعتّ الباقي', 'I have sent the rest') : T('بعتّ التحويل', 'I have sent it')) + '</button></span>'; };
    var hours = T('بنراجع التحويلات خلال ساعات قليلة، والصفحة دي هتقولك.', 'We check transfers within a few hours, and this page will say so.');
    if (STATE === 'online') {
      d.className = 'pm-state paid';
      d.innerHTML = '<h3>✓ ' + T('اتدفع ' + esc(amount) + ' أونلاين', 'Paid ' + esc(amount) + ' online') + '</h3><p>' + T('الطباعة هتبدأ قريب. مفيش حاجة تدفعها للمندوب لما الطلب يوصلك.', 'Printing starts soon. Nothing to pay the courier when your order arrives.') + '</p>';
    } else if (STATE === 'overpaid') {
      d.className = 'pm-state paid';
      d.innerHTML = '<h3>✓ ' + T('اتدفع ' + esc(amount) + ' بالتحويل', 'Paid ' + esc(amount) + ' by transfer') + '</h3><p>' + T('حوّلت ' + M(350) + '، والـ' + M(25) + ' الزيادة اتحفظت رصيد لطلبك الجاي.', 'You sent ' + M(350) + '. The extra ' + M(25) + ' is saved as credit for your next order.') + '</p><p>' + T('الطباعة هتبدأ قريب.', 'Printing starts soon.') + '</p>';
    } else if (STATE === 'partial') {
      d.className = 'pm-state';
      d.innerHTML = '<h3>' + T('وصلنا ' + M(200) + ' · فاضل ' + M(125), 'We received ' + M(200) + ' · ' + M(125) + ' is left') + '</h3><ol><li>' + T('حوّل الباقي على نفس الرقم:', 'Send the rest to the same number:') + slot + '</li><li>' + T('ارفع صورة (سكرين شوت) من التحويل التاني:', 'Upload a screenshot of the second transfer:') + upload(true) + '</li></ol><p class="small">' + T('الطباعة تبدأ لما المبلغ يكمل. معاك ٢٤ ساعة من وقت التحويل الأول.', 'Printing starts when the full amount is in. You have 24 hours from your first transfer.') + '</p>';
    } else if (STATE === 'notfound') {
      d.className = 'pm-state';
      d.innerHTML = '<h3>' + T('مالقيناش التحويل لسه', 'We could not find your transfer yet') + '</h3><p>' + T('راجعنا ومفيش تحويل بمبلغ ' + esc(amount) + ' وصل. اتأكد من الرقم والمبلغ، وارفع صورة التحويل تاني.', 'We checked and no transfer of ' + esc(amount) + ' has arrived. Check the number and the amount, then upload the screenshot again.') + '</p><ol><li>' + T('الرقم اللي بتحوّل عليه:', 'The number to send to:') + slot + '</li><li>' + T('ارفع صورة (سكرين شوت) من رسالة التحويل:', 'Upload a screenshot of the transfer message:') + upload() + '</li></ol><p class="small">' + T('الطلب لسه محجوز لحد آخر الـ٢٤ ساعة.', 'Your order is still held until the 24 hours end.') + '</p>';
    } else if (STATE === 'expired') {
      d.className = 'pm-state off';
      d.innerHTML = '<h3>' + T('الطلب اتلغى', 'This order was cancelled') + '</h3><p>' + T('التحويل ماوصلش خلال ٢٤ ساعة، فالطلب اتلغى ومفيش حاجة هتتطبع. تقدر تطلبه تاني بنفس التصميمات.', 'No transfer arrived within 24 hours, so the order was cancelled and nothing will be printed. You can order it again with the same designs.') + '</p><span class="pm-ref"><button type="button" class="btn btn-primary">' + T('اطلبه تاني', 'Order again') + '</button></span>';
    } else if (STATE === 'failed') {
      d.className = 'pm-state';
      d.innerHTML = '<h3>' + T('الدفع ماكملش', 'The payment did not go through') + '</h3><p>' + T('الطلب محجوز ٢٤ ساعة. جرّب تاني، أو ادفع بالتحويل.', 'We hold your order for 24 hours. Try again, or pay by transfer.') + '</p><span class="pm-ref"><button type="button" class="btn btn-primary">' + T('جرّب الدفع تاني · ' + esc(amount), 'Try the payment again · ' + esc(amount)) + '</button><button type="button" class="btn">' + T('ادفع بالتحويل بدل الكارت', 'Pay by transfer instead') + '</button></span>';
    } else {
      d.className = 'pm-state';
      d.innerHTML = '<h3>' + T('مستنيين تحويل ' + esc(amount), 'Waiting for your transfer of ' + esc(amount)) + '</h3><ol><li>' + T('حوّل المبلغ على فودافون كاش أو إنستاباي:', 'Send the amount by Vodafone Cash or InstaPay to:') + slot + '</li><li>' + T('ارفع صورة (سكرين شوت) من رسالة التحويل:', 'Upload a screenshot of the transfer message:') + upload() + '</li></ol><p class="small">' + T('الطلب محجوز ٢٤ ساعة. ', 'We hold your order for 24 hours. ') + hours + '</p><p class="small"><button type="button" class="link-btn">' + T('عايز تدفع أونلاين بدل التحويل؟', 'Prefer to pay online instead?') + '</button></p>';
    }
    sum.insertAdjacentElement('afterend', d);
    // the delivery day counts from the confirmed payment (owner, 28 Nov): no firm date on an unpaid order
    var top = placed.querySelector('.dlv-top');
    if (top && STATE !== 'online' && STATE !== 'overpaid') { if (STATE === 'expired') top.remove(); else top.textContent = '🚚 ' + T('توصيل عادي: خلال ٥ أيام عمل من تأكيد الدفع', 'Standard delivery: within 5 business days of confirmed payment'); }
    return true;
  }

  var WA = '<svg class="pm-wa" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';
  function whatsapp() {
    var b = document.querySelector('.placed .btn-whatsapp'); if (!b || b.dataset.pm) return false;
    b.dataset.pm = '1'; b.innerHTML = WA + '<span>' + T('ابعت رابط الطلب على واتساب', 'Send the order link to my WhatsApp') + '</span>';
    return true;
  }
  function freeTop() {
    var n = document.getElementById('free-note'); var h = document.querySelector('main h1');
    if (!n || !h || n.dataset.pm || n.hidden || !n.textContent.trim()) return false;
    n.dataset.pm = '1'; n.classList.add('pm-free-top'); h.insertAdjacentElement('afterend', n);
    return true;
  }
  var tries = 0; var iv = setInterval(function () { var a = checkout(); var b = order(); whatsapp(); freeTop(); if ((a || b) && tries > 12) clearInterval(iv); if (++tries > 80) clearInterval(iv); }, 250);
})();
