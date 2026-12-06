'use strict';

// ---------- Admin roles, permissions, owner approvals, activity log ----------
// Six roles (owner, finance, operations, catalogue, marketing, warehouse); a person can hold several. Each admin route needs
// one permission (ROUTES below; a route not listed is the owner's). Catalogue and money changes made by
// anyone but an owner wait for an owner's approval: the request is kept as it was sent and run again,
// unchanged, inside the app when an owner approves it (`replay`). Daily order work happens at once and
// is written to the activity log, like every other change.

const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { Duplex } = require('stream');

const PERMS = [
  'orders.view', 'orders.amounts', 'orders.work', 'review.view', 'review.work', 'production', 'files',
  'houses.view', 'houses.edit', 'customers.view', 'customers.contact', 'rights',
  'catalog.view', 'catalog.edit', 'library.view', 'library.edit', 'uploads',
  'accounts.view', 'costs.edit', 'expenses.edit', 'coupons.view', 'coupons.edit', 'payments',
  'prices.edit', 'staff', 'preview', 'settings', 'approvals', 'activity.all', 'backup',
  // The finance panel (owner's plan, 29 Nov): suppliers and printing houses we pay, and the cash book.
  'payables', 'cash', 'stock',
  // «التسويق» (Management's decision 4, 1 Dec 2026, #139): visitors, sources, campaigns and sales per channel.
  'marketing.view',
  // acct: «الدفاتر» (Management's plan, 1 Dec 2026, #142, §7): the books to read; receipts, cheques and photos; reviewing
  // the sub-boxes; payroll (Management only); the books' setup (Management only).
  'books.view', 'books.edit', 'boxes.review', 'payroll', 'books.setup',
  // wh: «المخزن» (Management's decisions 3, 14, 15 and 19; 2 Dec 2026, #202; docs/warehouse/): open it, count, report
  // waste, and the storekeeper's ticks below (WH_TICKS), each its own permission.
  'wh', 'wh.count', 'wh.waste', 'wh.qty', 'wh.prices', 'wh.receive', 'wh.receiveEarly', 'wh.issue', 'wh.bulk',
  'wh.workshop', 'wh.returns', 'wh.items', 'wh.mode', 'wh.labels',
];
const ROLES = ['owner', 'finance', 'operations', 'catalogue', 'marketing', 'warehouse'];
/**
 * wh: the storekeeper's ticks (Management's decision 14, 2 Dec 2026, #202; plan §3.6), in the order «الفريق والصلاحيات»
 * shows them, with the starting ticks. For the first time a role's permissions are Management's to tick and untick:
 * saved as data (`db.rolePerms.warehouse`), this list is only where they start. The two `flag`s are not permissions:
 * when ticked, the storekeeper's count differences and waste wait for Management's approval.
 */
const WH_TICKS = [
  { id: 'wh.qty', start: true, name: { en: 'See quantities', ar: 'يشوف الكميات' } },
  { id: 'wh.prices', start: false, name: { en: 'See prices and the stock value', ar: 'يشوف الأسعار وقيمة المخزون' } },
  { id: 'wh.receive', start: true, name: { en: 'Receive goods', ar: 'يستلم بضاعة' } },
  { id: 'wh.receiveEarly', start: true, name: { en: 'Receive before the bill is entered', ar: 'يستلم قبل ما الفاتورة تتسجل' } },
  { id: 'wh.issue', start: true, name: { en: 'Issue to production', ar: 'يصرف للإنتاج' } },
  { id: 'wh.bulk', start: true, name: { en: 'Production supplies and packaging out', ar: 'يصرف مستلزمات إنتاج وتغليف' } },
  { id: 'wh.workshop', start: true, name: { en: 'Hand over to and receive back from printers & workshops', ar: 'يسلّم للمطابع والورش ويستلم منها' } },
  { id: 'wh.returns', start: true, name: { en: 'Take customer returns', ar: 'يستلم مرتجعات العملاء' } },
  { id: 'wh.items', start: false, name: { en: 'Add and edit stock items', ar: 'يضيف ويعدّل الأصناف' } },
  { id: 'wh.mode', start: false, name: { en: 'Set the supply mode', ar: 'يحدد طريقة التوفير' } },
  { id: 'wh.labels', start: true, name: { en: 'Print QR labels', ar: 'يطبع ملصقات QR' } },
  { id: 'wh.countNeedsOk', start: true, flag: true, name: { en: 'Count differences need approval', ar: 'فرق الجرد محتاج موافقة' } },
  { id: 'wh.wasteNeedsOk', start: true, flag: true, name: { en: 'Waste needs approval', ar: 'الهالك محتاج موافقة' } },
];
const WH_TICK_IDS = WH_TICKS.map((t) => t.id);
/** What every storekeeper has, whatever is ticked: the warehouse screen, counting, reporting waste. */
const WH_BASE = ['wh', 'wh.count', 'wh.waste'];
/** wh: what Management may give an Operations person on top of their role (decision 15): issuing, in their own name. */
const COVER_PERMS = ['wh.issue'];
/**
 * wh: what the cover's tick brings with it. Stage 3 (W-42): a hand-over to a workshop is an issue to a workshop, made
 * from the job's send panel, so whoever covers the storekeeper also hands over and receives back.
 */
const COVER_WITH = { 'wh.issue': ['wh.workshop'] };
const ROLE_PERMS = {
  owner: PERMS,
  // (Customer accounts and their credit, to read: owner's decision 6, 29 Nov 2026, #67. Adding or correcting credit and
  // the password link stay Management's.)
  // (acct: and the books, to read and to record receipts and cheques: never payroll, the sub-boxes' review or the setup. #142)
  // (wh: Finance keeps the bills, the prices and the stock value, decision 19: in «المخزن» the quantities and prices, the
  // stock items and their supply mode, the labels, and counting and waste as before.)
  finance: ['orders.view', 'orders.amounts', 'payments', 'accounts.view', 'costs.edit', 'expenses.edit', 'coupons.view', 'coupons.edit', 'payables', 'cash', 'stock', 'customers.view', 'books.view', 'books.edit',
    'wh', 'wh.qty', 'wh.prices', 'wh.items', 'wh.mode', 'wh.labels', 'wh.count', 'wh.waste'],
  // (A customer's password-reset link is the owners' alone: whoever holds it can sign in as the customer.)
  // (wh: «المخزن» to read the quantities, count and report waste, as they did in «الخامات والمخزون»; never the prices.)
  // (Rights requests are Catalogue's, who look after the designs; Management still sees every one: #297, 4 Dec 2026.)
  operations: ['orders.view', 'orders.work', 'review.view', 'review.work', 'production', 'files', 'houses.view', 'houses.edit', 'customers.view', 'stock', 'wh', 'wh.qty', 'wh.count', 'wh.waste'],
  // (Each role only what its work needs: customers' files and proofs are operations' work.)
  catalogue: ['catalog.view', 'catalog.edit', 'library.view', 'library.edit', 'uploads', 'rights'],
  // («التسويق», Management's decision 4, 1 Dec 2026: the Marketing tab and coupons (a coupon's change waits for
  // Management, as for everyone outside it); not costs, profit, the books or the settings in «الأدوات».)
  marketing: ['marketing.view', 'coupons.view', 'coupons.edit'],
  // wh: the storekeeper «أمين المخزن» (decision 3): where the ticks start (Management's own ticks, when saved, replace them).
  warehouse: [...WH_BASE, ...WH_TICKS.filter((t) => t.start).map((t) => t.id)],
};
const ROLE_NAMES = {
  owner: { en: 'Management', ar: 'الإدارة' },
  finance: { en: 'Finance', ar: 'الحسابات' },
  operations: { en: 'Operations', ar: 'التشغيل' },
  catalogue: { en: 'Catalogue', ar: 'المنتجات والتصميمات' },
  marketing: { en: 'Marketing', ar: 'التسويق' },
  warehouse: { en: 'Warehouse', ar: 'المخزن' },
};

/** A staff record's roles (older records: role 'products' = catalogue). */
function rolesOf(u) {
  if (!u) return [];
  const list = Array.isArray(u.roles) ? u.roles : u.role === 'products' ? ['catalogue'] : [u.role];
  return ROLES.filter((r) => list.includes(r));
}
/** Roles as sent by the dashboard: a non-empty list of known roles (null if anything else). */
function cleanRoles(v) {
  if (typeof v === 'string') v = [v];
  if (!Array.isArray(v) || !v.length || v.length > ROLES.length) return null;
  const list = v.map((r) => (r === 'products' ? 'catalogue' : r));
  if (!list.every((r) => ROLES.includes(r))) return null;
  return ROLES.filter((r) => list.includes(r));
}
/** wh: the storekeeper's ticks as Management saved them (`db.rolePerms.warehouse`), else where they start. */
function warehouseTicks(rolePerms) {
  const saved = rolePerms && Array.isArray(rolePerms.warehouse) ? rolePerms.warehouse : null;
  return saved ? WH_TICK_IDS.filter((id) => saved.includes(id)) : WH_TICKS.filter((t) => t.start).map((t) => t.id);
}
/** A role's permissions: the code's list; the storekeeper's from Management's ticks (wh:). */
const rolePermsOf = (role, rolePerms) => (role === 'warehouse' ? [...WH_BASE, ...warehouseTicks(rolePerms)] : ROLE_PERMS[role] || []);
/**
 * A person's permissions. `ctx` (wh:): { rolePerms (db.rolePerms: the storekeeper's ticks), extraPerms (the person's
 * staff[].extraPerms: issuing, for an Operations person Management ticked) }. Without it: the starting ticks, no extras.
 */
const permsOf = (roles, ctx = null) => {
  const set = new Set(roles.flatMap((r) => rolePermsOf(r, ctx && ctx.rolePerms)));
  const extra = ctx && Array.isArray(ctx.extraPerms) ? ctx.extraPerms : [];
  if (roles.includes('operations')) for (const p of extra) if (COVER_PERMS.includes(p)) for (const q of [p, ...(COVER_WITH[p] || [])]) set.add(q);
  return set;
};
/** wh: what permsOf needs from the shop's data for one staff record. */
const permCtx = (db, u) => ({ rolePerms: (db && db.rolePerms) || null, extraPerms: (u && u.extraPerms) || null });
/** The one role older screens and checks look at: 'owner' when the person is one. */
const mainRole = (roles) => (roles.includes('owner') ? 'owner' : roles[0] || 'none');

const L = (en, ar) => ({ en, ar });
// METHOD + route path -> what it needs. perm null: anyone signed in. approve: an owner approves it first
// (for everyone else). label: how it reads in the approvals list and the activity log.
const ROUTES = {
  'GET /api/admin/session': { perm: null },
  'GET /api/admin/approvals': { perm: null },
  'POST /api/admin/approvals/:id/approve': { perm: 'approvals', label: L('Approved a change', 'وافق على تعديل') },
  'POST /api/admin/approvals/:id/reject': { perm: 'approvals', label: L('Refused a change', 'رفض تعديل') },
  'DELETE /api/admin/approvals/:id': { perm: null, label: L('Withdrew a change', 'سحب تعديل') },
  'GET /api/admin/activity': { perm: null },
  // The dashboard's "Today" and its one search box (QA #67): each part only for the people its screen is for.
  'GET /api/admin/today': { perm: null },
  // «بلّغ الفريق التقني» (#386, build must 1): every login may report and read its own reports (the emergency login
  // too); Management's list «بلاغات الفريق» is Management's only. Pictures: the report's own person or Management.
  'POST /api/admin/reports': { perm: null, limit: '64kb', label: L('Sent a report to the tech team', 'بعت بلاغ للفريق التقني') },
  'PUT /api/admin/reports/:no/pics/:n': { perm: null, quiet: true },
  'GET /api/admin/reports/mine': { perm: null },
  'GET /api/admin/reports/mine/:no': { perm: null },
  'POST /api/admin/reports/mine/:no/seen': { perm: null, quiet: true },
  'GET /api/admin/reports/pics/:no/:n': { perm: null },
  'GET /api/admin/reports': { perm: 'owner-only' },
  'GET /api/admin/reports/all/:no': { perm: 'owner-only' },
  'GET /api/admin/search': { perm: null },
  'PUT /api/admin/me/password': { perm: null, noBody: true, label: L('Changed own password', 'غيّر كلمة السر بتاعته') },

  // Review (proofs a person checks) and orders
  'GET /api/admin/review': { perm: 'review.view' },
  'POST /api/admin/items/:itemId/review': { perm: 'review.work', label: L('Review decision', 'قرار مراجعة') },
  'PUT /api/admin/items/:itemId/replacement/:side': { perm: 'review.work', label: L('Replaced a print file', 'استبدل ملف طباعة') },
  // The shop edits the customer's design in the editor: to the customer for approval (daily work), or printed without
  // asking (an owner's decision: held for an owner's approval when anyone else asks).
  'POST /api/admin/items/:itemId/shop-edit': { perm: 'review.work', label: L('Edited the design and sent it to the customer', 'عدّل التصميم وبعته للعميل يوافق عليه') },
  'POST /api/admin/items/:itemId/shop-edit/print': { perm: 'review.work', approve: true, label: L('Edited the design to print without asking the customer', 'عدّل التصميم للطباعة من غير ما يسأل العميل') },
  'PUT /api/admin/items/:itemId/photo/:n': { perm: 'review.work', noBody: true, label: L('Replaced a photo', 'استبدل صورة') },
  'POST /api/admin/items/:itemId/resend-proof': { perm: 'review.work', label: L('Sent the proof again', 'بعت البروفة تاني') },
  'GET /api/admin/queue': { perm: 'orders.view' },
  'GET /api/admin/orders': { perm: 'orders.view' },
  // A 30-minute link to the order page as the customer sees it (amounts only for people allowed them).
  'POST /api/admin/orders/:orderId/team-view': { perm: 'orders.view', quiet: true, noBody: true },
  'PATCH /api/admin/orders/:orderId/shipment': { perm: 'orders.work', label: L('Shipping details', 'بيانات الشحن') },
  'PATCH /api/admin/items/:itemId/again': { perm: 'orders.work', label: L('A piece made again: shipped or delivered', 'قطعة اتعملت تاني: اتشحنت أو اتسلمت') },
  // (Paid in advance and marked paid with nothing typed: a team member's waits; src/app.js APPROVAL_CHECKS.)
  // Gifts from Management (owner's plan, 29 Nov): Management only.
  'POST /api/admin/orders/:orderId/gifts': { perm: 'owner-only', limit: '2kb', label: L('Added a gift to an order', 'ضاف هدية لطلب') },
  'DELETE /api/admin/orders/:orderId/gifts/:id': { perm: 'owner-only', label: L('Took a gift off an order', 'شال هدية من طلب') },
  'PATCH /api/admin/orders/:orderId/gifts/:id': { perm: 'owner-only', limit: '2kb', label: L('Changed the card of a gift', 'غيّر كلام كارت هدية') },
  'GET /api/admin/gifts/estimate': { perm: 'owner-only' },
  // Customers' problem reports (Get help, owner's option B, 29 Nov): seen with the orders, answered by those who work them.
  'GET /api/admin/problems': { perm: 'orders.view' },
  'GET /api/admin/items/:itemId/names': { perm: 'orders.view' }, // (#337 R2: an item's names list, for the remake's step and the check)
  'GET /api/admin/orders/:orderId/problems/:pid/photos/:n': { perm: 'orders.view' },
  'PATCH /api/admin/orders/:orderId/problems/:pid': { perm: 'orders.work', limit: '4kb', label: L('Customer problem', 'مشكلة عميل') },
  'PATCH /api/admin/orders/:orderId/payment': { perm: 'payments', approve: true, label: L('Payment status', 'حالة الدفع') },
  // Where customers send a transfer: the owner's own details (a changed number would send customers' money elsewhere).
  'GET /api/admin/pay-settings': { perm: 'payments' },
  'PUT /api/admin/pay-settings': { perm: 'owner-only', limit: '2kb', label: L('Payment details (wallet, InstaPay)', 'بيانات الدفع (المحفظة وإنستاباي)') },
  // Cancel and refund (an owner's, or waiting for one) and the team's notes on an order (QA #9).
  'POST /api/admin/orders/:orderId/cancel': { perm: 'orders.work', approve: true, limit: '2kb', label: L('Cancel an order', 'إلغاء طلب') },
  'POST /api/admin/orders/:orderId/uncancel': { perm: 'owner-only', label: L('Bring back a cancelled order', 'رجوع طلب ملغي') },
  'POST /api/admin/orders/:orderId/refunds': { perm: 'payments', approve: true, limit: '2kb', label: L('Refund', 'استرجاع فلوس') },
  // Transfers (owner's decisions, 28 Nov: QA #30): the amount that arrived (a team member's more than 5% over waits for
  // Management: APPROVAL_CHECKS), "not received yet", the customer's screenshots; the wallet, credit by hand Management's.
  'DELETE /api/admin/orders/:orderId/payments/:n': { perm: 'owner-only', label: L('Took back a recorded transfer', 'شال تحويل متسجّل') },
  'DELETE /api/admin/orders/:orderId/refunds/:refundId': { perm: 'owner-only', label: L('Removed a refund', 'شال استرجاع') },
  'POST /api/admin/orders/:orderId/payments': { perm: 'payments', approve: true, limit: '1kb', label: L('Recorded a payment', 'سجّل دفعة') },
  'POST /api/admin/orders/:orderId/payments/not-found': { perm: 'payments', label: L('Transfer not found yet', 'التحويل لسه ما وصلش') },
  'GET /api/admin/orders/:orderId/proofs/:n': { perm: 'payments' },
  // (Money: for people who handle payments, not every Customers viewer. QA #65.)
  'GET /api/admin/wallets/:phone': { perm: 'payments' },
  'POST /api/admin/wallets/:phone': { perm: 'owner-only', limit: '2kb', label: L('Customer credit changed', 'رصيد عميل اتغيّر') },
  'POST /api/admin/orders/:orderId/notes': { perm: 'orders.view', limit: '2kb', label: L('Note on an order', 'ملاحظة على طلب') },
  'POST /api/admin/items/:itemId/redraw': { perm: 'production', label: L('Redrew a book', 'أعاد رسم كتاب') },
  'PATCH /api/admin/items/:itemId': { perm: 'production', label: L('Job status', 'حالة الشغل') },
  'GET /api/admin/files/:designId/:side': { perm: 'files' },
  'GET /api/admin/lanterns/:productId/workshop-pack.zip': { perm: 'files' },
  'POST /api/admin/items/:itemId/send': { perm: 'production', label: L('Sent a job to a printer or workshop', 'بعت شغل لمطبعة أو ورشة') },
  'POST /api/admin/items/send-batch': { perm: 'production', limit: '64kb', label: L('Sent several pieces to a printer or workshop', 'بعت كذا قطعة لمطبعة أو ورشة') }, // (#286)
  // Shelves and printing houses (owner's design, QA #42).
  'POST /api/admin/items/:itemId/house-back': { perm: 'production', label: L('A job came back from the printer or workshop', 'شغل رجع من المطبعة/الورشة') },
  // «عند المطابع والورش»: jobs at printing houses and workshops (Management's design, 30 Nov).
  'GET /api/admin/house-jobs': { perm: 'orders.view' },
  // «الإحصائيات» (Management, 30 Nov): the counts for everyone who sees orders; amounts only for those who see them.
  'GET /api/admin/stats': { perm: 'orders.view' },
  'GET /api/admin/stats/products/:productId': { perm: 'orders.view' },
  'GET /api/admin/stats.csv': { perm: 'orders.view' },
  'GET /api/admin/stats/houses/:houseId': { perm: 'orders.view' },
  // A job split between printers and workshops, by parts and steps (Management, 30 Nov).
  'PUT /api/admin/items/:itemId/plan': { perm: 'production', limit: '16kb', label: L('Work plan of a job (parts and steps)', 'خطة شغل (دفعات ومراحل)') },
  'POST /api/admin/items/:itemId/jobs/:jobId/check': { perm: 'production', limit: '8kb', label: L('Checked a part back from a printer or workshop', 'فحص دفعة رجعت من المطبعة/الورشة') }, // (Finance reads it too, with the costs)
  'POST /api/admin/items/:itemId/house-step': { perm: 'production', limit: '1kb', label: L('Step of a job at a printer or workshop', 'مرحلة شغل عند المطبعة/الورشة') },
  'POST /api/admin/items/:itemId/house-plan': { perm: 'production', limit: '1kb', label: L('Ready date or sample of a job at a printer or workshop', 'معاد أو عينة شغل عند المطبعة/الورشة') },
  'POST /api/admin/items/:itemId/house-note': { perm: 'production', limit: '4kb', label: L('Note on a job at a printer or workshop', 'ملاحظة على شغل عند المطبعة/الورشة') },
  'POST /api/admin/items/:itemId/house-sample': { perm: 'production', noBody: true, label: L('Sample photo from a printer or workshop', 'صورة عينة من المطبعة/الورشة') },
  'GET /api/admin/items/:itemId/house-sample/:n': { perm: 'orders.view' },
  'POST /api/admin/items/:itemId/house-sample-check': { perm: 'production', limit: '4kb', label: L('Checked a sample from a printer or workshop', 'فحص عينة من المطبعة/الورشة') },
  'POST /api/admin/orders/:orderId/shelf-emptied': { perm: 'production', label: L('Emptied a cancelled order\'s shelf', 'فضّى رف طلب ملغي') },
  'GET /api/admin/shelves': { perm: 'orders.view' },
  'PUT /api/admin/shelves': { perm: 'owner-only', limit: '1kb', label: L('Number of shelves', 'عدد الرفوف') },
  'GET /api/admin/dtf-items': { perm: 'production' },
  'POST /api/admin/dtf-film': { perm: 'production', label: L('Made a DTF film sheet', 'عمل شيت DTF') },
  // (Operations sends a film themselves, as every other job: Management, 4 Dec 2026, #296.)
  'POST /api/admin/dtf-film/send': { perm: 'production', label: L('Sent a DTF film to a printer', 'بعت فيلم DTF لمطبعة') },
  'GET /api/admin/houses': { perm: 'houses.view' },
  'POST /api/admin/houses': { perm: 'houses.edit', label: L('Added a printer or workshop', 'أضاف مطبعة/ورشة') },
  'PUT /api/admin/houses/:id': { perm: 'houses.edit', label: L('Changed a printer or workshop', 'عدّل مطبعة/ورشة') },
  'DELETE /api/admin/houses/:id': { perm: 'houses.edit', label: L('Removed a printer or workshop', 'شال مطبعة/ورشة') },
  'PUT /api/admin/product-houses': { perm: 'houses.edit', label: L('Printer or workshop for a product', 'مطبعة/ورشة لمنتج') },
  'PUT /api/admin/group-houses': { perm: 'houses.edit', label: L('Printer or workshop for a group of products', 'مطبعة/ورشة لمجموعة منتجات') },
  'PUT /api/admin/product-printers/:productId': { perm: 'houses.edit', label: L('Printers and workshops of a product', 'مطابع وورش منتج') },
  'POST /api/admin/product-printers': { perm: 'houses.edit', label: L('Printers and workshops of several products', 'مطابع وورش كذا منتج') },
  'GET /api/admin/items/:itemId/printers': { perm: 'production' },
  'GET /api/admin/customers': { perm: 'customers.view' },
  'POST /api/admin/customers/:id/reset-link': { perm: 'customers.contact', label: L('Password link for a customer', 'لينك كلمة سر لعميل') },
  'GET /api/admin/takedowns': { perm: 'rights' },
  'PATCH /api/admin/takedowns/:id': { perm: 'rights', label: L('Rights request', 'طلب حقوق') },

  // Products and ready designs
  'GET /api/admin/catalog': { perm: 'catalog.view' },
  'GET /api/admin/catalog/:id': { perm: 'catalog.view' },
  'PUT /api/admin/catalog/:id': { perm: 'catalog.edit', approve: true, limit: '200kb', label: L('Edit a product', 'تعديل منتج') },
  'POST /api/admin/catalog': { perm: 'catalog.edit', approve: true, limit: '200kb', label: L('New product', 'منتج جديد') },
  'DELETE /api/admin/catalog/:id': { perm: 'catalog.edit', approve: true, label: L('Product back to the original', 'رجوع المنتج للأصل') },
  'POST /api/admin/catalog/:id/photos': { perm: 'catalog.edit', approve: true, raw: '15mb', label: L('Add a product photo', 'إضافة صورة منتج') },
  'PUT /api/admin/catalog/:id/photos': { perm: 'catalog.edit', approve: true, limit: '8kb', label: L('Product photos order', 'ترتيب صور المنتج') },
  'DELETE /api/admin/catalog/:id/photos/:photoId': { perm: 'catalog.edit', approve: true, label: L('Delete a product photo', 'مسح صورة منتج') },
  // Cups and tumblers made from measurements (src/photo-product-routes.js). "Dimensions checked"
  // (POST /api/admin/catalog/:id/drinkware/check) is not listed: it is the owners' own.
  'POST /api/admin/photo-products/from-measurements': { perm: 'catalog.edit', approve: true, limit: '16kb', label: L('New product from measurements', 'منتج جديد من المقاسات') },
  'PUT /api/admin/catalog/:id/drinkware': { perm: 'catalog.edit', approve: true, limit: '16kb', label: L('Product measurements', 'مقاسات منتج') },
  'GET /api/admin/catalog/:id/template.svg': { perm: 'catalog.view' },
  'GET /api/admin/catalog/:id/template.pdf': { perm: 'catalog.view' },
  'GET /api/admin/catalog/:id/spec.pdf': { perm: 'catalog.view' },
  // New product from photos (slice 2): a private photo session (db.productShoots), saved after every step without
  // approval; only making the product from it waits for an owner.
  'GET /api/admin/photo-products/card.pdf': { perm: 'catalog.view' },
  'GET /api/admin/photo-products': { perm: 'catalog.view' },
  'GET /api/admin/photo-products/:sid': { perm: 'catalog.view' },
  'POST /api/admin/photo-products': { perm: 'catalog.edit', limit: '1kb', label: L('Started a photo session for a new product', 'بدأ جلسة تصوير لمنتج جديد') },
  'PUT /api/admin/photo-products/:sid': { perm: 'catalog.edit', limit: '64kb', quiet: true, label: L('Photo session saved', 'حفظ جلسة التصوير') },
  'POST /api/admin/photo-products/:sid/shots/:view': { perm: 'catalog.edit', raw: '12mb', label: L('Photo session: a photo', 'جلسة التصوير: صورة') },
  'GET /api/admin/photo-products/:sid/files/:name': { perm: 'catalog.view' },
  'POST /api/admin/photo-products/:sid/cutout/:view': { perm: 'catalog.edit', label: L('Photo session: background removed', 'جلسة التصوير: شال الخلفية') },
  'POST /api/admin/photo-products/:sid/assets/:name': { perm: 'catalog.edit', raw: '4mb', label: L('Photo session: straightened photo', 'جلسة التصوير: الصورة المعدولة') },
  'POST /api/admin/photo-products/:sid/build': { perm: 'catalog.edit', label: L('Photo session: built', 'جلسة التصوير: اتجهزت') },
  'POST /api/admin/photo-products/:sid/product': { perm: 'catalog.edit', approve: true, limit: '4kb', label: L('New product from photos', 'منتج جديد من الصور') },
  'GET /api/admin/library': { perm: 'library.view' },
  'POST /api/admin/library': { perm: 'library.edit', approve: true, limit: '8kb', label: L('Publish a ready design', 'نشر تصميم جاهز') },
  'PATCH /api/admin/library': { perm: 'library.edit', approve: true, limit: '64kb', label: L('Ready designs', 'تصميمات جاهزة') },
  'PATCH /api/admin/library/:id': { perm: 'library.edit', approve: true, limit: '1kb', label: L('Ready design', 'تصميم جاهز') },
  'DELETE /api/admin/library/:id': { perm: 'library.edit', approve: true, label: L('Delete a ready design', 'مسح تصميم جاهز') },
  'POST /api/admin/library/uploads': { perm: 'uploads', label: L('Uploaded designs (zip)', 'رفع تصميمات (zip)') },
  'POST /api/admin/library/uploads/start': { perm: 'uploads', label: L('Started a zip upload', 'بدأ رفع zip') },
  'PUT /api/admin/library/uploads/:batch/piece': { perm: 'uploads', quiet: true },
  'POST /api/admin/library/uploads/:batch/finish': { perm: 'uploads', label: L('Finished a zip upload', 'خلّص رفع zip') },
  'GET /api/admin/library/uploads': { perm: 'uploads' },
  'GET /api/admin/library/uploads/:batch': { perm: 'uploads' },
  'DELETE /api/admin/library/uploads/:batch': { perm: 'uploads', label: L('Removed an upload', 'شال رفع') },
  'POST /api/admin/library/uploads/:batch/publish': { perm: 'uploads', approve: true, limit: '256kb', label: L('Publish uploaded designs', 'نشر التصميمات المرفوعة') },
  // Editable words in uploaded designs (src/words-routes.js): where each one is; try again, keep the original lettering.
  // Fonts added by the team (#351, Management 5 Dec 2026): Management adds at once, Catalogue through «الموافقات».
  'GET /api/admin/fonts': { perm: 'library.view' },
  'POST /api/admin/fonts': { perm: 'library.edit', approve: true, raw: '10mb', label: L('Add a font', 'إضافة خط') },
  'DELETE /api/admin/fonts/:id': { perm: 'library.edit', approve: true, label: L('Remove a font', 'شيل خط') },
  'GET /api/admin/library/words': { perm: 'library.view' },
  'POST /api/admin/library/:id/words': { perm: 'uploads', limit: '1kb', label: L('Words of an uploaded design', 'كلام تصميم مرفوع') },

  // Money
  'GET /api/admin/coupons': { perm: 'coupons.view' },
  'POST /api/admin/coupons': { perm: 'coupons.edit', approve: true, label: L('New coupon', 'كوبون جديد') },
  'PUT /api/admin/coupons/:id': { perm: 'coupons.edit', approve: true, label: L('Change a coupon', 'تعديل كوبون') },
  'DELETE /api/admin/coupons/:id': { perm: 'coupons.edit', approve: true, label: L('Delete a coupon', 'مسح كوبون') },
  'GET /api/admin/pricing': { perm: 'accounts.view' },
  'PUT /api/admin/pricing/:productId': { perm: 'costs.edit', approve: true, label: L('Prices and costs of a product', 'أسعار وتكاليف منتج') },
  'GET /api/admin/accounts': { perm: 'accounts.view' },
  'GET /api/admin/accounts.csv': { perm: 'accounts.view' },
  'PUT /api/admin/accounts/settings': { perm: 'costs.edit', approve: true, label: L('Shipping cost (accounts)', 'تكلفة الشحن (الحسابات)') },
  // What customers pay for delivery: an owner's decision (a staff member's change waits for one. QA #16).
  'GET /api/admin/delivery-prices': { perm: 'accounts.view' },
  'PUT /api/admin/delivery-prices': { perm: 'costs.edit', approve: true, label: L('Delivery prices for customers', 'أسعار التوصيل للعملاء') },
  'PATCH /api/admin/items/:itemId/cost': { perm: 'costs.edit', approve: true, label: L('Actual cost of a job', 'التكلفة الفعلية لشغلانة') },
  'PATCH /api/admin/orders/:orderId/shipping-cost': { perm: 'costs.edit', approve: true, label: L('Actual shipping cost', 'تكلفة الشحن الفعلية') },
  'POST /api/admin/expenses': { perm: 'expenses.edit', approve: true, label: L('New expense', 'مصروف جديد') },
  'DELETE /api/admin/expenses/:id': { perm: 'expenses.edit', approve: true, label: L('Delete an expense', 'مسح مصروف') },
  // Suppliers and printing houses (the finance panel, owner's plan 29 Nov): a bill or a payment by a team member goes
  // through at once up to the limit Management set; more waits for Management (src/app.js APPROVAL_CHECKS).
  'GET /api/admin/parties': { perm: 'payables' },
  'GET /api/admin/parties/:id': { perm: 'payables' },
  'GET /api/admin/parties/:id/statement.csv': { perm: 'payables' },
  'POST /api/admin/parties': { perm: 'payables', limit: '4kb', label: L('New supplier', 'مورد جديد') },
  'PUT /api/admin/parties/:id': { perm: 'payables', limit: '4kb', label: L('Supplier, printer or workshop details', 'بيانات مورد أو مطبعة/ورشة') },
  'POST /api/admin/parties/:id/statement-link': { perm: 'payables', label: L('Shared a statement', 'بعت كشف حساب') },
  'POST /api/admin/bills': { perm: 'payables', approve: true, limit: '64kb', label: L('Purchase bill', 'فاتورة شراء') },
  'POST /api/admin/bills/read': { perm: 'payables', limit: '30mb', label: L('Read a bill from its photo', 'قرا فاتورة بالصورة') },
  'GET /api/admin/bills/photos/:readId/:n': { perm: 'payables' },
  'GET /api/admin/parties/:id/bill-names': { perm: 'payables' },
  'POST /api/admin/parties/:id/bill-names/forget': { perm: 'payables', limit: '2kb', label: L('Removed a learned bill name', 'شال اسم متعلّم من الفواتير') },
  'DELETE /api/admin/bills/:id': { perm: 'payables', approve: true, label: L('Cancelled a purchase bill', 'لغى فاتورة شراء') },
  'POST /api/admin/supplier-payments': { perm: 'payables', approve: true, limit: '4kb', label: L('Paid a supplier', 'دفع لمورد') },
  'DELETE /api/admin/supplier-payments/:id': { perm: 'owner-only', label: L('Took back a supplier payment', 'شال دفعة لمورد') },
  // Taken back by Management only (owner's decision, 29 Nov), like a supplier payment.
  'DELETE /api/admin/supplier-returns/:id': { perm: 'owner-only', label: L('Took back a return or discount', 'شال مرتجع أو خصم') },
  'DELETE /api/admin/cash/moves/:id': { perm: 'owner-only', label: L('Took back a cash book entry', 'شال حركة من الخزنة والبنوك') },
  'DELETE /api/admin/stock/waste/:id': { perm: 'owner-only', label: L('Took back waste', 'شال هالك') },
  'DELETE /api/admin/stock/counts/:id': { perm: 'owner-only', label: L('Took back a stock count', 'شال جرد صنف') },
  'POST /api/admin/supplier-returns': { perm: 'payables', approve: true, limit: '4kb', label: L('Return or discount from a supplier', 'مرتجع أو خصم من مورد') },
  'GET /api/admin/cash': { perm: 'cash' },
  'POST /api/admin/cash/moves': { perm: 'cash', approve: true, limit: '4kb', label: L('Cash book', 'الخزنة والبنوك') },
  'PUT /api/admin/cash/places': { perm: 'owner-only', limit: '8kb', label: L('Cash places', 'أماكن الفلوس') },
  'GET /api/admin/finance/settings': { perm: 'payables' },
  // Part 2: the printing houses' price lists and the jobs on their accounts.
  'GET /api/admin/houses/:id/prices': { perm: 'payables' },
  'GET /api/admin/houses/:id/finish-prices': { perm: 'payables' }, // (#340 F3, part d)
  // Part 3: materials and stock (counts and waste by Operations and Finance; the prices and recipes by Finance).
  'GET /api/admin/materials': { perm: 'stock' },
  'POST /api/admin/materials': { perm: 'payables', limit: '8kb', label: L('New stock item', 'صنف جديد') },
  'PUT /api/admin/materials/:id': { perm: 'payables', limit: '8kb', label: L('Stock item details', 'بيانات صنف') },
  'PUT /api/admin/recipes/:productId': { perm: 'payables', limit: '8kb', label: L('A product\'s blanks', 'الخامات السادة بتاعة منتج') },
  'POST /api/admin/stock/count': { perm: 'stock', limit: '2kb', label: L('Stock count', 'جرد صنف') },
  'POST /api/admin/stock/waste': { perm: 'stock', limit: '2kb', label: L('Waste', 'هالك') },
  // wh: «المخزن» (docs/warehouse/how-it-works.md §4): the screen for everyone with the warehouse (quantities and prices
  // only with their ticks: src/warehouse-routes.js takes them out); stock items and their supply mode; Management's
  // ticks and the Operations cover; the first count, which waits for Management when the storekeeper's tick says so.
  'GET /api/admin/warehouse': { perm: 'wh' },
  'GET /api/admin/warehouse/items/:id': { perm: 'wh' },
  'POST /api/admin/warehouse/items': { perm: 'wh.items', limit: '16kb', label: L('New stock item', 'صنف جديد') },
  'PUT /api/admin/warehouse/items/:id': { perm: 'wh.items', limit: '16kb', label: L('Stock item details', 'بيانات صنف') },
  'PUT /api/admin/warehouse/items/:id/modes': { perm: 'wh.mode', limit: '16kb', label: L('Supply mode of a stock item', 'طريقة توفير صنف') },
  'GET /api/admin/warehouse/ticks': { perm: 'owner-only' },
  'PUT /api/admin/warehouse/ticks': { perm: 'owner-only', limit: '2kb', label: L('The storekeeper\'s permissions', 'صلاحيات أمين المخزن') },
  'PUT /api/admin/warehouse/cover/:staffId': { perm: 'owner-only', limit: '1kb', label: L('Issuing when the storekeeper is away', 'الصرف في غياب أمين المخزن') },
  // (wh: phase 2, several places of ours (W-82 … W-90): «الأماكن» and who works where are Management's alone.)
  'GET /api/admin/warehouse/places': { perm: 'owner-only' },
  'POST /api/admin/warehouse/places': { perm: 'owner-only', limit: '2kb', label: L('New warehouse place', 'مكان جديد للمخزن') },
  'PUT /api/admin/warehouse/places/:id': { perm: 'owner-only', limit: '2kb', label: L('A warehouse place\'s name and address', 'اسم وعنوان مكان من أماكن المخزن') },
  'POST /api/admin/warehouse/places/:id/production': { perm: 'owner-only', limit: '1kb', label: L('The sending place', 'مكان التسليم') }, // wh: was «مكان الإنتاج» (no printing in house, picture 6a)
  'POST /api/admin/warehouse/places/:id/archive': { perm: 'owner-only', limit: '1kb', label: L('A warehouse place archived', 'أرشفة مكان من أماكن المخزن') },
  'PUT /api/admin/warehouse/places-of/:staffId': { perm: 'owner-only', limit: '2kb', label: L('Which places someone works in', 'الأماكن اللي بيشتغل فيها') },
  // (wh: phase 2, stage 2: transfers between our places (W-85, W-90): sent by whoever issues at the sending place,
  // counted by whoever receives at the receiving place (src/warehouse-routes.js checks the place); a gap is Management's.)
  'GET /api/admin/warehouse/transfers': { perm: 'wh' },
  'GET /api/admin/warehouse/transfers/:id': { perm: 'wh' },
  'POST /api/admin/warehouse/transfers': { perm: 'wh.issue', limit: '16kb', label: L('Transfer between our places', 'تحويل بين أماكننا') },
  'POST /api/admin/warehouse/transfers/:id/cancel': { perm: 'wh.issue', limit: '1kb', label: L('Cancelled a transfer', 'لغى تحويل') },
  'POST /api/admin/warehouse/transfers/:id/receive': { perm: 'wh.receive', limit: '16kb', label: L('Received a transfer', 'استلم تحويل') },
  'POST /api/admin/warehouse/transfers/:id/decide': { perm: 'approvals', limit: '1kb', label: L('Decided a transfer\'s gap', 'قرر فرق تحويل') },
  // (wh: phase 2, stage 4: refill suggestions (anyone in «المخزن»; the screen says who sends), and an item's minimums
  // per place: Management, or whoever may add and edit stock items, W-90 point 7.)
  'GET /api/admin/warehouse/refills': { perm: 'wh' },
  'PUT /api/admin/warehouse/items/:id/minimums': { perm: 'wh.items', limit: '32kb', label: L('Place minimums of a stock item', 'الحد الأدنى لكل مكان لصنف') },
  'POST /api/admin/warehouse/opening': { perm: 'wh.count', approve: true, limit: '64kb', label: L('The first count (opening stock)', 'الجرد الأول (رصيد البداية)') },
  // (wh: stage 2: receipt notes and matching a bill to one; issuing to production, «اتصرف بدون إذن» confirmed, bulk
  // issue; the to-buy list. Goods before their bill also need «يستلم قبل ما الفاتورة تتسجل», checked in the route.)
  'GET /api/admin/warehouse/receipts': { perm: 'wh' },
  'POST /api/admin/warehouse/receipts': { perm: 'wh.receive', limit: '64kb', label: L('Goods received (receipt note)', 'استلام بضاعة (إذن استلام)') },
  'POST /api/admin/warehouse/receipts/:id/match': { perm: 'wh.receive', limit: '1kb', label: L('A bill matched to a receipt note', 'مطابقة فاتورة مع إذن استلام') },
  'POST /api/admin/warehouse/receipts/:id/cancel': { perm: 'wh.receive', limit: '1kb', label: L('Cancelled a receipt note', 'لغى إذن استلام') }, // wh: #294, one's own note the same day
  'POST /api/admin/warehouse/receipts/:id/fix': { perm: 'wh.receive', approve: true, limit: '64kb', label: L('Correction of a receipt note', 'تصحيح إذن استلام') }, // wh: card 22, waits for Management
  'POST /api/admin/warehouse/bills/:id/wait': { perm: 'payables', limit: '1kb', label: L('A bill\'s shortage: the supplier sends the rest', 'نقص فاتورة: المورد هيبعت الباقي') }, // wh: W-76, whoever keeps the bills
  'GET /api/admin/warehouse/out': { perm: 'wh' },
  'POST /api/admin/warehouse/issue': { perm: 'wh.issue', limit: '1kb', label: L('Issue to production', 'إذن صرف للتشغيل') },
  'POST /api/admin/warehouse/issue/confirm': { perm: 'wh.issue', limit: '1kb', label: L('Used without a note, confirmed', 'تأكيد صرف من غير إذن') },
  'POST /api/admin/warehouse/noslip/confirm': { perm: 'wh.workshop', limit: '1kb', label: L('Done with no slip: the slip made after the fact', 'خلصت من غير إيصال: إيصال بعد التسليم') }, // wh:
  'POST /api/admin/warehouse/noslip/not-ours': { perm: 'wh.workshop', limit: '1kb', label: L('Done with no slip: not from our shelf', 'خلصت من غير إيصال: مش من رفنا') }, // wh:
  'POST /api/admin/warehouse/bulk': { perm: 'wh.bulk', limit: '16kb', label: L('Production supplies and packaging out', 'صرف مستلزمات إنتاج وتغليف') },
  // W-95 (owner, 3 Dec 2026): blanks vs production supplies, and returned ready-made pieces (Management only decides).
  'POST /api/admin/warehouse/bulk/back': { perm: 'wh.bulk', limit: '16kb', label: L('Production supplies given back by a printer or workshop', 'مستلزمات إنتاج رجعت من مطبعة أو ورشة') },
  'PUT /api/admin/warehouse/items/:id/kind': { perm: 'wh.items', limit: '1kb', label: L('Kind of a stock item', 'نوع صنف') },
  'POST /api/admin/warehouse/returns/:id/decide': { perm: 'owner-only', limit: '1kb', label: L('Decided a returned piece', 'قرار في مرتجع') },
  'POST /api/admin/warehouse/items/:id/ready-waste': { perm: 'owner-only', limit: '1kb', label: L('A returned ready-made piece made waste', 'منتج جاهز مرتجع اتعمل هالك') },
  'GET /api/admin/warehouse/tobuy': { perm: 'wh' },
  // wh: stage 3, our blanks at printers & workshops (the gap is always Management's: W-10).
  'GET /api/admin/warehouse/workshops': { perm: 'wh' },
  'GET /api/admin/warehouse/handover/plan': { perm: 'wh' },
  // wh: the send panel's «الخامة اللي رايحة معاها» (picture ni-w1a); stage 2 (proposal 15): whoever sends without the
  // tick sees it too, and the slip waits for the place's storekeeper.
  'GET /api/admin/warehouse/send-slip': { perm: 'wh' },
  'POST /api/admin/warehouse/handovers/:id/hand': { perm: 'wh.workshop', limit: '1kb', label: L('Handed over a slip made with a send', 'سلّم إيصال اتعمل مع الإرسال') }, // wh: stage 2
  'POST /api/admin/warehouse/handovers': { perm: 'wh.workshop', limit: '16kb', label: L('Handed pieces over to a printer or workshop', 'سلّم قطع لمطبعة أو ورشة') },
  'POST /api/admin/warehouse/handovers/:id/cancel': { perm: 'wh.workshop', limit: '1kb', label: L('Cancelled a hand-over to a printer or workshop', 'لغى تسليم لمطبعة أو ورشة') },
  'POST /api/admin/warehouse/handovers/:id/back': { perm: 'wh.workshop', limit: '16kb', label: L('Received pieces back from a printer or workshop', 'استلم قطع من مطبعة أو ورشة') },
  'POST /api/admin/warehouse/gaps/:id': { perm: 'approvals', limit: '8kb', label: L('Decided a printer\'s or workshop\'s gap', 'قرر فرق مطبعة/ورشة') },
  // wh: no printing in house (picture ni-w4a): a gap is booked to its printer or workshop at once; Management changes it.
  'POST /api/admin/warehouse/gaps/:id/change': { perm: 'approvals', limit: '8kb', label: L('Changed a printer\'s or workshop\'s gap', 'غيّر فرق مطبعة/ورشة') },
  'GET /api/admin/warehouse/gaps': { perm: 'approvals' },
  'POST /api/admin/warehouse/notes/:id/photos': { perm: 'wh', noBody: true, label: L('Added a photo to a warehouse note', 'حط صورة على إذن مخزن') },
  'GET /api/admin/warehouse/notes/:id/photos/:n': { perm: 'wh' },
  // wh: stage 4, control: blind counts and waste (every storekeeper's; a difference or waste waits for Management when
  // the person's flag says so), customer returns, ready-made pieces; Management's decisions (W-48 to W-53).
  'GET /api/admin/warehouse/counts': { perm: 'wh' },
  'GET /api/admin/warehouse/counts/:id': { perm: 'wh' },
  'POST /api/admin/warehouse/counts': { perm: 'wh.count', limit: '64kb', label: L('Started a stock count', 'بدأ جرد') },
  'POST /api/admin/warehouse/counts/:id/lines': { perm: 'wh.count', limit: '256kb', label: L('Counted stock lines', 'جرد سطور') },
  'POST /api/admin/warehouse/counts/:id/cancel': { perm: 'wh.count', limit: '1kb', label: L('Cancelled a stock count', 'لغى جرد') }, // wh: #226
  'POST /api/admin/warehouse/counts/:id/decide': { perm: 'approvals', limit: '64kb', label: L('Decided a count\'s differences', 'قرر فروق جرد') },
  'GET /api/admin/warehouse/waste': { perm: 'wh' },
  'POST /api/admin/warehouse/waste': { perm: 'wh.waste', limit: '16kb', label: L('Waste (warehouse)', 'هالك (المخزن)') },
  'POST /api/admin/warehouse/waste/:id/decide': { perm: 'approvals', limit: '2kb', label: L('Decided waste', 'قرر هالك') },
  'GET /api/admin/warehouse/returns': { perm: 'wh' },
  'POST /api/admin/warehouse/returns': { perm: 'wh.returns', limit: '8kb', label: L('Customer return', 'مرتجع عميل') },
  'GET /api/admin/warehouse/ready': { perm: 'wh' },
  'POST /api/admin/warehouse/ready': { perm: 'wh.issue', limit: '1kb', label: L('Issued a ready-made piece', 'صرف قطعة جاهزة') },
  'GET /api/admin/warehouse/approvals': { perm: 'approvals' },
  // wh: stage 5, QR labels (W-54, W-55); stage 6, reports (W-56 to W-60): the stock's value with the prices tick only.
  'GET /api/admin/warehouse/labels': { perm: 'wh.labels' },
  'GET /api/admin/warehouse/scan': { perm: 'wh' },
  'GET /api/admin/warehouse/reports/value': { perm: 'wh.prices' },
  'GET /api/admin/warehouse/reports/moves': { perm: 'wh' },
  'GET /api/admin/warehouse/reports/workshops': { perm: 'wh' },
  'GET /api/admin/warehouse/reports/slow': { perm: 'wh' },
  'GET /api/admin/warehouse/reports/count-sheet': { perm: 'wh.count' },
  'PUT /api/admin/houses/:id/prices': { perm: 'payables', limit: '64kb', label: L('Printer or workshop price list', 'قايمة أسعار مطبعة/ورشة') },
  'PUT /api/admin/houses/:id/finish-prices': { perm: 'payables', limit: '64kb', label: L('Printer or workshop finish prices', 'أسعار تشطيبات مطبعة/ورشة') }, // (#340 F3, part d)
  'PATCH /api/admin/job-charges/:id': { perm: 'payables', approve: true, limit: '2kb', label: L('A job\'s cost at a printer or workshop', 'تكلفة شغل في مطبعة/ورشة') },
  // ni: «سجّل فاتورتهم» (N-7, Management 3 Dec 2026, #240 additions 4 to 6): a printer's or workshop's invoice matched to
  // its open jobs; what it adds to their account over the limit waits for Management (src/house-invoice-routes.js).
  'GET /api/admin/house-invoices': { perm: 'payables' },
  'GET /api/admin/house-invoices/:id/photo': { perm: 'payables' },
  'POST /api/admin/house-invoices': { perm: 'payables', approve: true, limit: '12mb', label: L('A printer\'s or workshop\'s invoice', 'فاتورة مطبعة/ورشة') },
  'POST /api/admin/house-invoices/:id/corrected': { perm: 'payables', limit: '1kb', label: L('A corrected invoice from a printer or workshop', 'فاتورة مصحّحة من مطبعة/ورشة') },
  'PUT /api/admin/finance/settings': { perm: 'owner-only', limit: '2kb', label: L('Finance settings', 'إعدادات الحسابات') },

  // The owner's own
  'GET /api/admin/staff': { perm: 'staff' },
  'POST /api/admin/staff': { perm: 'staff', label: L('Added a team member', 'أضاف حد للفريق') },
  'PATCH /api/admin/staff/:id': { perm: 'staff', label: L('Changed a team member', 'عدّل حد في الفريق') },
  'POST /api/admin/staff/:id/setup-link': { perm: 'staff', label: L('New set-up link', 'لينك تجهيز جديد') },
  'PUT /api/admin/staff/:id/password': { perm: 'staff', noBody: true, label: L('Set a team member\'s password', 'غيّر كلمة سر حد في الفريق') },
  'DELETE /api/admin/staff/:id': { perm: 'staff', label: L('Removed a team member', 'شال حد من الفريق') },
  // Backups: the whole data folder (every customer's details): owners only.
  'GET /api/admin/backups': { perm: 'backup' },
  'POST /api/admin/backups': { perm: 'backup', noBody: true, label: L('Made a backup', 'عمل نسخة احتياطية') },
  'POST /api/admin/backups/:name/link': { perm: 'backup', noBody: true, label: L('Downloaded a backup', 'نزّل نسخة احتياطية') },
  'DELETE /api/admin/backups/:name': { perm: 'backup', label: L('Deleted a backup', 'مسح نسخة احتياطية') },
  'GET /api/admin/preview': { perm: 'preview' },
  'PUT /api/admin/preview': { perm: 'preview', label: L('Private preview on/off', 'المعاينة الخاصة تشغيل/إيقاف') },
  'POST /api/admin/preview/people': { perm: 'preview', label: L('Invited someone', 'دعا حد') },
  'PATCH /api/admin/preview/people/:id': { perm: 'preview', label: L('Changed an invitation', 'عدّل دعوة') },
  'DELETE /api/admin/preview/people/:id': { perm: 'preview', label: L('Removed an invitation', 'شال دعوة') },
  'GET /api/admin/notifications': { perm: 'settings' },
  'POST /api/admin/notifications/test': { perm: 'settings', label: L('Test message', 'رسالة تجربة') },
  'PUT /api/admin/library/settings': { perm: 'settings', label: L('Text-only designs setting', 'إعداد تصميمات الكلام بس') },
  // «التسويق» (Management, 1 Dec 2026, #139; src/marketing-routes.js): the tab for Management and the «التسويق» role; its
  // tools («الأدوات»: Google Analytics) Management's alone.
  'GET /api/admin/marketing': { perm: 'marketing.view' },
  'GET /api/admin/marketing.csv': { perm: 'marketing.view' },
  'GET /api/admin/marketing/settings': { perm: 'marketing.view' },
  // (Stage 2: carts and customers; mobiles and the value in profit only for Management.)
  'GET /api/admin/marketing/customers': { perm: 'marketing.view' },
  // (Stage 3: campaign links, their QR codes and influencers: the «التسويق» role works on them, decision 4.)
  'GET /api/admin/marketing/links': { perm: 'marketing.view' },
  'POST /api/admin/marketing/links': { perm: 'marketing.view', limit: '2kb', label: L('New campaign link', 'رابط حملة جديد') },
  'DELETE /api/admin/marketing/links/:code': { perm: 'marketing.view', label: L('Stopped a campaign link', 'وقّف رابط حملة') },
  'GET /api/admin/marketing/links/:code/qr.png': { perm: 'marketing.view' },
  // (Coupon results on «الكوبونات»'s rows: for everyone who sees coupons.)
  'GET /api/admin/marketing/coupons': { perm: 'coupons.view' },
  'POST /api/admin/marketing/partners': { perm: 'marketing.view', limit: '2kb', label: L('New influencer', 'مؤثر جديد') },
  'PATCH /api/admin/marketing/partners/:id': { perm: 'marketing.view', limit: '2kb', label: L('Changed an influencer', 'عدّل مؤثر') },
  'PUT /api/admin/marketing/settings': { perm: 'owner-only', limit: '1kb', label: L('Marketing tools (Google Analytics)', 'أدوات التسويق (جوجل أناليتكس)') },
  // Stage 4, messages (src/marketing-messages.js): the role sends offers and marks a WhatsApp «وقف»; the licence number
  // and the cart reminder's switches are settings (Management only, above).
  'GET /api/admin/marketing/messages': { perm: 'marketing.view' },
  'POST /api/admin/marketing/offers': { perm: 'marketing.view', limit: '8kb', label: L('Offer message sent', 'رسالة عروض اتبعتت') },
  'POST /api/admin/marketing/offers/test': { perm: 'marketing.view', limit: '8kb', label: L('Offer message: a test to myself', 'رسالة عروض: تجربة لنفسي') },
  'GET /api/admin/marketing/offers/:id': { perm: 'marketing.view' },
  'POST /api/admin/marketing/offers/:id/wa': { perm: 'marketing.view', limit: '1kb' },
  'POST /api/admin/marketing/consent/stop': { perm: 'marketing.view', limit: '1kb', label: L('Messages stopped for a customer', 'وقف الرسائل لعميل') },
  'POST /api/admin/marketing/carts/wa': { perm: 'marketing.view', limit: '1kb' },
  // Stage 5, occasions (src/marketing-occasions.js): the role sees them and uses their buttons; Management changes them.
  'GET /api/admin/marketing/occasions': { perm: 'marketing.view' },
  'POST /api/admin/marketing/occasions': { perm: 'owner-only', limit: '4kb', label: L('New occasion', 'موسم جديد') },
  'PUT /api/admin/marketing/occasions/:id': { perm: 'owner-only', limit: '4kb', label: L('Changed an occasion', 'عدّل موسم') },
  'DELETE /api/admin/marketing/occasions/:id': { perm: 'owner-only', label: L('Removed an occasion', 'شال موسم') },
  // acct: «الدفاتر» (Management's plan, 1 Dec 2026, #142; src/acct-routes.js). Stage 1: the books, reports, setup.
  'GET /api/admin/books/home': { perm: 'books.view' },
  'GET /api/admin/books/report': { perm: 'books.view' },
  'GET /api/admin/books/lines': { perm: 'books.view' },
  'GET /api/admin/books/accounts': { perm: 'books.view' },
  'GET /api/admin/books/excel': { perm: 'books.view' },
  'GET /api/admin/books/setup': { perm: 'books.setup' },
  'PUT /api/admin/books/opening': { perm: 'books.setup', limit: '16kb', label: L('Books: start date and opening balances', 'الدفاتر: يوم البداية وأرصدة البداية') },
  'PUT /api/admin/books/categories': { perm: 'books.setup', limit: '16kb', label: L('Books: expense categories', 'الدفاتر: بنود المصروفات') },
  'PUT /api/admin/books/lock': { perm: 'books.setup', limit: '1kb', label: L('Books: month lock', 'الدفاتر: قفل الشهور') },
  'POST /api/admin/books/manual': { perm: 'books.setup', limit: '8kb', label: L('Books: manual entry', 'الدفاتر: قيد يدوي') },
  'DELETE /api/admin/books/manual/:id': { perm: 'books.setup', label: L('Books: cancelled a manual entry', 'الدفاتر: لغى قيد يدوي') },
  'POST /api/admin/books/monthly/:id/confirm': { perm: 'expenses.edit', approve: true, limit: '2kb', label: L('Confirmed a monthly expense', 'أكّد مصروف شهري') },
  'POST /api/admin/books/monthly/:id/skip': { perm: 'books.setup', limit: '1kb', label: L('Skipped a monthly expense', 'فوّت مصروف شهري') },
  'POST /api/admin/expenses/:id/paid': { perm: 'expenses.edit', approve: true, limit: '1kb', label: L('An expense paid', 'مصروف اتدفع') },
  // acct: stage 2, receipts (Management and Finance; photos also for a box holder's own box, checked in the route).
  'GET /api/admin/books/receipts': { perm: 'books.view' },
  'GET /api/admin/books/receipts/:no': { perm: 'books.view' },
  'POST /api/admin/books/receipts': { perm: 'books.edit', approve: true, limit: '4kb', label: L('Receipt written by hand', 'إيصال بالإيد') },
  'DELETE /api/admin/books/receipts/:no': { perm: 'owner-only', label: L('Cancelled a receipt written by hand', 'لغى إيصال بالإيد') },
  'POST /api/admin/books/receipts/:no/photos': { perm: null, raw: '6mb', label: L('A photo on a receipt', 'صورة على إيصال') },
  'GET /api/admin/books/receipts/:no/photos/:n': { perm: null },
  'DELETE /api/admin/books/receipts/:no/photos/:n': { perm: null, label: L('Removed a photo from a receipt', 'شال صورة من إيصال') },
  // acct: stage 2, sub-boxes: Management reviews (boxes.review); Finance reads; a holder uses only their own («صندوقي»).
  'GET /api/admin/books/boxes': { perm: 'books.view' },
  'POST /api/admin/books/boxes': { perm: 'boxes.review', limit: '2kb', label: L('New sub-box', 'صندوق فرعي جديد') },
  'POST /api/admin/books/boxes/:id/refill': { perm: 'boxes.review', limit: '1kb', label: L('Refilled a sub-box', 'زوّد صندوق فرعي') },
  'POST /api/admin/books/boxes/:id/close': { perm: 'boxes.review', limit: '1kb', label: L('Closed a sub-box', 'قفل صندوق فرعي') },
  'POST /api/admin/books/box-expenses/:id/approve': { perm: 'boxes.review', limit: '1kb', label: L('Approved a box expense', 'اعتمد مصروف صندوق') },
  'POST /api/admin/books/box-expenses/:id/reject': { perm: 'boxes.review', limit: '1kb', label: L('Rejected a box expense', 'رفض مصروف صندوق') },
  'POST /api/admin/books/box-expenses/:id/decide': { perm: 'boxes.review', limit: '1kb', label: L('Decided a box expense over the limit', 'قرّر مصروف صندوق فوق الحد') },
  // acct: stage 3, cheques: Finance records them and moves them through their statuses (Management's answer C).
  'GET /api/admin/books/cheques': { perm: 'books.view' },
  'POST /api/admin/books/cheques': { perm: 'books.edit', approve: true, limit: '2kb', label: L('Recorded a cheque', 'سجّل شيك') },
  'POST /api/admin/books/cheques/:id/status': { perm: 'books.edit', limit: '1kb', label: L('A cheque\'s status', 'حالة شيك') },
  // acct: stage 4, payroll: Management only (salaries are private, D-7); «مرتبي» for the person themselves.
  'GET /api/admin/books/payroll': { perm: 'payroll' },
  'POST /api/admin/books/employees': { perm: 'payroll', limit: '2kb', label: L('New employee', 'موظف جديد') },
  'PUT /api/admin/books/employees/:id': { perm: 'payroll', limit: '2kb', label: L('Employee details', 'بيانات موظف') },
  'POST /api/admin/books/advances': { perm: 'payroll', limit: '1kb', label: L('An advance', 'سلفة') },
  'PUT /api/admin/books/payroll/:month': { perm: 'payroll', limit: '32kb', quiet: true, label: L('Salaries draft', 'مسودة المرتبات') },
  'POST /api/admin/books/payroll/:month/approve': { perm: 'payroll', limit: '1kb', label: L('Approved a month\'s salaries', 'اعتمد مرتبات شهر') },
  'POST /api/admin/books/payroll/:month/reopen': { perm: 'payroll', limit: '1kb', label: L('Reopened a month\'s salaries', 'فتح مرتبات شهر تاني') },
  'POST /api/admin/books/payroll/:month/pay': { perm: 'payroll', limit: '1kb', label: L('Paid salaries', 'دفع مرتبات') },
  'GET /api/admin/books/payroll/:month/slip/:employeeId.pdf': { perm: 'payroll' },
  'POST /api/admin/books/payroll/:month/slip/:employeeId/link': { perm: 'payroll', limit: '1kb', label: L('Payslip link for WhatsApp', 'لينك قسيمة للواتساب') },
  'GET /api/admin/books/myslips': { perm: null },
  // (Public: the payslip a signed WhatsApp link opens, no sign-in; checked by its token in src/acct-routes.js.)
  'GET /api/admin/payslip': { perm: null },
  'GET /api/admin/books/myslips/:month.pdf': { perm: null },
  // (Stage 5: «الشركاء والأصول», the year close and «ابدأ الدفاتر من جديد»: Management only, like the setup.)
  'GET /api/admin/books/partners': { perm: 'books.setup' },
  'POST /api/admin/books/assets': { perm: 'books.setup', limit: '2kb', label: L('New machine', 'أصل جديد') },
  'POST /api/admin/books/assets/:id/dispose': { perm: 'books.setup', limit: '1kb', label: L('Machine sold or thrown away', 'أصل اتباع أو اترمى') },
  'DELETE /api/admin/books/assets/:id': { perm: 'books.setup', label: L('Took back a machine', 'لغى أصل') },
  'PUT /api/admin/books/year-close': { perm: 'books.setup', limit: '1kb', label: L('Closed a year', 'قفل سنة') },
  'DELETE /api/admin/books/year-close/:year': { perm: 'books.setup', label: L('Reopened a year', 'فتح سنة تاني') },
  'POST /api/admin/books/start-again': { perm: 'books.setup', limit: '1kb', label: L('Started the books again', 'بدأ الدفاتر من جديد') },
  'GET /api/admin/books/mybox': { perm: null },
  'POST /api/admin/books/mybox/expenses': { perm: null, limit: '2kb', label: L('Expense from my box', 'مصروف من صندوقي') },
};
const routeOf = (method, routePath) => ROUTES[`${method === 'HEAD' ? 'GET' : method} ${routePath}`] || { perm: 'owner-only' };

// ---------- Amounts (hidden from people without orders.amounts) ----------
const MONEY_KEYS = new Set([
  'subtotal', 'discount', 'total', 'orderTotal', 'price', 'unitPrice', 'lineTotal', 'linePrice', 'costAtOrder',
  'actualCost', 'actualShipping', 'cost', 'costs', 'fee', 'expressFee', 'amount', 'prices', 'basePrice',
  'unitCost', 'owedUnit', 'stockValue', 'suppliers', 'recipeCosts', // (materials and stock: what they cost, and who sells them at what)
  'extraSidePrice', 'surcharge', 'packPrice', 'spent', 'profit', 'revenue', 'margin', 'shippingWaived', 'refunded',
  'coupon', // (its code often names the amount: SAVE10)
  'shotRead', // (what a customer's transfer screenshot says: the amounts in it)
  'owed', // (what we owe a printer or workshop, on «عند المطابع والورش»)
  'avgOrder', 'perPiece', // (the statistics: the average order, money per piece)
]);
const PAY_SHOWN = ['method', 'status', 'dueAt', 'paidAt', 'holdHours', 'payTo', 'payToAll', 'claim', 'notFound', 'proofs'];
/**
 * A copy without amounts: money keys dropped at any depth ('shipping' only when it is a number).
 * A list's own `total` (the answer's top level: how many there are) is a count and stays; an order's
 * total (an order answer has a subtotal beside it) is money, even with its items list next to it.
 */
function withoutAmounts(v, depth = 0) {
  if (depth > 12 || v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map((x) => withoutAmounts(x, depth + 1));
  const out = {};
  const listCount = depth === 0 && !('subtotal' in v) && Object.values(v).some(Array.isArray);
  for (const [k, x] of Object.entries(v)) {
    if (MONEY_KEYS.has(k) && !(k === 'total' && listCount)) continue;
    if (k === 'shipping' && typeof x === 'number') continue;
    // (A payment's money in every form, paid in advance: what was sent, what is left, the extra, the credit and its
    // record. Only how and where to pay, and its state, stay: the team link showed «٩٧٥» to Operations, 1 Dec 2026.)
    if (k === 'payment' && x && typeof x === 'object' && !Array.isArray(x)) { out[k] = PAY_SHOWN.reduce((o, f) => (f in x ? { ...o, [f]: withoutAmounts(x[f], depth + 1) } : o), {}); continue; }
    // (A book's drawing progress: its `total` is pages, not money. The work team read «خلص (١٢ من ٠ صفحة)». QA #100.)
    if (k === 'redraw' && x && typeof x === 'object' && !Array.isArray(x) && typeof x.status === 'string') { out[k] = { ...x }; continue; }
    out[k] = withoutAmounts(x, depth + 1);
  }
  return out;
}

/**
 * A copy without an order's secret keys (its customer link key, the cart's one-time key), at any depth:
 * the dashboard never needs them, and a key would open the customer's order page.
 */
const SECRET_KEYS = new Set(['linkKey', 'orderKey']);
function withoutSecrets(v, depth = 0) {
  if (depth > 12 || v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map((x) => withoutSecrets(x, depth + 1));
  // (Plain objects only: a Date, a Buffer and the like go to JSON as they are.)
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return v;
  const out = {};
  for (const [k, x] of Object.entries(v)) if (!SECRET_KEYS.has(k)) out[k] = withoutSecrets(x, depth + 1);
  return out;
}

// ---------- Running a kept request again, inside the app (no network) ----------
function socketPair() {
  let a = null;
  let b = null;
  const make = (other) => new Duplex({
    read() {},
    write(chunk, enc, cb) { other().push(chunk); cb(); },
    final(cb) { other().push(null); cb(); },
  });
  a = make(() => b);
  b = make(() => a);
  // (What http asks of a real socket; nothing to do on an in-memory one.)
  for (const x of [a, b]) {
    x.setTimeout = () => x;
    x.setNoDelay = () => x;
    x.setKeepAlive = () => x;
    x.ref = () => x;
    x.unref = () => x;
  }
  return [a, b];
}
/** Sends one request to the app as if it came in, and gives back { status, body (Buffer), type }. */
function replay(server, { method, url, headers = {}, body }) {
  return new Promise((resolve, reject) => {
    const [inner, outer] = socketPair();
    inner.remoteAddress = '127.0.0.1';
    server.emit('connection', inner);
    const data = body ? Buffer.from(body) : Buffer.alloc(0);
    const req = http.request({ method, path: url, headers: { ...headers, 'content-length': data.length, connection: 'close' }, createConnection: () => outer }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks), type: res.headers['content-type'] || '' }));
      res.on('error', reject);
    });
    req.on('error', reject);
    const timer = setTimeout(() => req.destroy(new Error('timeout')), 120e3);
    timer.unref();
    req.on('close', () => clearTimeout(timer));
    req.end(data);
  });
}

// ---------- Activity log: one line per change, in a file next to the data ----------
// (current: the old password when someone changes theirs.)
const REDACT = /pass|token|secret|hash|salt|^current$|^key$/i;
/** A short, safe copy of a request body for the log (passwords and tokens removed, long text cut). */
function shortBody(v, depth = 0) {
  if (v === null || v === undefined) return v;
  if (Buffer.isBuffer(v)) return { bytes: v.length };
  if (typeof v === 'string') return v.length > 300 ? `${v.slice(0, 300)}…` : v;
  if (typeof v !== 'object') return v;
  if (depth > 4) return '…';
  if (Array.isArray(v)) return v.slice(0, 30).map((x) => shortBody(x, depth + 1)).concat(v.length > 30 ? [`… ${v.length - 30} more`] : []);
  const out = {};
  for (const [k, x] of Object.entries(v).slice(0, 40)) out[k] = REDACT.test(k) ? '•••' : shortBody(x, depth + 1);
  return out;
}
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: process.env.SHOP_TIMEZONE || 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
const shopDay = (iso) => {
  try { return dayFormat.format(new Date(iso)); } catch (e) { return String(iso).slice(0, 10); }
};
// A line is at most this long: a big body is cut to its field names (nobody can push the history out with a few big requests).
const MAX_LINE = 2048;
class ActivityLog {
  constructor(file, { maxBytes = 4 * 1024 * 1024, keep = 6 } = {}) {
    this.file = file;
    this.maxBytes = maxBytes;
    this.keep = keep; // files kept: the current one and keep - 1 before it (activity.jsonl.1, .2 …)
  }
  add(entry) {
    let e = { id: crypto.randomBytes(6).toString('hex'), at: new Date().toISOString(), ...entry };
    let line = JSON.stringify(e);
    if (line.length > MAX_LINE && e.body !== undefined) {
      e = { ...e, body: { fields: e.body && typeof e.body === 'object' ? Object.keys(e.body).slice(0, 20) : [], cut: true } };
      line = JSON.stringify(e);
    }
    if (line.length > MAX_LINE) {
      const cut = (v) => (v && typeof v === 'object' ? { en: String(v.en || '').slice(0, 200), ar: String(v.ar || '').slice(0, 200) } : v);
      e = { ...e, body: undefined, summary: cut(e.summary), label: cut(e.label), path: String(e.path || '').slice(0, 200) };
      line = JSON.stringify(e).slice(0, MAX_LINE * 2);
    }
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      let size = 0;
      try { size = fs.statSync(this.file).size; } catch (e) { /* new */ }
      // Older files move along (.1 → .2 …), the oldest beyond `keep` goes.
      if (size > this.maxBytes) {
        for (let i = this.keep - 1; i >= 1; i--) {
          const from = i === 1 ? this.file : `${this.file}.${i - 1}`;
          try { fs.renameSync(from, `${this.file}.${i}`); } catch (err) { /* not there yet */ }
        }
      }
      fs.appendFileSync(this.file, `${line}\n`);
    } catch (e) {
      console.warn('[activity] could not write:', e.message);
    }
  }
  /**
   * Newest first. `who`: a person's id; from/to: YYYY-MM-DD days in the shop's time zone (Cairo), as the screen shows times.
   * `before`: { at, id } of the last line already shown: the lines older than it (the "Show older" page).
   */
  list({ who = null, from = null, to = null, limit = 200, before = null } = {}) {
    const out = [];
    let passed = !before;
    for (const f of [this.file, ...Array.from({ length: this.keep - 1 }, (x, i) => `${this.file}.${i + 1}`)]) {
      let text = '';
      try { text = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
      const lines = text.split('\n');
      for (let i = lines.length - 1; i >= 0 && out.length < limit; i--) {
        if (!lines[i]) continue;
        let e;
        try { e = JSON.parse(lines[i]); } catch (err) { continue; }
        // (Until the line the last page ended on; a line gone since, its time decides.)
        if (!passed) {
          if (e.id === before.id) { passed = true; continue; }
          if (!(String(e.at || '') < String(before.at || ''))) continue;
          passed = true;
        }
        if (who && e.whoId !== who) continue;
        const day = shopDay(e.at);
        if (from && day < from) continue;
        if (to && day > to) continue;
        out.push(e);
      }
      if (out.length >= limit) break;
    }
    return out;
  }
}

module.exports = { PERMS, ROLES, ROLE_PERMS, ROLE_NAMES, ROUTES, rolesOf, cleanRoles, permsOf, mainRole, routeOf, withoutAmounts, withoutSecrets, replay, shortBody, ActivityLog,
  // wh: «المخزن»
  WH_TICKS, WH_BASE, COVER_PERMS, warehouseTicks, rolePermsOf, permCtx };
