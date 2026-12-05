/*
 * «التسويق» stage 1: the site's new words (public/js/marketing-site.js; Management's approved picture m8, 1 Dec 2026).
 * English and Egyptian Arabic; «الموقع», never «محل».
 */
Object.assign(window.POD_STRINGS, {
  // The consent message: shown only while Google Analytics is on in «الأدوات».
  'mk.consent.text': ['We use Google Analytics to understand how the site is used and make it better. OK?', 'بنستخدم جوجل أناليتكس عشان نفهم الموقع بيتزار إزاي ونحسّنه. موافق؟'],
  'mk.consent.yes': ['OK', 'موافق'],
  'mk.consent.no': ['No, thanks', 'لا، شكرًا'],
  'mk.consent.details': ['Details', 'التفاصيل'],
  // The WhatsApp button (stage 2, picture m8) and the first line it writes.
  'mk.wa.label': ['Chat on WhatsApp', 'كلّمنا واتساب'],
  'mk.wa.text': ['Hello ebda3 👋 I have a question about:', 'أهلًا إبداع 👋 عندي سؤال عن:'],
  // «ابعتولي عروض وأخبار» (stage 4, picture m9): at checkout, on the sign-up form and on the account page. The same words
  // are kept with each choice (src/marketing-messages.js CONSENT_TEXT).
  'mk.offers.label': ['Send me offers and news on WhatsApp and email', 'ابعتولي عروض وأخبار على واتساب والإيميل'],
  'mk.offers.sub': ['Optional. You can stop them any time by sending “STOP”.', 'اختياري. تقدر توقفها في أي وقت بكلمة «وقف».'],
  'mk.offers.onDone': ['Saved: we’ll send you offers and news.', 'اتحفظ: هنبعتلك العروض والأخبار.'],
  'mk.offers.offDone': ['Saved: no more offers or news.', 'اتحفظ: مش هنبعتلك عروض ولا أخبار.'],
  'mk.offers.failed': ['Couldn’t save. Try again.', 'معرفناش نحفظ. جرّب تاني.'],
});
