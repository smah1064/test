/*
 * Admin → Activity log (public/js/admin-activity.js), the approved redesign (QA #67, stage 5), in English and
 * Egyptian Arabic. «الإدارة» / "Management", «لوحة التحكم» / "the dashboard"; no "·" next to a number in Arabic.
 * (The screen's older words, `act.*` in i18n-admin-roles.js, are no longer read by it.)
 */
Object.assign(window.POD_STRINGS, {
  'al.help': ['Everything done in the dashboard: who, when, what and how it ended. Newest first.', 'كل حاجة اتعملت في لوحة التحكم: مين، وإمتى، وإيه، وحصل إيه. الأحدث الأول.'],
  'al.helpMine': ['What you did in the dashboard. Newest first.', 'اللي عملته في لوحة التحكم. الأحدث الأول.'],
  'al.loading': ['Loading…', 'بيحمّل…'],

  // ---------- The person and the days ----------
  'al.who': ['Person', 'الشخص'],
  'al.everyone': ['Everyone', 'كل الفريق'],
  'al.days': ['Days', 'الأيام'],
  'al.d.all': ['All', 'الكل'],
  'al.d.today': ['Today', 'النهارده'],
  'al.d.week': ['Last 7 days', 'آخر ٧ أيام'],
  'al.d.custom': ['Choose days', 'اختار أيام'],
  'al.from': ['From', 'من'],
  'al.to': ['To', 'لحد'],
  'al.rangeBackwards': ['The first day is after the last day.', 'أول يوم بعد آخر يوم.'],

  // ---------- The file ----------
  'al.csv': ['Download for Excel', 'نزّل ملف إكسل'],
  'al.csvBusy': ['Preparing the file…', 'بنجهّز الملف…'],
  'al.csvCut': ['The file has the latest {n} entries: choose fewer days for the rest.', 'الملف فيه آخر {n} سطر: اختار أيام أقل عشان الباقي.'],
  'al.csv.cairo': ['When (Cairo)', 'إمتى (القاهرة)'],
  'al.csv.utc': ['Time (UTC)', 'الوقت (UTC)'],
  'al.csv.who': ['Who', 'مين'],
  'al.csv.roles': ['Roles', 'الأدوار'],
  'al.csv.what': ['What', 'إيه'],
  'al.csv.result': ['Result', 'النتيجة'],
  'al.csv.method': ['Method', 'الطريقة'],
  'al.csv.path': ['Path', 'المسار'],
  'al.csv.approval': ['Approval', 'موافقة'],

  // ---------- The list ----------
  'al.count.one': ['1 entry', 'سطر واحد'],
  'al.count.two': ['2 entries', 'سطرين'],
  'al.count.few': ['{n} entries', '{n} سطور'],
  'al.count.many': ['{n} entries', '{n} سطر'],
  'al.cairo': [', Cairo time', '، بتوقيت القاهرة'],
  'al.moreThere': ['(the latest: “Show older” at the bottom for the rest)', '(الأحدث: «اعرض الأقدم» تحت عشان الباقي)'],
  'al.older': ['Show older', 'اعرض الأقدم'],
  'al.today': ['Today, ', 'النهارده، '],
  'al.res.ok': ['Done', 'اتعمل'],
  'al.res.pending': ['Sent for approval', 'اتبعت للموافقة'],
  'al.res.refused': ['Refused', 'اترفض'],
  'al.res.failed': ['Failed', 'حصلت مشكلة'],
  'al.mgmt': ['Management', 'الإدارة'],
  'al.emergency': ['Emergency sign-in', 'دخول طوارئ'],
  'al.emergencyName': ['Management (emergency sign-in)', 'الإدارة (دخول الطوارئ)'],
  'al.approvedBy': ['Approved by {name}', 'وافق عليه {name}'],

  // ---------- Nothing to show ----------
  'al.none': ['Nothing is recorded for these days', 'مفيش حاجة متسجلة في الأيام دي'],
  'al.noneHint': ['Change the days or the person.', 'غيّر الأيام أو الشخص.'],
  'al.noneHintMine': ['Change the days.', 'غيّر الأيام.'],
  'al.showAll': ['Show everything', 'اعرض الكل'],
  'al.noneYet': ['Nothing is recorded yet', 'لسه مفيش حاجة متسجلة'],
  'al.noneYetHint': ['Anything done in the dashboard is recorded here under the person’s name.', 'أي حاجة تتعمل في لوحة التحكم هتتسجل هنا باسم صاحبها.'],
  'al.noneYetHintMine': ['Anything you do in the dashboard is recorded here.', 'أي حاجة تعملها في لوحة التحكم هتتسجل هنا.'],
});
