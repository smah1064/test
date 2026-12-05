/*
 * Admin → Backups (public/js/admin-backup.js), the approved redesign (QA #67, stage 5), in English and Egyptian
 * Arabic. «الموقع» / "the site", «الإدارة» / "Management"; no "·" next to a number in Arabic.
 */
Object.assign(window.POD_STRINGS, {
  'bk.tab': ['Backups', 'النسخ الاحتياطي'],
  'bk.help': ['One file with everything the site has saved: orders, customers, coupons, the team, designs and print files, product photos and the activity log.', 'ملف واحد فيه كل اللي الموقع حافظه: الطلبات، العملاء، الكوبونات، الفريق، التصميمات وملفات الطباعة، صور المنتجات وسجل النشاط.'],
  'bk.private': ['The file holds customers’ names, phone numbers and addresses: keep it somewhere private (not a shared link), and delete old copies.', 'الملف فيه أسامي العملاء وأرقامهم وعناوينهم: احفظه في مكان خاص (مش لينك متشارك)، وامسح النسخ القديمة.'],

  // ---------- The top line: what the server holds, the one main action ----------
  'bk.onServer': ['On the server: {copies}', 'على السيرفر: {copies}'],
  'bk.copies.one': ['1 backup', 'نسخة واحدة'],
  'bk.copies.two': ['2 backups', 'نسختين'],
  'bk.copies.few': ['{n} backups', '{n} نسخ'],
  'bk.copies.many': ['{n} backups', '{n} نسخة'],
  'bk.last': ['Last one made: {when}', 'آخر نسخة اتعملت: {when}'],
  'bk.make': ['Make a backup now', 'اعمل نسخة احتياطية دلوقتي'],

  // ---------- A backup being made ----------
  'bk.making': ['Making the backup: {p}%', 'بنعمل النسخة الاحتياطية: {p}٪'],
  'bk.makingElsewhere': ['A backup is being made…', 'فيه نسخة احتياطية بتتعمل…'],
  'bk.carryOn': ['You can carry on working; it shows here when it is ready.', 'تقدر تكمّل شغلك، وهتظهر هنا أول ما تخلص.'],
  'bk.files.one': ['1 file', 'ملف واحد'],
  'bk.files.two': ['2 files', 'ملفين'],
  'bk.files.few': ['{n} files', '{n} ملفات'],
  'bk.files.many': ['{n} files', '{n} ملف'],
  'bk.failed': ['The last backup could not be finished. Try again.', 'آخر نسخة احتياطية ما خلصتش. جرّب تاني.'],
  'bk.unit.b': ['B', 'بايت'],
  'bk.unit.kb': ['KB', 'كيلوبايت'],
  'bk.unit.mb': ['MB', 'ميجابايت'],
  'bk.unit.gb': ['GB', 'جيجابايت'],
  'bk.unit.tb': ['TB', 'تيرابايت'],

  // ---------- The copies ----------
  'bk.download': ['Download', 'نزّل'],
  'bk.delete': ['Delete', 'حذف'],
  'bk.started': ['The download started: see your browser’s downloads.', 'التحميل بدأ: شوف التحميلات في المتصفح.'],
  'bk.deleteAsk': ['Delete this backup from the server?', 'تمسح النسخة دي من السيرفر؟'],
  'bk.deleteWhich': ['The backup of {when} ({size}).', 'نسخة {when} ({size}).'],
  'bk.deleteKept': ['Copies you downloaded to your device stay with you.', 'النسخ اللي نزّلتها على جهازك بتفضل عندك.'],
  'bk.deleteOk': ['Delete the backup', 'امسح النسخة'],
  'bk.cancel': ['Cancel', 'إلغاء'],
  'bk.deleted': ['The backup is deleted from the server.', 'النسخة اتمسحت من السيرفر.'],
  'bk.none': ['No backup on the server', 'مفيش نسخة احتياطية على السيرفر'],
  'bk.noneHint': ['Make one, then download it and keep it somewhere safe.', 'اعمل واحدة، وبعدين نزّلها واحفظها في مكان آمن.'],
  'bk.kept': ['Backups stay on the server for 3 days (the newest 2), then they are deleted: download them and keep them somewhere safe, for example a private cloud folder and your computer.', 'النسخ بتفضل على السيرفر ٣ أيام (آخر نسختين) وبعدين بتتمسح: نزّلها واحفظها في مكان آمن، زي فولدر خاص على السحابة وعلى الكمبيوتر بتاعك.'],

  // ---------- What the file leaves out ----------
  'bk.notIn': ['What is not in the file?', 'الملف مافيهوش إيه؟'],
  'bk.notInPlain': ['The site’s code and its passwords are not in the file: whoever runs the hosting keeps them.', 'كود الموقع وكلمات السر مش جوه الملف: دول محفوظين عند اللي بيدير الاستضافة.'],
  'bk.notInDev': ['For the developer: the code is on GitHub; passwords and keys are in Hostinger’s settings.', 'للمبرمج: الكود على GitHub، وكلمات السر والمفاتيح في إعدادات Hostinger.'],
});
