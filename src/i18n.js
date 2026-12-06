'use strict';

/** Server messages shown to shoppers, in English and Arabic. */
const MESSAGES = {
  unknownProduct: { en: 'Unknown product', ar: 'منتج غير معروف' },
  unknownColor: { en: 'Unknown colour for this product', ar: 'اللون ده مش متاح للمنتج ده' },
  unknownSize: { en: 'Unknown size for this product', ar: 'المقاس ده مش متاح للمنتج ده' },
  sidesRequired: { en: 'sides is required', ar: 'لازم تحدد أوجه التصميم' },
  designAtLeastOne: { en: 'Design at least one side before adding to cart', ar: 'صمّم وجه واحد على الأقل قبل ما تضيفه للسلة' },
  sideEmpty: { en: 'The {side} side has no design', ar: 'مفيش تصميم على وجه {side}' },
  changesNotForKind: { en: 'This job isn\'t made in the editor, so the customer can\'t change it themselves. Replace the photo here instead (get a better one from them by WhatsApp).', ar: 'الشغلانة دي مش معمولة في المحرر، فالعميل مايقدرش يعدّلها بنفسه. استبدل الصورة من هنا (خد منه صورة أحسن على واتساب).' },
  photoNoteNeeded: { en: 'Write what you changed for the customer first (they see it with the new proof).', ar: 'اكتب للعميل غيّرت إيه الأول (هيشوفها مع البروفة الجديدة).' },
  acctDeleteConfirm: { en: 'Tick that you\'re sure you want to delete your account.', ar: 'علّم إنك متأكد إنك عايز تمسح حسابك.' },
  proofTeam: { en: 'This is the customer\'s own link: the team can look but not decide here. To approve for them, use "Approve for printing" in Review with a note of how they confirmed.', ar: 'ده لينك العميل نفسه: الفريق يقدر يشوف بس مش يقرر من هنا. عشان توافق بالنيابة عنه، استخدم "وافق على الطباعة" في المراجعة مع ملاحظة إزاي أكّد.' },
  reviseTeam: { en: 'This is the customer\'s own edit link: the team can\'t send a new version with it. Use "Edit the design in the editor" in Review instead.', ar: 'ده لينك التعديل بتاع العميل: الفريق مينفعش يبعت بيه نسخة جديدة. استخدم "عدّل التصميم في المحرر" في المراجعة.' },
  shopEditStale: { en: 'This job changed while you were editing it (a new version from the customer, or a colleague\'s decision). Open it again from Review.', ar: 'الشغلانة دي اتغيرت وانت بتعدّلها (نسخة جديدة من العميل أو قرار من زميل). افتحها تاني من المراجعة.' },
  shopEditNoteNeeded: { en: 'Write what you changed (for the customer), or why it can print without asking them (for Management).', ar: 'اكتب انت غيّرت إيه (للعميل)، أو ليه ينفع تتطبع من غير ما نسأله (للإدارة).' },
  filmBeingMade: { en: 'This job is being put on a DTF film right now. Try again in a moment.', ar: 'الشغلانة دي بتتحط على فيلم DTF دلوقتي. جرّب تاني بعد لحظة.' },
  filmItemChanged: { en: 'A job on this film was sent back to Review or changed while the film was being made. Make the film again.', ar: 'شغلانة على الفيلم ده رجعت للمراجعة أو اتغيرت وهو بيتعمل. اعمل الفيلم تاني.' },
  fileBeingReplaced: { en: 'A corrected file for this job is being saved. Try again in a moment.', ar: 'ملف متصلّح للشغلانة دي بيتحفظ دلوقتي. جرّب تاني بعد لحظة.' },
  reopenNotNow: { en: 'Only an item not finished yet (waiting to be sent, or at a printer or workshop) can be sent back to Review.', ar: 'القطعة ترجع للمراجعة بس وهي لسه ما خلصتش (مستنية تتبعت، أو عند المطبعة/الورشة).' },
  bookSaving: { en: 'Your book is still being saved. Please try again in a moment.', ar: 'الكتاب لسه بيتحفظ. جرب تاني بعد لحظة.' },
  designCompleting: { en: 'This design is being saved. Please wait a moment.', ar: 'التصميم ده بيتحفظ دلوقتي. استنى لحظة.' },
  designChanged: { en: 'The design changed while it was being saved. Please try again.', ar: 'التصميم اتغير وهو بيتحفظ. جرب تاني.' },
  unknownSide: { en: 'Unknown side: {side}', ar: 'وجه غير معروف: {side}' },
  notPng: { en: '{label} must be a PNG image', ar: '{label} لازم يكون صورة PNG' },
  badPng: { en: '{label} is not a valid PNG', ar: '{label} مش صورة PNG سليمة' },
  badImage: { en: 'That picture is not a valid image file. Please try another one.', ar: 'الصورة دي مش ملف صورة سليم. جرّب صورة تانية.' },
  badRequest: { en: 'Something in the request was not right. Please refresh the page and try again.', ar: 'في حاجة مش مظبوطة في الطلب. حدّث الصفحة وحاول تاني.' },
  tooLarge: { en: '{label} is too large', ar: '{label} كبير أوي' },
  designTooLarge: { en: 'Design is too large', ar: 'التصميم كبير أوي' },
  uploadTooLarge: { en: 'Upload is too large', ar: 'الملف اللي اترفع كبير أوي' },
  designNotFound: { en: 'Design not found', ar: 'التصميم ده مش موجود' },
  notFound: { en: 'Not found', ar: 'مش موجود' },
  aiOff: { en: 'AI help isn\'t available right now.', ar: 'المساعدة بالذكاء الاصطناعي مش متاحة دلوقتي.' },
  aiKey: { en: 'AI help isn\'t set up correctly yet.', ar: 'المساعدة بالذكاء الاصطناعي لسه مش متظبطة.' },
  aiBusy: { en: 'AI help is busy. Try again in a minute.', ar: 'المساعد مشغول دلوقتي. جرّب كمان دقيقة.' },
  aiFailed: { en: 'AI help couldn\'t finish this time. Please try again.', ar: 'الطلب ماكملش المرة دي. جرّب تاني.' },
  billUnreadable: { en: 'We couldn\'t read the photo. Take it again in better light, straight on, with the whole bill in it.', ar: 'مقدرناش نقرا الصورة: صوّرها تاني في نور أحسن ومن غير ميل، والفاتورة كلها باينة.' },
  billPhotoBad: { en: 'Send a photo (JPG, PNG or WebP) or a PDF of the bill, up to 4 pages of 10 MB each.', ar: 'ابعت صورة (JPG أو PNG أو WebP) أو PDF للفاتورة، لحد ٤ صفحات، كل صفحة أقصاها ١٠ ميجا.' },
  aiRefused: { en: 'AI help can\'t write that one. Try different words.', ar: 'مينفعش نكتب ده. جرّب كلام تاني.' },
  aiNeedName: { en: 'Type a name first.', ar: 'اكتب الاسم أولًا.' },
  aiLimit: { en: 'You\'ve used today\'s AI help. Try again tomorrow.', ar: 'خلّصت رصيد النهارده من المساعدة. جرّب بكرة.' },
  enhanceBad: { en: 'This photo couldn\'t be improved.', ar: 'معرفناش نحسّن الصورة دي.' },
  heicBad: { en: 'This iPhone photo couldn\'t be opened. Try sharing it again as a JPEG.', ar: 'صورة الآيفون دي مفتحتش. جرّب تبعتها تاني كـ JPEG.' },
  priceChanged: { en: 'Prices changed since you added these items. Please check the new total and place the order again.', ar: 'الأسعار اتغيرت من وقت ما ضفت المنتجات. راجع الإجمالي الجديد واطلب تاني.' },
  badPrice: { en: 'Enter a valid price (a number; prices cannot go below 1)', ar: 'اكتب سعرًا صحيحًا (رقم، والسعر لا يقل عن 1)' },
  badCost: { en: 'Enter a valid amount (a number, 0 or more)', ar: 'اكتب مبلغًا صحيحًا (رقم، صفر أو أكثر)' },
  // ni: a printer's or workshop's invoice is matched, never a new bill (#240 addition 4; D-72).
  billHouse: { en: 'A printer’s or workshop’s invoice is recorded with “Record their invoice” on its account: it is matched to the jobs already there, so nothing counts twice.', ar: 'فاتورة المطبعة/الورشة بتتسجّل من «سجّل فاتورتهم» في حسابها: بتتطابق على الشغل اللي عليها، فمفيش حاجة بتتحسب مرتين.' },
  // ni: «طباعة» closed as an expense type (Management, 3 Dec 2026, #240; D-72).
  expensePrintingClosed: { en: '“Printing” is no longer an expense type: a printer’s or workshop’s bill is paid from its own account in “Printers & workshops”.', ar: '«طباعة» مش نوع مصروف خلاص: حساب المطبعة/الورشة بيتدفع من حسابها في «المطابع والورش».' },
  bgBusy: { en: 'Many photos are being processed right now. Please try again in a minute.', ar: 'في صور كتير بتتعالج دلوقتي. حاول تاني بعد دقيقة.' },
  bgLoading: { en: 'Background removal is getting ready. Please try again in a few minutes.', ar: 'إزالة الخلفية بتجهز. حاول تاني بعد كام دقيقة.' },
  bgFailed: { en: 'Could not remove the background of this photo. Please try another photo.', ar: 'ماقدرناش نشيل خلفية الصورة دي. جرّب صورة تانية.' },
  imageTooLarge: { en: 'This picture is too large to print. Please use a smaller one.', ar: 'الصورة كبيرة أوي على الطباعة. استخدم صورة أصغر.' },
  bookLatin: { en: '{field}: please type it in English letters (the book is printed in English)', ar: '{field}: اكتبه بحروف إنجليزي من فضلك (الكتاب مطبوع بالإنجليزي)' },
  bookBadDate: { en: '{field}: please choose a real date from 1900 up to today', ar: '{field}: اختار تاريخ صحيح من سنة 1900 لحد النهارده' },
  acctName: { en: 'Please enter your name', ar: 'اكتب اسمك من فضلك' },
  nameShort: { en: 'Please write your full name (at least 2 letters).', ar: 'اكتب اسمك كامل (حرفين على الأقل).' },
  acctPasswordShort: { en: 'The password needs at least 8 characters', ar: 'كلمة المرور لازم تكون 8 حروف أو أكتر' },
  acctPasswordLong: { en: 'That password is too long', ar: 'كلمة المرور طويلة جدًا' },
  acctPasswordCommon: { en: 'That password is too easy to guess (numbers in a row, one letter repeated, or a common one like password1). Please choose another.', ar: 'كلمة المرور دي سهلة التخمين (أرقام ورا بعض، أو حرف متكرر، أو كلمة مشهورة زي password1). اختار واحدة تانية من فضلك.' },
  acctPasswordPersonal: { en: 'Your password can\'t be your mobile number, email or name. Please choose something only you know.', ar: 'كلمة المرور مينفعش تكون رقم موبايلك أو إيميلك أو اسمك. اختار حاجة إنت بس اللي تعرفها.' },
  acctPhoneTaken: { en: 'There is already an account with this mobile number. Sign in instead.', ar: 'في حساب بالرقم ده. سجّل دخول بدل كده.' },
  acctEmailTaken: { en: 'There is already an account with this email', ar: 'في حساب بالإيميل ده' },
  reviseNotNeeded: { en: 'This item doesn\'t need changes any more (refresh the page).', ar: 'القطعة دي مش محتاجة تعديل دلوقتي (حدّث الصفحة).' },
  reviseNotEditable: { en: 'This item can\'t be edited here. Please contact the shop.', ar: 'القطعة دي مينفعش تتعدّل من هنا. كلّمنا من فضلك.' },
  reviseOtherProduct: { en: 'The new version must be the same product as the one ordered.', ar: 'النسخة الجديدة لازم تكون نفس المنتج اللي اتطلب.' },
  revisePrice: { en: 'This version changes the price ({was} → {now}). Keep the same number of pieces and options, or contact the shop to change the order.', ar: 'النسخة دي بتغيّر السعر ({was} ← {now}). خلّي عدد القطع والاختيارات زي ما هي، أو كلّمنا لو عايز تغيّر الطلب.' },
  notInReview: { en: 'This job is no longer waiting for review (refresh the page).', ar: 'المهمة دي مش مستنية مراجعة دلوقتي (حدّث الصفحة).' },
  replaceNames: { en: "This side holds the customer's name list, so one file can't replace it. Ask the customer for changes instead.", ar: 'الوش ده عليه قائمة أسماء العميل، فمينفعش ملف واحد يحل محله. اطلب من العميل التعديل بدل كده.' },
  photosCount: { en: 'Choose between 1 and {max} photos', ar: 'اختار من صورة واحدة لحد {max} صورة' },
  photoCopies: { en: 'Copies of each photo: 1 to {max}', ar: 'عدد نسخ كل صورة: من 1 لحد {max}' },
  photoMissing: { en: 'Photo {n} did not finish uploading; please try again', ar: 'الصورة رقم {n} ما اترفعتش كاملة، حاول تاني' },
  photoSize: { en: 'Photo {n} is not the right size for printing; please try again', ar: 'الصورة رقم {n} مقاسها مش مظبوط للطباعة، حاول تاني' },
  captchaFailed: { en: 'Please complete the security check and try again', ar: 'من فضلك كمّل خطوة التحقق الأمني وحاول تاني' },
  acctWrong: { en: 'Wrong mobile number / email or password', ar: 'رقم الموبايل / الإيميل أو كلمة المرور غلط' },
  acctWrongCurrent: { en: 'Your current password is not right', ar: 'كلمة المرور الحالية مش صحيحة' },
  acctSignIn: { en: 'Please sign in', ar: 'سجّل دخول من فضلك' },
  acctResetExpired: { en: 'This reset link has expired. Ask for a new one.', ar: 'رابط إعادة التعيين انتهى. اطلب رابط جديد.' },
  // (Admin → Coupons. A customer typing a code with Arabic letters is told on the cart page: public/cart.html.)
  couponCodeBad: { en: 'Codes are 3-24 English letters or numbers (no spaces), like EID20', ar: 'الكود من 3 لـ 24 حرف إنجليزي أو رقم (من غير مسافات)، زي EID20' },
  couponTypeBad: { en: 'Choose the kind of discount', ar: 'اختار نوع الخصم' },
  couponValueBad: { en: 'Check the discount amount and limits', ar: 'راجع قيمة الخصم والحدود' },
  libNameEnMissing: { en: 'Type the design\'s English name too (the English shop shows it)', ar: 'اكتب اسم التصميم بالإنجليزي كمان (بيظهر في الموقع بالإنجليزي)' },
  libNameEnArabic: { en: 'The English name has Arabic letters: type it in English letters', ar: 'الاسم الإنجليزي فيه حروف عربي: اكتبه بحروف إنجليزي' },
  couponFixedMin: { en: 'The amount off must be at least EGP 1 (discounts are in whole pounds)', ar: 'مبلغ الخصم لازم يكون ١ ج.م. على الأقل (الخصم بالجنيه الكامل)' },
  couponFixedWhole: { en: 'An amount off is in whole pounds (for example 7 or 8, not 7.5).', ar: 'الخصم بمبلغ بيبقى جنيهات صحيحة (مثلاً ٧ أو ٨، مش ٧٫٥).' },
  couponMaxMin: { en: 'The maximum discount must be at least EGP 1 (discounts are in whole pounds)', ar: 'أقصى خصم لازم يكون ١ ج.م. على الأقل (الخصم بالجنيه الكامل)' },
  couponDatesBad: { en: 'Check the dates (the end must be after the start)', ar: 'راجع التواريخ (النهاية لازم تكون بعد البداية)' },
  couponExists: { en: 'A coupon with this code already exists', ar: 'في كوبون بنفس الكود ده' },
  couponAlike: { en: 'Too close to the coupon {code}: the same code without its dashes or underscores, and customers typing one would get the other. Pick another code.', ar: 'الكود ده قريب أوي من كوبون {code}: نفس الكود من غير الشَرطة أو الـ _، والعميل اللي يكتب واحد ممكن ياخد التاني. اختار كود تاني.' },
  zipBad: { en: 'That file isn\'t a zip we can open. Make a new zip of the design pictures and try again.', ar: 'الملف ده مش zip نقدر نفتحه. اعمل zip جديد للصور وجرب تاني.' },
  zipTooBig: { en: 'The zip is too big once opened. Split the designs into smaller zips.', ar: 'الـ zip كبير أوي بعد ما يتفتح. قسّم التصميمات على كذا zip أصغر.' },
  // #351: fonts added by the team.
  fontLicenceMissing: { en: 'Tick that the shop has the right to use this font first.', ar: 'علّم الأول إن عندنا حق استخدام الخط ده.' },
  fontNameMissing: { en: 'Write the font’s English name (letters, numbers and spaces, up to 40); the Arabic name up to 40.', ar: 'اكتب اسم الخط بالإنجليزي (حروف وأرقام ومسافات، لحد ٤٠)، والاسم العربي لحد ٤٠.' },
  fontTooBig: { en: 'The font file is over 10 MB.', ar: 'ملف الخط أكبر من ١٠ ميجا.' },
  fontBadType: { en: 'Only TTF, OTF or WOFF2 font files (one font a file).', ar: 'ملفات خطوط TTF أو OTF أو WOFF2 بس (خط واحد في كل ملف).' },
  fontUnreadable: { en: 'This font file couldn’t be read.', ar: 'ملف الخط ده مش بيتقري.' },
  fontNoGlyphs: { en: 'The font has no letters for the language ticked (Arabic needs ا, English needs A).', ar: 'الخط مفيهوش حروف للغة اللي اتعلم عليها (العربي محتاج «ا»، والإنجليزي محتاج A).' },
  fontExists: { en: 'This font (same name, weight and style) is already added.', ar: 'الخط ده (نفس الاسم والوزن والشكل) متضاف قبل كده.' },
  zipTooMany: { en: 'Too many files in one zip. Split the designs into smaller zips (up to 1,500 files each).', ar: 'ملفات كتير أوي في zip واحد. قسّمها على كذا zip (لحد ١٬٥٠٠ ملف في كل واحد).' },
  zipOver: { en: 'The zip is over {max} MB. Split the designs into smaller zips.', ar: 'الـ zip أكبر من {max} ميجا. قسّم التصميمات على كذا zip أصغر.' },
  uploadNotReady: { en: 'The pictures in this upload are still being read. Try again in a moment.', ar: 'لسه بنقرا الصور اللي في الرفع ده. جرّب كمان شوية.' },
  zipEmpty: { en: 'No design pictures found in the zip (PNG, JPG, WEBP or SVG).', ar: 'مفيش صور تصميمات في الـ zip ده (PNG أو JPG أو WEBP أو SVG).' },
  notPicture: { en: 'Not a picture', ar: 'مش صورة' },
  tooSmall: { en: 'Too small to print well', ar: 'صغيرة أوي على الطباعة' },
  tooBig: { en: 'Too big (over 60 MB or 100 million pixels)', ar: 'كبيرة أوي (أكتر من ٦٠ ميجا أو ١٠٠ مليون بكسل)' },
  blankPicture: { en: 'The picture is empty (one plain colour)', ar: 'الصورة فاضية (لون واحد بس)' },
  badPicture: { en: 'The picture can\'t be read', ar: 'الصورة مش بتتقري' },
  uploadGone: { en: 'This upload is gone (published or discarded).', ar: 'الرفع ده مبقاش موجود (اتنشر أو اتلغى).' },
  // Editable words in uploaded designs (src/words-routes.js).
  wordsOff: { en: 'Making the words editable needs the site\'s AI key (GEMINI_API_KEY), and it isn\'t set.', ar: 'عشان الكلام يبقى بيتعدّل محتاجين مفتاح الذكاء الاصطناعي بتاع الموقع (GEMINI_API_KEY)، وهو مش متحط.' },
  wordsWorking: { en: 'The words of this design are being worked on right now. Try again in a minute.', ar: 'بنشتغل على كلام التصميم ده دلوقتي. جرّب تاني كمان دقيقة.' },
  wordsNotUploaded: { en: 'Only designs uploaded in a zip get editable words.', ar: 'الكلام بيبقى بيتعدّل في التصميمات المرفوعة بملف zip بس.' },
  pickProducts: { en: 'Pick at least one product for this design.', ar: 'اختار منتج واحد على الأقل للتصميم ده.' },
  pdfBudget: { en: 'Booklet PDFs can\'t be taken any more today. Please try again tomorrow, or send the pages as pictures.', ar: 'مش هينفع نستقبل ملفات PDF للكتيبات تاني النهارده. جرب بكرة، أو ابعت الصفحات كصور.' },
  pdfLocked: { en: 'This PDF is locked with a password. Save it again without a password, then upload it.', ar: 'الـ PDF ده مقفول بكلمة سر. احفظه تاني من غير كلمة سر وارفعه.' },
  previewCodeBad: { en: 'A code has 6 to 24 English letters or digits.', ar: 'الكود من ٦ لـ ٢٤ حرف إنجليزي أو رقم.' },
  previewCodeTaken: { en: 'Someone already has this code. Choose another.', ar: 'في حد واخد الكود ده. اختار كود تاني.' },
  previewOnly: { en: 'The shop is open to invited people only for now.', ar: 'الموقع مفتوح للمدعوين بس دلوقتي.' },
  couponNotFound: { en: 'This coupon code is not valid', ar: 'كود الخصم ده غير صحيح' },
  couponNotYet: { en: 'This coupon starts on {date}', ar: 'الكوبون ده بيبدأ يوم {date}' },
  couponExpired: { en: 'This coupon has expired', ar: 'الكوبون ده انتهى' },
  paymentCreditSpent: { en: 'The {amount} this transfer added to the customer\'s credit has been spent since: correct the credit first', ar: 'الـ{amount} اللي التحويل ده زوّدها لرصيد العميل اتصرفت بعدها: صحّح الرصيد الأول' },
  uncancelCredit: { en: 'The credit this order used went back to the customer and has been spent since, so the order can\'t be brought back as it is', ar: 'الرصيد اللي الطلب ده استخدمه رجع للعميل واتصرف بعدها، فمش هينفع الطلب يرجع زي ما هو' },
  redoReason: { en: 'Say what was wrong with it (it is kept with the job)', ar: 'اكتب إيه المشكلة فيه (بتتسجّل مع الشغلانة)' },
  badShelves: { en: 'Type a whole number of shelves from 1 to 500', ar: 'اكتب عدد الرفوف رقم صحيح من ١ لـ ٥٠٠' },
  shelfInUse: { en: 'Shelf {n} has an order on it: the number can\'t be lower than {n}', ar: 'رف {n} عليه طلب: العدد مينفعش يقل عن {n}' },
  uncancelCoupon: { en: 'The coupon {code} has no room left for this order (its use went to another order after the cancel), so it can\'t be brought back as it is', ar: 'الكوبون {code} مابقاش فيه مكان للطلب ده (اتستخدم في طلب تاني بعد الإلغاء)، فمش هينفع يرجع زي ما هو' },
  uncancelBookPhoto: { en: 'This order has a personalised book, and the child\'s photo was removed 7 days after the cancel, as parents are promised. The book has to be ordered again.', ar: 'الطلب ده فيه كتاب باسم الطفل، وصورة الطفل اتمسحت بعد ٧ أيام من الإلغاء زي ما بنوعد الأهل. الكتاب لازم يتطلب من جديد.' },
  couponUsedUp: { en: 'This coupon has been fully used', ar: 'الكوبون ده خلص' },
  couponUsedByYou: { en: 'You have already used this coupon', ar: 'انت استخدمت الكوبون ده قبل كده' },
  couponMinOrder: { en: 'This coupon needs an order of at least {amount}', ar: 'الكوبون ده محتاج طلب بـ {amount} على الأقل' },
  couponNoItems: { en: 'This coupon does not apply to the items in your cart', ar: 'الكوبون ده مش على المنتجات اللي في السلة' },
  couponNoDiscount: { en: 'This coupon doesn\'t lower the price of this cart', ar: 'الكوبون ده مش بيقلل سعر السلة دي' },
  couponCostsMore: { en: 'This coupon makes delivery no longer free: you\'d pay {now} instead of {was}. Add a little more to your cart and try it again.', ar: 'الكوبون ده هيخلّي التوصيل مش مجاني، فهتدفع {now} بدل {was}. زوّد حاجة بسيطة على السلة وجرّبه تاني.' },
  couponShipFree: { en: 'Shipping on this cart is already free, so this coupon doesn\'t lower its price', ar: 'الشحن على السلة دي مجاني أصلًا، فالكوبون ده مش بيقلل سعرها' },
  badAmount: { en: 'Enter an amount from 0.01 to 10,000,000', ar: 'اكتب مبلغ من ٠٫٠١ لحد ١٠٬٠٠٠٬٠٠٠' },
  badDate: { en: 'Enter a valid date', ar: 'اكتب تاريخًا صحيحًا' },
  // The finance panel (suppliers, printing houses, the cash book).
  partyName: { en: 'Enter the supplier\'s name', ar: 'اكتب اسم المورد' },
  badTerms: { en: 'Payment terms are a number of days, from 0 to 365', ar: 'مدة السداد عدد أيام، من ٠ لـ ٣٦٥' },
  badDueDate: { en: 'The due date can\'t be before the bill\'s date', ar: 'ميعاد الاستحقاق ما ينفعش يكون قبل تاريخ الفاتورة' },
  billLines: { en: 'Add at least one line to the bill (60 at most)', ar: 'ضيف سطر واحد على الأقل في الفاتورة (لحد ٦٠)' },
  billLineText: { en: 'Each line needs what was bought', ar: 'كل سطر محتاج اسم اللي اتشرى' },
  badMaterial: { en: 'That stock item isn\'t on the list any more', ar: 'الصنف ده مش موجود في القايمة' },
  badQty: { en: 'Enter a quantity above 0', ar: 'اكتب كمية أكبر من صفر' },
  giftQtyMost: { en: 'A gift takes {n} pieces at most. For more, add it again.', ar: 'الهدية الواحدة أقصاها {n} قطعة. لو عايز أكتر، ضيفها مرة تانية.' },
  badPaidNow: { en: 'What is paid now can\'t be more than the bill', ar: 'المدفوع دلوقتي ما ينفعش يكون أكتر من الفاتورة' },
  badPlace: { en: 'Choose where the money is paid from (or arrived in)', ar: 'اختار الفلوس اتدفعت منين (أو وصلت فين)' },
  returnText: { en: 'Say what was returned or why the discount was given', ar: 'اكتب إيه اللي رجع أو سبب الخصم' },
  badCashMove: { en: 'Choose a transfer, a deposit, a withdrawal or a count', ar: 'اختار تحويل، إيداع، سحب أو جرد' },
  badFee: { en: 'The fee has to be less than the amount moved', ar: 'الرسوم لازم تكون أقل من المبلغ المحوّل' },
  badReason: { en: 'Choose why the money went in or out', ar: 'اختار سبب دخول أو خروج الفلوس' },
  partyNotFound: { en: 'That supplier, printer or workshop isn\'t on the list', ar: 'المورد أو المطبعة/الورشة دي مش موجودين في القايمة' },
  partyExists: { en: 'There\'s already a supplier with this name', ar: 'فيه مورد بنفس الاسم ده' },
  billGone: { en: 'That bill was already cancelled or isn\'t there', ar: 'الفاتورة دي اتلغت قبل كده أو مش موجودة' },
  paymentGone: { en: 'That payment isn\'t there any more', ar: 'الدفعة دي مش موجودة' },
  statementGone: { en: 'This statement link doesn\'t work', ar: 'لينك الكشف ده مش شغال' },
  statementOld: { en: 'This statement link has expired', ar: 'لينك الكشف ده خلصت مدته' },
  tooMany: { en: 'The list is full', ar: 'القايمة مليانة' },
  materialName: { en: 'Enter the item\'s name', ar: 'اكتب اسم الصنف' },
  materialUnit: { en: 'Choose how it is counted (piece, sheet, metre…)', ar: 'اختار بتتعد بإيه (قطعة، فرخ، متر…)' },
  materialSuppliers: { en: 'Each supplier once, from the suppliers\' list', ar: 'كل مورد مرة واحدة، من قايمة الموردين' },
  materialExists: { en: 'There\'s already an item with this name', ar: 'فيه صنف بنفس الاسم ده' },
  materialGone: { en: 'That stock item isn\'t on the list', ar: 'الصنف ده مش موجود في القايمة' },
  badRecipe: { en: 'Each line needs a blank from the list, once', ar: 'كل سطر محتاج خامة سادة من القايمة، مرة واحدة' },
  badPrices: { en: 'Each line needs a product (and a size of it, or every size), once', ar: 'كل سطر محتاج منتج (ومقاس منه أو كل المقاسات)، مرة واحدة' },
  redoWhere: { en: 'Choose where the problem is.', ar: 'اختار المشكلة في إيه.' }, // (#340 F3 g5)
  jobChargeGone: { en: 'That job isn\'t on the account any more', ar: 'الشغلانة دي مش على الحساب'},
  houseName: { en: 'Enter the printer or workshop name', ar: 'اكتب اسم المطبعة أو الورشة' },
  houseEmail: { en: 'That email address does not look right', ar: 'الإيميل ده مش مظبوط' },
  houseWhatsApp: { en: 'That WhatsApp number does not look right. Use a mobile number (e.g. 01012345678) or a number abroad with its country code (+971501234567). Landlines can\'t receive WhatsApp.', ar: 'رقم الواتساب ده مش مظبوط. اكتب رقم موبايل (مثلًا 01012345678) أو رقم برة مصر بكود البلد (+971501234567). الأرضي مبيستقبلش واتساب.' },
  houseContact: { en: 'Add an email or a WhatsApp number', ar: 'ضيف إيميل أو رقم واتساب' },
  houseMany: { en: 'You can save up to 50 printers & workshops', ar: 'تقدر تحفظ لحد ٥٠ مطبعة وورشة بس' },
  houseNotFound: { en: 'Printer or workshop not found', ar: 'المطبعة/الورشة دي مش موجودة' },
  unknownGroup: { en: 'Unknown group of products', ar: 'مجموعة المنتجات دي مش معروفة' },
  houseChannel: { en: 'Choose email or WhatsApp', ar: 'اختار الإيميل أو واتساب' },
  houseNoEmail: { en: 'This printer or workshop has no email address', ar: 'المطبعة/الورشة دي مالهاش إيميل' },
  houseNoWhatsApp: { en: 'This printer or workshop has no WhatsApp number', ar: 'المطبعة/الورشة دي مالهاش رقم واتساب' },
  // (#286: several pieces sent together.)
  sendManyFew: { en: 'Tick two jobs or more to send them together.', ar: 'علّم شغلانتين أو أكتر عشان تبعتهم مع بعض.' },
  sendManyAway: { en: 'One of these pieces is already at a printer or workshop: send it again on its own.', ar: 'قطعة من دول عند مطبعة أو ورشة فعلًا: ابعتها تاني لوحدها.' },
  sendManyEmail: { en: 'Several jobs go by WhatsApp for now; by e-mail, send them one at a time.', ar: 'الشغلانات مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة.' },
  houseNoFiles: { en: 'Choose at least one file to send', ar: 'اختار ملف واحد على الأقل عشان تبعته' },
  emailOff: { en: 'Email is not set up yet (BREVO_API_KEY and MAIL_FROM in Hostinger). Send by WhatsApp instead.', ar: 'الإيميل لسه مش متظبط (BREVO_API_KEY و MAIL_FROM في Hostinger). ابعت على واتساب بدل كده.' },
  houseEmailFailed: { en: 'The email could not be sent. Try again, or send by WhatsApp.', ar: 'معرفناش نبعت الإيميل. جرّب تاني أو ابعت على واتساب.' },
  backupBusy: { en: 'A backup is being made now. Wait for it to finish.', ar: 'فيه نسخة احتياطية بتتعمل دلوقتي. استنى لما تخلص.' },
  backupNoSpace: { en: 'There isn\'t enough free space on the server for a backup. Delete old files or ask about more space.', ar: 'مفيش مساحة فاضية كفاية على السيرفر للنسخة الاحتياطية. امسح ملفات قديمة أو اسأل عن مساحة أكبر.' },
  backupFailed: { en: 'The last backup couldn\'t be finished. Try again.', ar: 'آخر نسخة احتياطية مخلصتش. جرّب تاني.' },
  backupGone: { en: 'This backup isn\'t on the server any more. Make a new one.', ar: 'النسخة الاحتياطية دي مبقتش على السيرفر. اعمل واحدة جديدة.' },
  linkExpired: { en: 'This download link has expired or is not valid. Ask the shop for a new one.', ar: 'رابط التحميل ده انتهى أو مش شغال. اطلب رابط جديد من المتجر.' },
  artworkType: { en: 'Please choose an AI, EPS, PDF, JPG or PNG file (this one can\'t be read)', ar: 'من فضلك اختار ملف AI أو EPS أو PDF أو JPG أو PNG (الملف ده مش بيتقري)' },
  fieldsUnfilled: { en: 'Your design has a field in { } braces. Upload your name list, or type the real words instead.', ar: 'التصميم فيه حقل بين { }. ارفع قائمة الأسماء أو اكتب الكلام الحقيقي مكانه.' },
  artworkLocked: { en: 'This file is locked with a password. Save it again without a password, then upload it.', ar: 'الملف ده مقفول بكلمة سر. احفظه تاني من غير كلمة سر وارفعه.' },
  artworkBad: { en: 'We could not open this file. Save it from Illustrator as "PDF compatible" AI or as EPS, then try again.', ar: 'معرفناش نفتح الملف ده. احفظه من Illustrator كملف AI متوافق مع PDF أو كملف EPS، وبعدين جرّب تاني.' },
  pdfOnly: { en: 'Please choose a PDF file.', ar: 'من فضلك اختار ملف PDF.' },
  pdfBad: { en: 'We could not read the pages of this PDF. Save it again as a standard PDF (for example "Save as PDF" or "Export to PDF") and try again.', ar: 'معرفناش نقرا صفحات ملف الـ PDF ده. احفظه تاني كـ PDF عادي (مثلًا "حفظ كـ PDF" أو "تصدير PDF") وجرّب تاني.' },
  artworkEmpty: { en: 'This file looks empty: nothing visible was found on its first page.', ar: 'الملف شكله فاضي: مفيش حاجة باينة في أول صفحة فيه.' },
  savingBusy: { en: 'Another change is being saved right now. Please try again in a moment.', ar: 'فيه تغيير تاني بيتحفظ دلوقتي. جرّب تاني بعد لحظة.' },
  tooFast: { en: 'Too many tries. Wait a minute and try again.', ar: 'محاولات كتير. استنى دقيقة وجرّب تاني.' },
  bookDrawing: { en: 'The pages are still being drawn ({done} of {total}). Try again in a few minutes.', ar: 'الصفحات لسه بتترسم ({done} من {total}). حاول تاني بعد دقايق.' },
  bookPhoto: { en: 'Add a clear photo of your child (JPG, PNG or WebP).', ar: 'ضيف صورة واضحة لطفلك (JPG أو PNG أو WebP).' },
  shareEmpty: { en: 'Add something to the design before sharing it.', ar: 'ضيف حاجة للتصميم قبل ما تشاركه.' },
  viewNotFound: { en: 'This link doesn\'t work: ask whoever sent it for a new one.', ar: 'اللينك ده مش شغال: اطلب لينك جديد من اللي بعتهولك.' },
  viewExpired: { en: 'This link stopped working (60 days without changes): ask whoever sent it for a new one.', ar: 'اللينك ده وقف (٦٠ يوم من غير تعديل): اطلب لينك جديد من اللي بعتهولك.' },
  viewBad: { en: 'The pages couldn\'t be sent. Please try again.', ar: 'الصفحات ماتبعتتش. جرّب تاني.' },
  viewProduct: { en: 'A view-only link is for products with several pages or sides.', ar: 'لينك المشاهدة للمنتجات اللي ليها كذا صفحة أو وش.' },
  viewNotYours: { en: 'This link was made on another device: make a new one here.', ar: 'اللينك ده اتعمل من جهاز تاني: اعمل لينك جديد من هنا.' },
  shareNotFound: { en: 'This shared design wasn\'t found.', ar: 'التصميم المشارَك ده مش موجود.' },
  feedbackEmpty: { en: 'Write what you\'d change.', ar: 'اكتب التعديل اللي تقترحه.' },
  fieldRequired: { en: '{field} is required', ar: '{field} مطلوب' },
  fieldTooLong: { en: '{field} is too long', ar: '{field} طويل أوي' },
  badEmail: { en: 'Email address looks invalid', ar: 'الإيميل ده شكله مش مظبوط' },
  badPhone: { en: 'Enter an Egyptian mobile number, e.g. 01012345678', ar: 'اكتب رقم موبايل مصري صحيح، مثلًا 01012345678' },
  badGovernorate: { en: 'Choose a governorate', ar: 'اختار المحافظة' },
  badDelivery: { en: 'Choose standard or express delivery', ar: 'اختار التوصيل العادي أو السريع' },
  cartEmpty: { en: 'Your cart is empty', ar: 'السلة فاضية' },
  tooManyItems: { en: 'At most {max} items per order', ar: 'لحد {max} منتج بس في الطلب الواحد' },
  duplicateDesign: { en: 'Each design can only be ordered once', ar: 'مينفعش تطلب نفس التصميم أكتر من مرة' },
  designGone: { en: 'A design in your cart no longer exists', ar: 'فيه تصميم في السلة مبقاش موجود' },
  designOrdered: { en: 'A design in your cart was already ordered', ar: 'فيه تصميم في السلة اتطلب خلاص' },
  orderNotFound: { en: 'Order not found', ar: 'الطلب ده مش موجود' },
  orderLinkNeeded: {
    en: 'To keep your order private, it opens from the link in your order email (or the one you sent yourself on WhatsApp), or from your account if you were signed in when you ordered.',
    ar: 'عشان طلبك يفضل خاص بيك، بيتفتح من اللينك اللي في إيميل الطلب (أو اللي بعته لنفسك على واتساب)، أو من حسابك لو كنت مسجل دخول وانت بتطلب.',
  },
  teamViewOver: {
    en: 'This team link has ended: they work for 30 minutes, and only while you are signed in to the dashboard. Open the order again from the dashboard.',
    ar: 'لينك الفريق ده خلص: بيشتغل ٣٠ دقيقة بس، وطول ما انت مسجل دخول في لوحة الإدارة. افتح الطلب تاني من لوحة الإدارة.',
  },
  wrongPassword: { en: 'Wrong shared Management password', ar: 'كلمة السر المشتركة غلط' },
  tooManyLogins: { en: 'Too many wrong passwords. Try again in {min} min.', ar: 'محاولات غلط كتير. جرّب تاني بعد {min} دقيقة.' },
  tooManyLoginsTwo: { en: 'Too many wrong passwords. Try again in {min} min.', ar: 'محاولات غلط كتير. جرّب تاني بعد دقيقتين.' },
  tooManyLoginsFew: { en: 'Too many wrong passwords. Try again in {min} min.', ar: 'محاولات غلط كتير. جرّب تاني بعد {min} دقايق.' },
  wrongStaffLogin: { en: 'Wrong username or password', ar: 'اسم المستخدم أو كلمة السر غلط' },
  signInAgain: { en: 'Please sign in again', ar: 'من فضلك سجّل الدخول تاني' },
  tooManyWait: { en: 'Too many tries. Please try again in {min} min.', ar: 'محاولات كتير. جرّب تاني بعد {min}.' },
  badStatus: { en: 'status must be one of {list}', ar: 'الحالة لازم تكون واحدة من {list}' },
  importBadUrl: { en: 'Paste a full link that starts with https://', ar: 'الصق رابط كامل بيبدأ بـ https://' },
  importBlocked: { en: "This link can't be opened", ar: 'الرابط ده مش ممكن نفتحه' },
  importNoSite: { en: "We couldn't find that website. Check the address", ar: 'ملقيناش الموقع ده. اتأكد إن الرابط مكتوب صح' },
  importFailed: { en: "We couldn't open that link. Try again, or save the picture and upload it", ar: 'معرفناش نفتح الرابط. جرّب تاني، أو احفظ الصورة وارفعها' },
  importRefused: { en: "That site doesn't let us read its pages. Save the picture (or take a screenshot) and upload it", ar: 'الموقع ده مش بيسمح لنا نقرأ صفحاته. احفظ الصورة (أو خد سكرين شوت) وارفعها' },
  importTooBig: { en: 'That file is too big (15 MB at most)', ar: 'الملف كبير أوي (أقصى حاجة 15 ميجا)' },
  importNoImages: { en: "We couldn't find pictures on that page. Save the picture (or take a screenshot) and upload it", ar: 'ملقيناش صور في الصفحة دي. احفظ الصورة (أو خد سكرين شوت) وارفعها' },
  importNotImage: { en: "That link isn't a picture we can use", ar: 'الرابط ده مش صورة نقدر نستخدمها' },
  rightsRequired: { en: 'Please confirm you own the imported design or have permission to print it', ar: 'من فضلك أكّد إن التصميم المستورد ملكك أو معاك إذن بطباعته' },
  takedownMissing: { en: 'Please fill in your name, how to reach you and the details', ar: 'من فضلك اكتب اسمك وطريقة التواصل والتفاصيل' },
  printTooSmall: { en: 'The print file is far too small for this product. Please try again.', ar: 'ملف الطباعة صغير جدًا على المنتج ده. جرّب تاني.' },
  embOneSide: { en: 'Embroidery is on the front only', ar: 'التطريز على الوش بس' },
  embEmpty: { en: 'The embroidery spot is empty: put your design there', ar: 'مكان التطريز فاضي: حط تصميمك فيه' },
  badTrackingUrl: { en: 'The tracking link must start with http:// or https://', ar: 'رابط التتبع لازم يبدأ بـ http:// أو https://' },
  badDate: { en: 'Use a date like 2026-12-31.', ar: 'اكتب التاريخ بالشكل ده 2026-12-31.' },
  payWithMissing: { en: 'Choose how you will pay.', ar: 'اختار هتدفع إزاي.' },
  payWayOff: { en: 'That way to pay isn\'t available right now: choose another.', ar: 'طريقة الدفع دي مش متاحة دلوقتي: اختار غيرها.' },
  alreadyPaid: { en: 'This order is already paid.', ar: 'الطلب ده اتدفع خلاص.' },
  tooManyProofs: { en: 'Ten screenshots is the most for one order. Write to us on WhatsApp if you need to send more.', ar: 'أقصى عدد ١٠ صور للطلب الواحد. ابعتلنا على واتساب لو محتاج تبعت أكتر.' },
  walletNoteNeeded: { en: 'Write why the credit changes.', ar: 'اكتب سبب تغيير الرصيد.' },
  walletBelowZero: { en: 'That would take the credit below zero.', ar: 'كده الرصيد هيبقى أقل من صفر.' },
  notWaitingPayment: { en: 'This order isn\'t waiting for a payment.', ar: 'الطلب ده مش مستني دفع.' },
  recipeBlanksOnly: { en: 'A product’s recipe takes its blanks only (the blank T-shirt, the blank mug…), one set per piece. Production supplies, packaging and returned ready-made pieces are not in it.', ar: 'وصفة المنتج بتاخد خاماته السادة بس (التيشيرت السادة، المج السادة…)، لكل قطعة. مستلزمات الإنتاج والتغليف والمنتجات الجاهزة المرتجعة مش منها.' },
  giftTooLate: { en: 'This order has shipped or was cancelled: a gift can go with their next order.', ar: 'الطلب ده اتشحن أو اتلغى: الهدية ممكن تروح مع طلبهم الجاي.' },
  giftInReview: { en: 'This item is still in Review. Add the gift copy once it is approved, so the copy is made from the approved design.', ar: 'القطعة دي لسه في المراجعة. ضيف نسخة الهدية بعد ما تتوافق، عشان النسخة تتعمل من التصميم المعتمد.' },
  giftNotCopyable: { en: 'This item can\'t be copied as a gift (a name list, a photo set, a book or a gift itself).', ar: 'القطعة دي ماينفعش تتعمل منها نسخة هدية (قايمة أسامي أو مجموعة صور أو كتاب أو هدية أصلًا).' },
  readyGone: { en: 'This returned piece isn\'t on the shelf any more: it was already given as a gift or used for an order.', ar: 'القطعة المرتجعة دي مبقتش على الرف: اتدّت هدية أو اتعمل بيها طلب قبل كده.' },
  notGiftable: { en: 'This item isn\'t ticked “Can be given as a gift” in Stock.', ar: 'الصنف ده مش متعلّم عليه «ينفع هدية» في «المخزون».' },
  materialNotFound: { en: 'This stock item wasn\'t found.', ar: 'الصنف ده مش موجود.' },
  giftMessage: { en: 'The message can be up to 200 characters.', ar: 'الرسالة لحد ٢٠٠ حرف.' },
  redrawAllOwner: { en: 'Only Management can draw every page of a book again: it costs 12 to 14 paid images and the customer has to approve the book again.', ar: 'الإدارة بس اللي تقدر ترسم كل صفحات الكتاب من جديد: بتكلّف من ١٢ لـ ١٤ صورة مدفوعة، والعميل لازم يوافق على الكتاب تاني.' },
  redrawStarted: { en: 'This book is already being printed: its pages can\'t be drawn again now.', ar: 'الكتاب ده بيتطبع خلاص: ماينفعش صفحاته تترسم تاني دلوقتي.' },
  redrawRunning: { en: 'The pages of this book are being drawn right now.', ar: 'صفحات الكتاب ده بتترسم دلوقتي.' },
  redrawNoneFailed: { en: 'Every page of this book was drawn: there is nothing to try again.', ar: 'كل صفحات الكتاب ده اترسمت: مفيش حاجة تتجرب تاني.' },
  giftStarted: { en: 'This gift is already being made: it can\'t be taken off now.', ar: 'الهدية دي بتتعمل خلاص: ماينفعش تتشال دلوقتي.' },
  problemKind: { en: 'Choose what happened.', ar: 'اختار حصل إيه.' },
  problemNote: { en: 'Write a few words about the problem.', ar: 'اكتب كلمتين عن المشكلة.' },
  problemItem: { en: 'Choose the item.', ar: 'اختار القطعة.' },
  helpClosed: { en: 'Reporting a problem is open for 7 days after delivery. Talk to us on WhatsApp instead.', ar: 'الإبلاغ عن مشكلة متاح ٧ أيام بعد الاستلام. كلّمنا على واتساب.' },
  problemOpen: { en: 'You already told us about this one: add a photo or a note to your report.', ar: 'إنت قلتلنا عليها قبل كده: زوّد صورة أو ملاحظة على نفس البلاغ.' },
  tooManyProblems: { en: 'This order has as many reports as it can take. Talk to us on WhatsApp.', ar: 'الطلب ده عليه أقصى عدد بلاغات. كلّمنا على واتساب.' },
  // (Its own key: `tooManyPhotos` below is the product photos' «{max}», which replaced this one. QA #79.)
  tooManyReportPhotos: { en: 'Up to 4 photos for a report.', ar: 'لحد ٤ صور للبلاغ.' },
  problemSolved: { en: 'This report is solved. Talk to us on WhatsApp if something is still wrong.', ar: 'البلاغ ده اتحل. كلّمنا على واتساب لو لسه فيه حاجة.' },
  problemGone: { en: 'This report wasn\'t found.', ar: 'البلاغ ده مش موجود.' },
  // (Closing a report from the dashboard: issue #90 and QA #89.)
  problemCloseWhy: { en: 'Choose why it is closed without action.', ar: 'اختار ليه هتتقفل من غير إجراء.' },
  problemCloseNote: { en: 'Write a note for "Something else".', ar: 'اكتب ملاحظة لو اخترت «حاجة تانية».' },
  problemRefundFirst: { en: 'Record the refund first.', ar: 'سجّل الفلوس اللي رجعت الأول.' },
  problemRemakeFirst: { en: 'Send the item back to Production first.', ar: 'رجّع القطعة للإنتاج الأول.' },
  placeHasMoney: { en: 'This place still has money in it. Move it to another place first, then stop using it.', ar: 'المكان ده لسه فيه فلوس. حوّلها لمكان تاني الأول، وبعدين وقّف استخدامه.' },
  notPaidYet: { en: 'This order isn\'t paid yet: mark it paid first.', ar: 'الطلب ده لسه ماتدفعش: علّمه مدفوع الأول.' },
  badWallet: { en: 'Type the Vodafone Cash number as 11 digits starting with 01.', ar: 'اكتب رقم فودافون كاش ١١ رقم بيبدأ بـ ٠١.' },
  badInstapay: { en: 'Type the InstaPay address (name@instapay) or its mobile number.', ar: 'اكتب عنوان إنستاباي (name@instapay) أو رقم الموبايل بتاعه.' },
  badHoldHours: { en: 'Type how many hours an unpaid order waits: from 1 to 240.', ar: 'اكتب الطلب اللي ماتدفعش يستنى كام ساعة: من ١ لحد ٢٤٠.' },
  orderCancelled: { en: 'This order was cancelled.', ar: 'الطلب ده اتلغى.' },
  orderNotCancelled: { en: 'This order is not cancelled.', ar: 'الطلب ده مش ملغي.' },
  cancelShipped: { en: 'A shipped order can\'t be cancelled: record a refund instead.', ar: 'الطلب اللي اتشحن مينفعش يتلغى: سجّل استرجاع فلوس بدل كده.' },
  cancelReason: { en: 'Write why the order is cancelled.', ar: 'اكتب سبب إلغاء الطلب.' },
  refundNotPaid: { en: 'Only a paid order can have a refund.', ar: 'الاسترجاع بيكون على طلب مدفوع بس.' },
  // (No full stop after the amount: «ج.م.» ends with one. QA #92.)
  refundAmount: { en: 'Type an amount above 0 and up to {amount}', ar: 'اكتب مبلغ أكبر من صفر ولحد {amount}' },
  noteEmpty: { en: 'Write the note first.', ar: 'اكتب الملاحظة الأول.' },
  badDeliveryPrice: { en: 'Type each delivery price as an amount of 0 or more (delivery and express up to 2,000; free from up to 100,000).', ar: 'اكتب كل سعر توصيل كمبلغ من صفر أو أكتر (التوصيل والسريع لحد ٢٬٠٠٠، والمجاني من لحد ١٠٠٬٠٠٠).' },
  etaBeforeOrder: { en: 'The expected delivery can\'t be before the order was placed ({date}).', ar: 'ميعاد التوصيل المتوقع مينفعش يكون قبل يوم الطلب ({date}).' },
  badOption: { en: 'That option isn\'t available for this product.', ar: 'الاختيار ده مش متاح للمنتج ده.' },
  // Finishes on letterheads and folders (#340, the UI/UX account's build file, part 9; Management's yes, 6 Dec 2026).
  // #337 «اعملها تاني» by piece (Management, 5 Dec 2026; the UI/UX build note's words).
  problemPieces: { en: 'Choose at least one piece.', ar: 'اختار قطعة واحدة على الأقل.' },
  remakePieces: { en: 'Not made again: the pieces you chose don\'t match the order any more. Someone may have changed it or remade them meanwhile. Press “{button}” and choose again.', ar: 'ماتعملتش تاني: القطع اللي اخترتها مابقتش زي اللي في الطلب. ممكن حد عدّله أو عملها تاني في نفس الوقت. دوس «{button}» واختار من جديد.' },
  remakeStillOut: { en: 'Not made again yet: other pieces of {name} are still being made again. When they are back and checked, press “{button}”.', ar: 'ماتعملتش تاني لسه: فيه قطع تانية من {name} لسه بتتعمل تاني. لما ترجع وتتفحص، دوس «{button}».' },
  // #352/#355 (Management, 6 Dec 2026): a laser design takes straight words only.
  vectorWordsOnly: { en: 'On this laser design you can add words only, in a straight line. Remove the pictures, shapes or curved words.', ar: 'على تصميم الليزر ده تقدر تضيف كلام بس، في سطر مستقيم. شيل الصور أو الأشكال أو الكلام المقوّس.' },
  finishMin: { en: 'Finishes are made from {n} copies up. Choose {n} or more, or remove the finishes.', ar: 'التشطيبات بتتعمل من {n} نسخة وطالع. اختار {n} أو أكتر، أو شيل التشطيبات.' },
  finishNotHere: { en: 'Finishes aren\'t available on this product.', ar: 'التشطيبات مش متاحة على المنتج ده.' },
  foilColour: { en: 'That foil colour isn\'t available. Pick another.', ar: 'لون الفويل ده مش متاح. اختار لون تاني.' },
  finishOff: { en: 'Finishes aren\'t available right now. Remove them to order, or try again later.', ar: 'التشطيبات مش متاحة دلوقتي. شيلها عشان تطلب، أو جرّب بعدين.' },
  finishPaper: { en: 'One of your finishes doesn\'t work with this paper. Open the design and change it.', ar: 'في تشطيب في تصميمك مش مع الورق ده. افتح التصميم وغيّره.' },
  finishCheck: { en: 'Something about the finishes must be fixed. Open the design and look at the check list.', ar: 'في حاجة في التشطيبات لازم تتصلّح. افتح التصميم وشوف قايمة الفحص.' },
  blackMin: { en: 'The black card is made from {n} folders up.', ar: 'الكارت الأسود بيتعمل من {n} فولدر وطالع.' },
  blackInk: { en: 'There is no colour printing on the black card. Open the design and give each part a finish.', ar: 'مفيش طباعة ألوان على الكارت الأسود. افتح التصميم وادّي كل جزء تشطيب.' },
  finishPaid: { en: 'This order is paid with these finishes. You can move or resize them, not add or remove one.', ar: 'الطلب ده مدفوع بالتشطيبات دي. تقدر تحرّكها أو تكبّرها، بس مش هينفع تزوّد أو تشيل تشطيب.' },
  approvalRequired: { en: 'Please check and approve each item\'s proof before ordering.', ar: 'راجع البروفة ووافق عليها لكل منتج قبل إتمام الطلب.' },
  proofChanged: { en: 'A design changed since you approved it. Please check the new proof.', ar: 'فيه تصميم اتغيّر بعد ما وافقت عليه. راجع البروفة الجديدة.' },
  notApproved: { en: 'This job isn\'t cleared for printing: it needs review or the customer\'s approval of the current files.', ar: 'الشغلانة دي لسه مش جاهزة للطباعة: محتاجة مراجعة أو موافقة العميل على الملفات الحالية.' },
  proofNotFound: { en: 'This proof link is not valid any more. Check your latest email or open your order.', ar: 'رابط البروفة ده مبقاش شغال. شوف آخر إيميل مننا أو افتح صفحة طلبك.' },
  proofDone: { en: 'This proof was already answered.', ar: 'البروفة دي اترد عليها خلاص.' },
  badDecision: { en: 'Choose approve or request changes.', ar: 'اختار توافق أو تطلب تعديل.' },
  noteRequired: { en: 'Write what needs to change.', ar: 'اكتب التعديل المطلوب.' },
  changesApproveNote: { en: 'The customer was asked for changes. To print it as it is, write why (e.g. "Customer said on WhatsApp to print it as it is").', ar: 'العميل مطلوب منه تعديل. عشان تطبعها زي ما هي، اكتب السبب (مثلاً "العميل قال على واتساب اطبعها زي ما هي").' },
  confirmNoteRequired: { en: 'Write how the customer confirmed this version (e.g. "Confirmed on WhatsApp").', ar: 'اكتب العميل أكّد النسخة دي إزاي (مثلاً "أكّد على واتساب").' },
  alreadyPrinting: { en: 'This item is already being printed.', ar: 'المنتج ده بيتطبع خلاص.' },
  replacementSize: { en: 'The corrected file must be exactly {w} × {h} pixels.', ar: 'الملف المعدّل لازم يكون {w} × {h} بكسل بالظبط.' },
  artworkBusy: { en: 'Many files are being read right now. Please try again in a minute.', ar: 'فيه ملفات كتير بتتقري دلوقتي. جرّب تاني بعد دقيقة.' },
  couponAutoBetter: { en: 'The offer {offer} already on your order saves more than {code}, so it stays (one discount per order).', ar: 'العرض {offer} اللي على طلبك بيوفّر أكتر من {code}، فخليناه (خصم واحد لكل طلب).' },
  qtyBad: { en: 'Check the quantities: whole numbers, at least one piece.', ar: 'راجع الكميات: أرقام صحيحة وقطعة واحدة على الأقل.' },
  qtyNoColors: { en: 'This product can be ordered in one colour per design.', ar: 'المنتج ده بيتطلب بلون واحد لكل تصميم.' },
  qtyOnePageCount: { en: 'A booklet design is for one page count: order other page counts as their own design.', ar: 'تصميم الكتيب بيبقى لعدد صفحات واحد: اطلب أي عدد صفحات تاني كتصميم لوحده.' },
  qtyNoSizes: { en: 'This product can be ordered in one size per design (a bigger size is a bigger print).', ar: 'المنتج ده بيتطلب بمقاس واحد لكل تصميم (المقاس الأكبر طباعته أكبر).' },
  qtyInEditor: { en: 'Several sizes or colours: change the quantities in the design (Edit design).', ar: 'فيه كذا مقاس أو لون: غيّر الكميات من التصميم (تعديل التصميم).' },
  qtyTooManyCopies: { en: 'Up to {max} copies of one design online. For more, please contact us on WhatsApp.', ar: 'أقصى عدد أونلاين {max} نسخة للتصميم الواحد. لو محتاج أكتر، كلمنا على واتساب.' },
  qtyTooMany: { en: 'Up to {max} pieces per design. For more, add the design again.', ar: 'لحد {max} قطعة للتصميم. لو محتاج أكتر ضيف التصميم تاني.' },
  mergeBadSize: { en: 'Row {row}: size "{value}" is not one of this product\'s sizes ({list}).', ar: 'الصف {row}: المقاس "{value}" مش من مقاسات المنتج ({list}).' },
  mergeBadColor: { en: 'Row {row}: colour "{value}" is not one of this product\'s colours ({list}).', ar: 'الصف {row}: اللون "{value}" مش من ألوان المنتج ({list}).' },
  mergeNotAllowed: { en: 'Name lists are not available for this product.', ar: 'قوائم الأسماء مش متاحة للمنتج ده.' },
  mergeBad: { en: 'The name list could not be read. Please upload it again.', ar: 'معرفناش نقرا قائمة الأسماء. ارفعها تاني.' },
  mergeEmpty: { en: 'The list has no names. The first row should be the column titles (for example Name), then one row per copy.', ar: 'القائمة مفيهاش أسماء. أول صف يكون عناوين الأعمدة (مثلًا الاسم)، وبعده صف لكل نسخة.' },
  mergeTooMany: { en: 'A list can have up to {max} rows. Split it into more than one order.', ar: 'القائمة ممكن يكون فيها لحد {max} صف. قسّمها على أكتر من طلب.' },
  mergeXls: { en: 'This is an old Excel file (.xls). In Excel choose "Save as" → Excel Workbook (.xlsx) or CSV, then upload that.', ar: 'ده ملف إكسل قديم (.xls). من إكسل اختار "حفظ باسم" ← Excel Workbook (.xlsx) أو CSV وارفعه.' },
  mergeUnreadable: { en: 'Upload an Excel file (.xlsx) or a CSV file.', ar: 'ارفع ملف إكسل (.xlsx) أو ملف CSV.' },
  mergeNoFields: { en: 'Add at least one field from your list (for example {Name}) to a text in the design.', ar: 'ضيف حقل واحد على الأقل من القائمة (مثلًا {الاسم}) في نص في التصميم.' },
  mergeFiles: { en: 'The names could not be prepared for printing. Please try again.', ar: 'معرفناش نجهز الأسماء للطباعة. جرّب تاني.' },
  mergeZipTooBig: { en: 'Too many copies for separate files. Download the single PDF with all copies instead.', ar: 'النسخ كتير على ملفات منفصلة. نزّل ملف الـ PDF الواحد اللي فيه كل النسخ.' },
  badProcess: { en: 'This product can be printed with: {list}', ar: 'المنتج ده بيتطبع بـ: {list}' },
  itemNotFound: { en: 'Item not found', ar: 'المنتج غير موجود' },
  pressBusy: { en: '{order} item {n} is already printing. Finish it first.', ar: 'المنتج {n} من الطلب {order} قيد الطباعة الآن. أنهِه أولًا.' },
  serverError: { en: 'Something went wrong', ar: 'حصلت مشكلة' },
  gangEmpty: { en: 'Add at least one design to the sheet', ar: 'ضيف تصميم واحد على الأقل للشيت' },
  gangTooMany: { en: 'Too many designs for one sheet', ar: 'التصميمات كتير أوي على شيت واحد' },
  gangBadItem: { en: 'Check the sizes and quantities of your designs', ar: 'راجع مقاسات وكميات التصميمات' },
  gangTooWide: { en: 'A design is wider than the 56 cm film', ar: 'فيه تصميم أعرض من الفيلم (56 سم)' },
  gangTooLong: { en: 'The sheet would be longer than 5 m. Split it into two orders.', ar: 'الشيت هيبقى أطول من 5 متر. قسّمه على طلبين.' },
  gangMissingFile: { en: 'A design file did not finish uploading', ar: 'فيه ملف تصميم ماترفعش كامل' },
  // Product manager (admin → Products) and what the shop says about it.
  // A wrap with "stick it on for me" and no glass of its size (one glass per wrap) in the same order (QA 28 Nov).
  wrapNeedsGlass: { en: 'To have the wrap stuck on, add a {glass} to this order too (one glass for each wrap), or choose "I will apply it myself".', ar: 'علشان نلزق الستيكر، ضيف {glass} لنفس الأوردر (كوباية لكل ستيكر)، أو اختار «هلزقها بنفسي».' },
  productUnavailable: { en: '{name} is not available right now. Remove it from the cart or choose another product.', ar: '{name} مش متاح دلوقتي. شيله من السلة أو اختار منتج تاني.' },
  // Archived in admin → Products ("stop selling"): not coming back; the shop offers similar products.
  productRetired: { en: '{name} is no longer sold. Remove it from your cart or put your design on a similar product.', ar: '{name} مبقاش بيتباع. شيله من السلة أو حط تصميمك على منتج شبهه.' },
  colorGoneUnavailable: { en: 'This colour of {name} isn’t available any more. Please choose another colour.', ar: 'اللون ده من {name} مبقاش متاح. اختار لون تاني.' },
  colorUnavailable: { en: 'This colour of {name} is sold out right now. Please choose another colour.', ar: 'اللون ده من {name} خلصان دلوقتي. اختار لون تاني.' },
  sizeUnavailable: { en: 'This size of {name} is sold out right now. Please choose another size.', ar: 'المقاس ده من {name} خلصان دلوقتي. اختار مقاس تاني.' },
  bookCoverUnavailable: { en: 'This cover of {name} is sold out right now. Open the book (Edit) and choose another cover.', ar: 'الغلاف ده من {name} خلصان دلوقتي. افتح الكتاب (تعديل) واختار غلاف تاني.' },
  sideUnavailable: { en: 'One side of {name} can\'t be printed right now. Remove the design from that side.', ar: 'وش من {name} مش متاح للطباعة دلوقتي. شيل التصميم من الوش ده.' },
  variantUnavailable: { en: 'This colour in this size of {name} is sold out right now. Please choose another colour or size.', ar: 'اللون ده بالمقاس ده من {name} خلصان دلوقتي. اختار لون أو مقاس تاني.' },
  notEnoughStock: { en: 'Only {left} of {name} left. Please order fewer pieces.', ar: 'فاضل {left} بس من {name}. اطلب عدد أقل.' },
  // Nothing left of it for this item: never "Only 0 left… order fewer" (format() picks this one for notEnoughStock with left 0).
  stockNoneLeft: { en: 'No more pieces of {name} are left for this item.', ar: 'مفيش قطع تانية فاضلة من {name} للمنتج ده.' },
  // The cart's prices (POST /api/cart/quote): what is left is all taken by the items above this one in the cart.
  stockInCart: { en: 'The last pieces of {name} are in another item in your cart.', ar: 'آخر قطع من {name} في منتج تاني في سلتك.' },
  badProductField: { en: 'Please check this field: {field}', ar: 'راجع الخانة دي: {field}' },
  needOneColor: { en: 'Keep at least one colour on.', ar: 'خلّي لون واحد على الأقل شغال.' },
  needOneSize: { en: 'Keep at least one size on.', ar: 'خلّي مقاس واحد على الأقل شغال.' },
  needOneSide: { en: 'Keep at least one side on.', ar: 'خلّي وش واحد على الأقل شغال.' },
  badProductId: { en: 'The product code can use small English letters, numbers and dashes only (for example: kids-cap).', ar: 'كود المنتج حروف إنجليزي صغيرة وأرقام وشَرطة بس (مثلًا: kids-cap).' },
  productIdTaken: { en: 'There is already a product with this code.', ar: 'فيه منتج بالكود ده بالفعل.' },
  badTemplate: { en: 'New products can\'t be made from this one.', ar: 'مينفعش نعمل منتج جديد من ده.' },
  tooManyProducts: { en: 'Too many added products.', ar: 'المنتجات المضافة كتير.' },
  tooManyPhotos: { en: 'Up to {max} photos per product.', ar: 'لحد {max} صور للمنتج.' },
  badPhoto: { en: 'Upload a JPG, PNG or WebP photo (up to 15 MB).', ar: 'ارفع صورة JPG أو PNG أو WebP (لحد 15 ميجا).' },
  // Cups and tumblers made from measurements (src/photo-product-routes.js, src/drinkware.js, src/catalog.js).
  drinkwareField: { en: 'Please check this field: {label}', ar: 'راجع الخانة دي: {label}' },
  drinkwareRange: { en: '{label} must be a number from {min} to {max} mm.', ar: '{label} لازم يكون رقم من {min} لحد {max} مم.' },
  drinkwareTaper: { en: 'The top and bottom diameters are too far apart for this height. Measure them again.', ar: 'الفرق بين القطر من فوق والقطر من تحت كبير أوي على الارتفاع ده. قيسهم تاني.' },
  drinkwareBand: { en: 'The print band must fit inside the cup\'s height (band top + band height up to the full height).', ar: 'منطقة الطباعة لازم تكون جوه ارتفاع الكوباية (بدايتها + ارتفاعها مايزيدوش عن الارتفاع كله).' },
  drinkwareHandle: { en: 'Check the handle: its bottom must be lower than its top and inside the cup\'s height.', ar: 'راجع اليد: نهايتها لازم تكون تحت بدايتها وجوه ارتفاع الكوباية.' },
  drinkwareTemplate: { en: 'This product was made with a different handle setting. Make a new product from measurements instead.', ar: 'المنتج ده اتعمل بإعداد يد مختلف. اعمل منتج جديد من المقاسات بدل كده.' },
  drinkwareInvalid: { en: 'These measurements don\'t make a cup that can be printed on. Check them and try again.', ar: 'المقاسات دي متطلعش كوباية ينفع يتطبع عليها. راجعها وجرّب تاني.' },
  notDrinkware: { en: 'This product wasn\'t made from measurements.', ar: 'المنتج ده متعملش من المقاسات.' },
  // (src/drinkware.js buildSpec: the builder's own checks, same limits.)
  photoProductBadKind: { en: 'Choose what it is: tumbler, cup, mug or bottle.', ar: 'اختار نوعه: تمبلر أو كوباية أو مج أو زمزمية.' },
  photoProductBadMaterial: { en: 'Choose the finish: gloss, matte or metal.', ar: 'اختار النوع: لامع أو مطفي أو معدن.' },
  photoProductBadHeight: { en: 'The height must be from {min} to {max} mm.', ar: 'الارتفاع لازم يكون من {min} لحد {max} مم.' },
  photoProductBadDiameter: { en: 'Each diameter must be from {min} to {max} mm.', ar: 'كل قطر لازم يكون من {min} لحد {max} مم.' },
  photoProductTooTapered: { en: 'The top and bottom diameters are too far apart for this height. Measure them again.', ar: 'الفرق بين القطر من فوق والقطر من تحت كبير أوي على الارتفاع ده. قيسهم تاني.' },
  photoProductBadBand: { en: 'The print band must fit inside the cup\'s height and be at least 10 mm high.', ar: 'منطقة الطباعة لازم تكون جوه ارتفاع الكوباية وارتفاعها 10 مم على الأقل.' },
  photoProductNoRoom: { en: 'The seam gap and the safe margin leave no room to print (at least {min} mm each way): make them smaller.', ar: 'مسافة اللحام وهامش الأمان مش سايبين مكان للطباعة (أقل حاجة {min} مم في كل اتجاه): صغّرهم.' },
  photoProductBadGap: { en: 'Check the seam gap and the safe margin.', ar: 'راجع مسافة اللحام وهامش الأمان.' },
  photoProductBadHandle: { en: 'Check the handle (its width, top and bottom): with the seam gap it must leave room to print round the cup.', ar: 'راجع اليد (عرضها وبدايتها ونهايتها): مع مسافة اللحام لازم تسيب مكان للطباعة حوالين الكوباية.' },
  photoProductGeometry: { en: 'The print size of a product made from measurements comes from its measurements: change them under "Measurements".', ar: 'مقاس الطباعة في المنتج المعمول من المقاسات جاي من مقاساته: غيّرها من "المقاسات".' },
  photoProductNotChecked: { en: 'Management has to check the dimensions ("Dimensions checked") before this product goes in the shop.', ar: 'لازم الإدارة تراجع المقاسات ("المقاسات اتراجعت") قبل ما المنتج ينزل الموقع.' },
  // New product from photos (slice 2: the photo session, src/photo-product-routes.js).
  photoShootGone: { en: 'This photo session isn\'t there any more (sessions that didn\'t make a product are cleared after {days} days).', ar: 'جلسة التصوير دي مبقتش موجودة (الجلسات اللي ماعملتش منتج بتتمسح بعد {days} يوم).' },
  photoShootsTooMany: { en: 'There are already {max} open photo sessions. Finish one first (old ones are cleared after 60 days).', ar: 'فيه {max} جلسة تصوير مفتوحة خلاص. خلّص واحدة الأول (القديمة بتتمسح بعد 60 يوم).' },
  photoShootFull: { en: 'This photo session is full (up to {max} MB of photos). Start a new session if you need to take everything again.', ar: 'جلسة التصوير دي اتملت (لحد {max} ميجا صور). ابدأ جلسة جديدة لو محتاج تصوّر كل حاجة من الأول.' },
  photoShootDone: { en: 'A product was already made from this photo session. Change it from its page in Products.', ar: 'اتعمل منتج من جلسة التصوير دي خلاص. عدّله من صفحته في المنتجات.' },
  photoShootWaiting: { en: 'A product from this photo session is already waiting for Management\'s approval.', ar: 'فيه منتج من جلسة التصوير دي مستني موافقة الإدارة خلاص.' },
  photoShootChanged: { en: 'The photo session changed after this product was asked for. Make the product again from the session.', ar: 'جلسة التصوير اتغيرت بعد ما المنتج ده اتطلب. اطلب المنتج تاني من الجلسة.' },
  photoShotBad: { en: 'Upload a JPG, PNG or WebP photo (up to 12 MB and 40 megapixels).', ar: 'ارفع صورة JPG أو PNG أو WebP (لحد 12 ميجا و40 ميجابكسل).' },
  photoShotMissing: { en: 'Take the {label} photo first.', ar: 'صوّر صورة {label} الأول.' },
  photoCardOutside: { en: 'The card\'s corners must be inside the {label} photo. Mark them again.', ar: 'أركان الكارت لازم تكون جوه صورة {label}. حددها تاني.' },
  photoProfileBad: { en: 'The measured outline doesn\'t look right (at most 64 points, from the rim down). Measure the photo again.', ar: 'الشكل اللي اتقاس مش مظبوط (64 نقطة بالكتير، من الحافة لتحت). قيس الصورة تاني.' },
  photoAssetBad: { en: 'The straightened front photo must be a picture up to 1000 px wide and 2000 px high.', ar: 'صورة الأمام المعدولة لازم تكون عرضها 1000 بكسل بالكتير وطولها 2000 بكسل بالكتير.' },
  photoMaskBad: { en: 'The cut-out must be the same size as the straightened front photo and cover between 3% and 70% of it.', ar: 'القص لازم يكون نفس مقاس صورة الأمام المعدولة ويغطي من 3% لحد 70% منها.' },
  photoShootNotMeasured: { en: 'Fill in all the measurements and measure the front photo first.', ar: 'املا كل المقاسات وقيس صورة الأمام الأول.' },
  photoShootNotBuilt: { en: 'Run the "Build" step first, then make the product.', ar: 'اعمل خطوة "التجهيز" الأول، وبعدين اعمل المنتج.' },
  photoShootNoAssets: { en: 'The straightened front photo, its cut-out or its scale is missing: run the "Build" step again.', ar: 'صورة الأمام المعدولة أو القص بتاعها أو المقياس ناقص: اعمل خطوة "التجهيز" تاني.' },
  photoShootNoHandle: { en: 'Measure the handle on the side photo, or type its size, first.', ar: 'قيس اليد من الصورة الجانبية، أو اكتب مقاسها، الأول.' },
  photoCardMissing: { en: 'The calibration card isn\'t ready yet. Try again later.', ar: 'كارت المعايرة لسه مش جاهز. جرّب تاني بعدين.' },
  photoNudgeBad: { en: 'The drawing was moved too far: the scale can change by up to 10% and the lines must stay inside the photo.', ar: 'الرسمة اتحركت زيادة: المقياس يتغير لحد 10% بس والخطوط لازم تفضل جوه الصورة.' },
  photoProductNoPhoto: { en: 'This product has no front photo to line the drawing up with.', ar: 'المنتج ده مالوش صورة أمام نظبط عليها الرسمة.' },
  bgOff: { en: 'Automatic background removal is off on this server: the cut-out is made on your device instead.', ar: 'إزالة الخلفية الأوتوماتيك مقفولة على السيرفر: القص هيتعمل على جهازك بدل كده.' },
  ownerOnly: { en: 'Only Management can do this.', ar: 'الإدارة بس اللي تقدر تعمل ده.' },
  noPermission: { en: 'Your role doesn\'t include this. Ask Management.', ar: 'الدور بتاعك مش فيه الحاجة دي. اسأل الإدارة.' },
  // «بلّغ الفريق التقني» (#386): the form's refusals (rule 19), in the build file's words.
  reportKind: { en: 'Choose the kind of report.', ar: 'اختار نوع البلاغ.' },
  reportStop: { en: 'Say if it is stopping your work.', ar: 'قول لو ده موقّف شغلك.' },
  reportText: { en: 'Write what happened.', ar: 'اكتب حصل إيه.' },
  reportLong: { en: 'The text is too long: 2000 letters at most.', ar: 'الكلام طويل أوي. أقصى حد ٢٠٠٠ حرف.' },
  reportPics: { en: '3 pictures at most.', ar: 'أقصى حد ٣ صور.' },
  reportMany: { en: 'You sent many reports in a short time. Wait a few minutes, then send again. What you wrote is saved.', ar: 'بعتّ بلاغات كتير في وقت قصير. استنى كام دقيقة وبعدين ابعت تاني. اللي كتبته محفوظ.' },
  reportBig: { en: 'Picture {n} is too big: {mb} MB at most.', ar: 'الصورة {n} كبيرة أوي. أقصى حجم {mb} ميجا.' },
  reportType: { en: 'We can\'t open picture {n}. Try another picture.', ar: 'مش قادرين نفتح الصورة {n}. جرّب صورة تانية.' },
  reportLate: { en: 'This report was sent a while ago: send a new one with the picture.', ar: 'البلاغ ده اتبعت من بدري. ابعت بلاغ جديد بالصورة.' },
  reportStatus: { en: 'Unknown status.', ar: 'حالة مش معروفة.' },
  staffSelf: { en: 'You can\'t switch off or remove your own Management account. Someone else in Management can.', ar: 'مينفعش توقف أو تشيل حساب الإدارة بتاعك بنفسك. حد تاني من الإدارة يقدر.' },
  setupLinkBad: { en: 'This set-up link doesn\'t work any more. Ask Management for a new one.', ar: 'لينك التفعيل ده مبقاش شغال. اطلب لينك جديد من الإدارة.' },
  emergencyPassword: { en: 'The shared password is changed on the hosting, not here.', ar: 'كلمة السر المشتركة بتتغير من الاستضافة، مش من هنا.' },
  wrongCurrentPassword: { en: 'Your current password is wrong.', ar: 'كلمة السر الحالية غلط.' },
  samePassword: { en: 'The new password is the same as your current one. Choose a different one.', ar: 'كلمة السر الجديدة هي هي الحالية. اختار واحدة تانية.' },
  passwordTooShort: { en: 'Choose a password of at least 10 characters that isn\'t easy to guess (not only numbers, not one letter repeated, not your name or username, not a common one like qwerty123).', ar: 'اختار كلمة سر 10 حروف على الأقل ومش سهلة التخمين (مش أرقام بس، ومش حرف واحد متكرر، ومش اسمك أو اسم الدخول بتاعك، ومش كلمة مشهورة زي qwerty123).' },
  nothingToApprove: { en: 'There is nothing to change in this request.', ar: 'الطلب ده مفيهوش حاجة تتغير.' },
  ownerOwnPassword: { en: 'Someone in Management chooses their own password: send this person a set-up link first, then give them the Management role.', ar: 'اللي في الإدارة بيختار كلمة السر بنفسه: ابعت للشخص ده لينك التفعيل الأول، وبعدين اديله دور الإدارة.' },
  productIdWaiting: { en: 'A new product with this code is already waiting for Management\'s approval.', ar: 'فيه منتج جديد بالكود ده مستني موافقة الإدارة خلاص.' },
  couponWaiting: { en: 'A coupon with this code is already waiting for Management\'s approval.', ar: 'فيه كوبون بالكود ده مستني موافقة الإدارة خلاص.' },
  expenseGone: { en: 'This expense was already deleted.', ar: 'المصروف ده اتمسح قبل كده.' },
  couponGone: { en: 'This coupon was deleted.', ar: 'الكوبون ده اتمسح.' },
  jobMoved: { en: 'Someone else moved this job meanwhile: the list is up to date now.', ar: 'حد تاني غيّر حالة الشغلانة دي في نفس الوقت: القايمة اتحدّثت.' },
  planJob: { en: 'Choose which part of which step to send.', ar: 'اختار أنهي دفعة من أنهي مرحلة هتتبعت.' },
  planBefore: { en: 'The step before has to come back to us and be checked first.', ar: 'المرحلة اللي قبلها لازم ترجع عندنا وتتفحص الأول.' },
  finishApprove: { en: 'Tick the second box to approve the finishes.', ar: 'علّم على المربع التاني علشان توافق على التشطيبات.' },
  planWith: { en: 'The steps going with it have to be the next ones of its part, in order, each still to be sent. Open the plan again.', ar: 'المراحل اللي رايحة معاها لازم تكون اللي بعدها لنفس الدفعة، بالترتيب، ولسه ما اتبعتتش. افتح الخطة تاني.' },
  planNotDone: { en: 'Not every part of every step is back and checked yet.', ar: 'لسه فيه دفعات أو مراحل ما رجعتش أو ما اتفحصتش.' },
  // No printing in house (Management, 3 Dec 2026, #240): a made item is done only when it is back and checked.
  // wh: count first (W-103, card 25): the check waits for the storekeeper's count of our blanks.
  waitsCount: { en: 'Our blanks from this job are being counted by the storekeeper first; it comes to the check after the count.', ar: 'خاماتنا السادة اللي رجعت مع الشغلانة دي لسه بتتعدّ عند أمين المخزن؛ تيجي للفحص بعد العدّ.' },
  backFirst: { en: 'It\'s made at a printer or workshop: mark it done when it\'s back and checked (“Received”, then “Good ✓”).', ar: 'ده بيتعمل في مطبعة أو ورشة: يتعلّم خلص لما يرجع ويتفحص («استلمناها» وبعدين «سليمة ✓»).' },
  notMadeYet: { en: 'Not every piece is done yet: it ships once each one is back from its printer or workshop and checked (“Good ✓”), or made ready.', ar: 'لسه فيه قطع ما خلصتش: بيتشحن لما كل قطعة ترجع من المطبعة أو الورشة وتتفحص («سليمة ✓»)، أو تتجهّز.' },
  sendFirst: { en: 'Send it to a printer or workshop first: it\'s “being made” from the day it\'s sent.', ar: 'ابعته لمطبعة أو ورشة الأول: بيبقى «بيتعمل» من يوم ما يتبعت.' },
  planHouse: { en: 'This job was already sent as a whole: it can be split once it is back.', ar: 'الشغلانة دي اتبعتت كاملة: تتقسم بعد ما ترجع.' },
  planStarted: { en: 'Part of this plan was already sent, so it stays as it is.', ar: 'جزء من الخطة دي اتبعت خلاص، فهتفضل زي ما هي.' },
  planFinished: { en: 'This job is already finished.', ar: 'الشغلانة دي خلصت خلاص.' },
  planParts: { en: 'Check the parts: whole numbers, each line once.', ar: 'راجع الدفعات: أرقام صحيحة، وكل سطر مرة واحدة.' },
  planPartEmpty: { en: 'Each part needs at least one piece.', ar: 'كل دفعة لازم يكون فيها قطعة واحدة على الأقل.' },
  planSplit: { en: 'The parts must add up to the quantity exactly.', ar: 'مجموع الدفعات لازم يساوي الكمية بالظبط.' },
  planStepMethod: { en: 'One of the steps has a method this product can’t be made with (e.g. embroidery on a mug). Choose one of its own methods.', ar: 'فيه مرحلة نوعها مينفعش مع المنتج ده (زي تطريز على مج). اختار نوع من أنواعه.' },
  // #340 F3 (part b point 3): a plan of an item with finishes.
  planPassLeft: { en: '{list} isn\'t in any step. Put it in a step.', ar: '{list} مش في أي مرحلة. حطّه في مرحلة.' },
  planPrintFirst: { en: 'Printing is the first step.', ar: 'الطباعة لازم تبقى أول مرحلة.' },
  planPassOrder: { en: 'A step can\'t take a finish that comes before the last step\'s finishes.', ar: 'المرحلة ماينفعش تاخد تشطيب ترتيبه قبل تشطيبات المرحلة اللي قبلها.' },
  planFinEmpty: { en: 'Choose at least one finish for this step.', ar: 'اختار تشطيب واحد على الأقل للمرحلة دي.' },
  planSteps: { en: 'Each step needs its method and at least one part of the design.', ar: 'كل مرحلة محتاجة نوعها وجزء واحد من التصميم على الأقل.' },
  staffProtected: { en: 'This Management account is protected: it can\'t be changed, turned off or removed from the dashboard.', ar: 'حساب الإدارة ده محمي: ما ينفعش يتعدل أو يتوقف أو يتشال من لوحة التحكم.' },
  houseDue: { en: 'Choose the day the printer or workshop agreed to have it ready.', ar: 'اختار اليوم اللي المطبعة أو الورشة اتفقت إن الشغلانة تبقى جاهزة فيه.' },
  draftsFull: { en: 'You have reached the most saved designs ({max}): delete one to save this one.', ar: 'وصلت لأقصى عدد ({max}) من التصميمات المحفوظة: امسح واحد عشان تحفظ ده.' },
  houseDuePast: { en: 'The agreed day must be today or later.', ar: 'المعاد لازم يكون النهارده أو بعده.' },
  houseStep: { en: 'Choose where the job is now.', ar: 'اختار الشغلانة وصلت لفين.' },
  houseNote: { en: 'Write the note first.', ar: 'اكتب الملاحظة الأول.' },
  sampleFirst: { en: 'This job needs a sample: add the photo of the first piece and mark it fine first.', ar: 'الشغلانة دي محتاجة عينة: ضيف صورة أول قطعة وعلّم إن العينة تمام الأول.' },
  sampleWhy: { en: 'Write what is wrong with the sample, so the printer or workshop can be told.', ar: 'اكتب العينة فيها إيه، عشان نقولهم.' },
  sampleNoPhoto: { en: 'Add the sample\'s photo first.', ar: 'ضيف صورة العينة الأول.' },
  tooManySamples: { en: 'This job already has 12 sample photos.', ar: 'الشغلانة دي فيها ١٢ صورة عينة خلاص.' },
  againNotReady: { en: 'The new piece isn\'t finished yet: mark it finished in Production first.', ar: 'القطعة الجديدة لسه ما خلصتش: علّم إنها خلصت في الإنتاج الأول.' },
  againNotShipped: { en: 'Mark the new piece shipped first.', ar: 'سجّل إن القطعة الجديدة اتشحنت الأول.' },
  staffOffLink: { en: 'This person is switched off: turn them on first, then send a set-up link.', ar: 'الشخص ده متوقف: شغّله الأول، وبعدين ابعتله لينك التفعيل.' },
  approvalPersonGone: { en: 'The person who asked was switched off or removed, or no longer has the role for this change.', ar: 'الشخص اللي طلبه اتوقف أو اتشال، أو مبقاش عنده الدور اللي يسمح بالتعديل ده.' },
  tooManyMine: { en: 'You have many changes waiting for approval. Wait for Management to go through them, or withdraw some.', ar: 'عندك تعديلات كتير مستنية موافقة. استنى الإدارة تراجعها، أو اسحب شوية منها.' },
  ownerPasswordLink: { en: 'A Management member\'s password isn\'t typed by someone else: send them a new set-up link. For your own, use "Change my password".', ar: 'كلمة سر حد من الإدارة محدش بيكتبها غيره: ابعتله لينك تجهيز جديد. ولو بتاعتك: من "غيّر كلمة السر".' },
  approvalWithdrawn: { en: 'This change was withdrawn (by the person who asked, or when they were switched off): there is nothing to decide. The list is up to date now.', ar: 'التعديل ده اتسحب (من اللي طلبه، أو لما اتقفل حسابه): مفيش حاجة تتقرر. القايمة اتحدّثت.' },
  approvalDecidedBy: { en: 'Already decided by {name}: the list is up to date now.', ar: 'اتاخد فيه قرار خلاص من {name}: القايمة اتحدّثت.' },
  approvalDecided: { en: 'This change was already decided.', ar: 'التعديل ده اتاخد فيه قرار خلاص.' },
  tooManyApprovals: { en: 'Too many changes are waiting for approval. Ask Management to go through them first.', ar: 'فيه تعديلات كتير مستنية موافقة. اطلب من الإدارة تراجعها الأول.' },
  badStaff: { en: 'Enter a name, a username (small English letters and numbers) and at least one role. A password needs at least 10 characters.', ar: 'اكتب الاسم واسم مستخدم (حروف إنجليزي صغيرة وأرقام) واختار دور واحد على الأقل. كلمة السر 10 حروف على الأقل.' },
  productsKept: { en: 'Products are not deleted, so their orders and history stay. Stop selling it instead: it moves to Archived and you can sell it again any time.', ar: 'المنتجات مش بتتمسح عشان طلباتها وتاريخها يفضلوا موجودين. وقّف بيعه بدل كده: هيتنقل للأرشيف وتقدر ترجّعه للبيع في أي وقت.' },
  productInUse: { en: 'This product is in designs or orders already: pause it or stop selling it instead of deleting it.', ar: 'المنتج ده موجود في تصميمات أو طلبات: وقّفه مؤقتًا أو وقّف بيعه بدل ما تمسحه.' },
  staffTaken: { en: 'This username is taken.', ar: 'اسم المستخدم ده موجود.' },
};

const FIELDS = {
  name: { en: 'Name', ar: 'الاسم' },
  phone: { en: 'Mobile number', ar: 'رقم الموبايل' },
  email: { en: 'Email', ar: 'البريد الإلكتروني' },
  city: { en: 'City / area', ar: 'المدينة / المنطقة' },
  address: { en: 'Address', ar: 'العنوان' },
  notes: { en: 'Delivery notes', ar: 'ملاحظات التوصيل' },
};

function langOf(req) {
  const h = String(req.get('x-lang') || req.get('accept-language') || '');
  return h.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

/** Pick a language from a { en, ar } value, passing plain strings through. */
function pick(value, lang) {
  if (value && typeof value === 'object') return value[lang] || value.en;
  return value;
}

// Arabic messages never mix digits: the shop's own words show numbers as ١٢٣ (codes such as
// A5, 3D or 2XL stay; what a customer typed is passed in as text and isn't touched).
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const LATIN_NUM = /(?<![A-Za-z0-9_\-/@:#=?&%"'.])\d+(?:[.,]\d+)*(?![A-Za-z0-9_\-/@:%"']|[.,]\d)/g;
// (A number in English words stays as written: "iPhone 16 Pro", "Class of 2025"; as on the pages.)
const LATIN_BEFORE = /[A-Za-z][A-Za-z'’]*\s+$/;
const LATIN_AFTER = /^\s+[A-Za-z]/;
/**
 * The parts of a text inside an FSI … PDI span (U+2068 … U+2069: a value someone typed, set inside the shop's
 * words), as [start, end]. Their digits stay as typed. Isolates nest (LRI U+2066 and RLI U+2067 open one too; a
 * PDI closes the last one open); one never closed ends with its line. The same rule as public/js/common.js.
 */
function typedSpans(str) {
  if (str.indexOf('\u2068') < 0) return null;
  const spans = [];
  let open = [];
  let start = -1;
  const close = (at) => {
    if (start >= 0) spans.push([start, at]);
    start = -1;
  };
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c >= 0x2066 && c <= 0x2068) {
      open.push(c);
      if (c === 0x2068 && start < 0) start = i;
    } else if (c === 0x2069 && open.length) {
      open.pop();
      if (start >= 0 && !open.includes(0x2068)) close(i);
    } else if (c === 0x0a || c === 0x0d || c === 0x85 || c === 0x2029) {
      close(i);
      open = [];
    }
  }
  close(str.length);
  return spans;
}
const arabicDigits = (s) => {
  const str = String(s);
  const kept = typedSpans(str);
  return str.replace(LATIN_NUM, (m, at) => ((kept && kept.some(([a, b]) => at > a && at < b)) || LATIN_BEFORE.test(str.slice(Math.max(0, at - 40), at)) || LATIN_AFTER.test(str.slice(at + m.length, at + m.length + 4))
    ? m
    : m.replace(/\d/g, (d) => AR_DIGITS[d]).replace(/\./g, '٫').replace(/,/g, '٬')));
};

function format(key, params, lang) {
  // "Only 0 left… order fewer": never; nothing left for the item has its own words.
  if (key === 'notEnoughStock' && params && typeof params.left === 'number' && params.left <= 0) key = 'stockNoneLeft';
  const m = MESSAGES[key];
  if (!m) return key;
  return (lang === 'ar' ? arabicDigits(m.ar) : m[lang]).replace(/\{(\w+)\}/g, (_, k) => {
    const v = params[k];
    // Amounts of money as the pages show them ("EGP 1,000" / "١٬٠٠٠ ج.م."); other numbers in the page's digits.
    if (typeof v === 'number' && (k === 'amount' || k === 'was' || k === 'now')) return money(v, lang);
    // A calendar day (2026-12-25) as words in the page's language: "25 December 2026" / "٢٥ ديسمبر ٢٠٢٦".
    if (k === 'date' && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
      try {
        return new Date(`${v}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      } catch (e) { /* as it is */ }
    }
    // Minutes in Arabic with their word ("دقيقة واحدة", "دقيقتين", "٥ دقايق", "١١ دقيقة").
    if (key === 'tooManyWait' && k === 'min' && typeof v === 'number' && lang === 'ar') {
      const n = new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(v);
      return v === 1 ? 'دقيقة واحدة' : v === 2 ? 'دقيقتين' : v >= 3 && v <= 10 ? `${n} دقايق` : `${n} دقيقة`;
    }
    if (typeof v === 'number' && lang === 'ar') return new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(v);
    // The shop's own bilingual words (a product's name, a size) in the page's digits.
    if (lang === 'ar' && v && typeof v === 'object' && v.ar) return arabicDigits(v.ar);
    return pick(v, lang) ?? '';
  });
}
function money(n, lang) {
  try {
    // Whole pounds without ".00", as the pages show money.
    return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
  } catch (e) {
    return `${n} EGP`;
  }
}

module.exports = { MESSAGES, FIELDS, langOf, pick, format, arabicDigits };
