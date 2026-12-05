/*
 * Admin → Approvals (Management) / My requests (everyone else): js/admin-approvals.js, the approved redesign
 * (QA #67, stage 5: docs/uiux/admin-redesign-2026-11-29, money/README.md, section 4). English, Arabic.
 * «الإدارة» for Management, «الموقع» for the site, «اسحب الطلب» for taking a request back («الغي الطلب» read like
 * cancelling an order). The tab's own name is the shell's (sh.approvals / sh.myRequests).
 */
Object.assign(window.POD_STRINGS, {
  // What the screen is for
  'apv.lead': ['The team’s changes to products and money wait here. Nothing changes on the site until Management approves.', 'تعديلات الفريق على المنتجات والفلوس بتستنى هنا. مفيش حاجة بتتغير في الموقع غير لما الإدارة توافق.'],
  'apv.leadMine': ['Your changes that need Management’s approval: each one and what happened to it.', 'تعديلاتك اللي محتاجة موافقة الإدارة: كل طلب وحصل فيه إيه.'],

  // The chips
  'apv.chips': ['Which requests to show', 'أنهي طلبات تظهر'],
  // (Management's «مستنية / الكل» became the four chips below on 4 Dec 2026, #284: «مستنية» stays the others' chip.)
  'apv.f.pending': ['Waiting', 'مستنية'],
  'apv.f.done': ['Answered', 'اتردّ عليها'],
  'apv.f.all': ['All', 'الكل'],
  // Management's one chip row for the whole page, and the page's parts (#284; the count sits in the chip's own small)
  'apv.f.team': ['Team requests', 'طلبات الفريق'],
  'apv.f.returns': ['Returns', 'مرتجعات'],
  'apv.f.stock': ['Warehouse', 'المخزن'],
  'apv.h.team': ['Team requests', 'طلبات الفريق'],
  'apv.fyi': ['For the record only ({n})', 'للعلم بس ({n})'],
  'apv.decided': ['Decided', 'اللي اتقرر'],

  // A request's state
  'apv.st.pending': ['Waiting', 'مستني'],
  'apv.st.approved': ['Approved', 'اتوافق عليه'],
  'apv.st.rejected': ['Rejected', 'اترفض'],
  'apv.st.cancelled': ['Withdrawn', 'اتسحب'],
  'apv.st.failed': ['Approved, not applied', 'اتوافق عليه وما اتنفذش'],

  // The card
  'apv.sentAt': ['Sent {when}', 'اتبعت {when}'],
  'apv.fromTo': ['{from} → {to}', '{from} ← {to}'],
  'apv.changedSince': ['Changed after this request was sent: approving it replaces what is there now with the values below.', 'اتغير بعد ما الطلب ده اتبعت: الموافقة هتحط القيم اللي تحت مكان اللي موجود دلوقتي.'],
  'apv.photoAlt': ['The photo asked for', 'الصورة المطلوبة'],
  'apv.photoZoom': ['Tap to see it bigger', 'دوس عشان تكبّرها'],
  'apv.decidedBy': ['{status} by {name} · {when}', '{status} من {name}، {when}'],
  'apv.decidedAt': ['{status} · {when}', '{status}، {when}'],
  'apv.reply': ['Management’s note: {note}', 'رد الإدارة: {note}'],
  'apv.why': ['Why: {error}', 'السبب: {error}'],

  // A transfer more than 5% over the amount due
  'apv.pay.due': ['Due', 'المطلوب'],
  'apv.pay.got': ['Amount received', 'المبلغ اللي وصل'],
  'apv.pay.owner': ['{amount} is more than 5% over the amount due: it counts only after you approve. If you do, the order becomes paid and the extra is saved as credit in the customer’s wallet.', '{amount} أكتر من المطلوب بأكتر من ٥٪: مش هيتحسب غير لما توافق. لو وافقت، الطلب يبقى مدفوع والزيادة تتحفظ رصيد في محفظة العميل.'],
  'apv.pay.ownerExtra': ['{amount} is more than 5% over the amount due: it counts only after you approve. If you do, the order becomes paid and the extra {extra} is saved as credit in the customer’s wallet.', '{amount} أكتر من المطلوب بأكتر من ٥٪: مش هيتحسب غير لما توافق. لو وافقت، الطلب يبقى مدفوع والـ{extra} الزيادة تتحفظ رصيد في محفظة العميل.'],
  'apv.pay.ownerPlain': ['This amount is more than 5% over the amount due: it counts only after you approve. If you do, the order becomes paid and the extra is saved as credit in the customer’s wallet.', 'المبلغ ده أكتر من المطلوب بأكتر من ٥٪: مش هيتحسب غير لما توافق. لو وافقت، الطلب يبقى مدفوع والزيادة تتحفظ رصيد في محفظة العميل.'],
  'apv.pay.mine': ['This amount is more than 5% over the amount due: it counts only after Management approves.', 'المبلغ ده أكتر من المطلوب بأكتر من ٥٪: مش هيتحسب غير لما الإدارة توافق.'],

  // Deciding (Management)
  'apv.note': ['A note for {name}', 'ملاحظة لـ{name}'],
  'apv.notePh': ['A note for {name} (optional)', 'ملاحظة لـ{name} (لو حابب)'],
  'apv.noteAny': ['A note (optional)', 'ملاحظة (لو حابب)'],
  'apv.approve': ['Approve', 'وافق'],
  'apv.reject': ['Reject', 'ارفض'],
  'apv.rejectAsk': ['Reject this request?', 'ترفض الطلب ده؟'],
  // (Not "on the site": many requests are about stock or the books. #282.)
  'apv.rejectText': ['“{summary}” from {name}. Nothing changes, and they will see it was rejected.', '«{summary}» من {name}. مفيش حاجة هتتغير، وهيشوف إنه اترفض.'],
  'apv.rejectTextNote': ['“{summary}” from {name}. Nothing changes, and they will see it was rejected, with your note.', '«{summary}» من {name}. مفيش حاجة هتتغير، وهيشوف إنه اترفض مع ملاحظتك.'],
  'apv.rejectOk': ['Reject the request', 'ارفض الطلب'],

  // Taking a request back (the person who sent it)
  'apv.withdraw': ['Withdraw', 'اسحب الطلب'],
  'apv.withdrawAsk': ['Withdraw this request?', 'تسحب الطلب ده؟'],
  'apv.withdrawText': ['“{summary}”. The change will not be made, and Management will not see it.', '«{summary}». التعديل مش هيتعمل، والإدارة مش هتشوفه.'],
  'apv.withdrawOk': ['Withdraw the request', 'اسحب الطلب'],
  'apv.keep': ['No, leave it', 'لا، سيبه'],

  // What happened
  'apv.working': ['One moment…', 'ثانية واحدة…'],
  'apv.done.approved': ['Approved: the change is live now.', 'تمام: التعديل اتنفذ وظاهر دلوقتي.'],
  'apv.done.paid': ['Done: the order is paid now.', 'تمام: الطلب بقى مدفوع.'],
  'apv.done.paidExtra': ['Done: the order is paid, and the extra {extra} is saved in the customer’s wallet.', 'تمام: الطلب بقى مدفوع، والـ{extra} الزيادة اتحفظت في محفظة العميل.'],
  'apv.done.failed': ['Approved, but it could not be applied: {error}', 'اتوافق عليه بس ما عرفناش ننفذه: {error}'],
  'apv.done.rejected': ['Rejected: nothing was changed.', 'اترفض، ومفيش حاجة اتغيرت.'],
  'apv.done.cancelled': ['The request is withdrawn.', 'الطلب اتسحب.'],

  // Nothing to show
  'apv.none.pending': ['Nothing is waiting for your approval', 'مفيش حاجة مستنية موافقتك'],
  'apv.none.pendingSub': ['Any change the team makes to products or money shows here, and happens only after you approve.', 'أي تعديل من الفريق على المنتجات أو الفلوس هيظهر هنا، ومش هيتنفذ غير لما توافق.'],
  'apv.none.all': ['No requests yet', 'لسه مفيش طلبات'],
  'apv.none.allSub': ['Requests you approved or rejected stay here.', 'طلبات الفريق اللي وافقت عليها أو رفضتها هتفضل هنا.'],
  'apv.none.mine': ['You have not sent any change for approval', 'لسه ما بعتش أي تعديل للموافقة'],
  'apv.none.mineSub': ['When you change something that needs Management’s approval you will find it here, with what was decided.', 'لما تغيّر حاجة محتاجة موافقة الإدارة هتلاقيها هنا، وهتعرف اتوافق عليها ولا لأ.'],
  'apv.none.filter': ['No requests in this state', 'مفيش طلبات بالحالة دي'],
  'apv.none.filterSub': ['Try “All”.', 'جرّب «الكل».'],
  // (A chip of Management's with nothing in it: one line.)
  'apv.none.team': ['No team requests waiting. Requests the team sends show here.', 'مفيش طلبات من الفريق مستنية. أي طلب من الفريق هيظهر هنا.'],
  'apv.none.returns': ['No returns waiting for your decision.', 'مفيش مرتجعات مستنية قرارك.'],
  'apv.none.stock': ['Nothing from the warehouse is waiting for you.', 'مفيش حاجة من المخزن مستنياك.'],
});
