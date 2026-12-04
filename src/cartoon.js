'use strict';

/**
 * AI illustration for personalised books (Google Gemini image models through
 * the official @google/genai SDK).
 *
 *  - cartoonFace(): turns the child's photo into a face drawn in the book's
 *    style. One image per photo; used for every preview page.
 *  - redrawPage(): after an order, redraws one page so the child's head is
 *    painted naturally into the illustration (about 12-15 images per book).
 *  - redrawCover(): the same for a front cover, which is a full-colour
 *    painting in both kinds of book; what comes back is checked (coverReport).
 *
 * Off until GEMINI_API_KEY is set. GEMINI_IMAGE_MODEL picks the model and
 * GEMINI_API_BASE points the SDK at another endpoint (tests use a mock).
 */
const path = require('path');
const sharp = require('sharp');

const MODEL = () => process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image';
const enabled = () => Boolean(process.env.GEMINI_API_KEY);

// Keys from Google AI Studio ("AIza...") call the Gemini API. Some Google keys
// ("AQ....", e.g. Vertex AI express-mode keys) only work on Vertex AI, so a key
// the Gemini API rejects is tried once on Vertex AI and the one that works is
// remembered. GEMINI_VERTEX=1 / 0 forces one or the other.
let client = null;
let clientSig = null;
let useVertex = null; // null = not known yet
function vertexWanted() {
  if (process.env.GEMINI_VERTEX === '1') return true;
  if (process.env.GEMINI_VERTEX === '0') return false;
  return useVertex === true;
}
function ai() {
  const vertex = vertexWanted();
  const sig = `${process.env.GEMINI_API_KEY}|${vertex}`;
  if (!client || clientSig !== sig) {
    const { GoogleGenAI } = require('@google/genai');
    clientSig = sig;
    client = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      ...(vertex ? { vertexai: true } : {}),
      ...(process.env.GEMINI_API_BASE ? { httpOptions: { baseUrl: process.env.GEMINI_API_BASE } } : {}),
    });
  }
  return client;
}
const keyRejected = (e) => {
  const status = e.status || e.code;
  return status === 401 || status === 403 || /api[_ ]?key|API_KEY_INVALID|UNAUTHENTICATED|PERMISSION_DENIED/i.test(String(e.message || ''));
};

class CartoonError extends Error {
  constructor(reason, message) {
    super(message || `Image model: ${reason}`);
    this.reason = reason;
  }
}

const jpeg = (buf, max = 1024) => sharp(buf).resize(max, max, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#ffffff' }).jpeg({ quality: 90 }).toBuffer();

/**
 * One generateContent request with GEMINI_API_KEY, on the Gemini API or Vertex AI (see above): the SDK's
 * answer, or its error as thrown. Also used by src/words.js, so both share the key and what was learnt about it.
 */
async function callGemini(request) {
  // One call is one paid request with one time limit: the SDK's automatic continuation (on by default) sends the
  // request again for as long as the model answers CONTINUATION, each one billed and timed on its own (Code check #210).
  request = { ...request, config: { ...(request.config || {}), automaticContinuation: false } };
  try {
    const res = await ai().models.generateContent(request);
    if (useVertex === null) useVertex = vertexWanted();
    return res;
  } catch (e) {
    const canSwitch = !process.env.GEMINI_VERTEX && useVertex === null && keyRejected(e);
    if (!canSwitch) throw e;
    useVertex = true; // try the same key on Vertex AI
    try {
      const res = await ai().models.generateContent(request);
      console.log('[cartoon] GEMINI_API_KEY works on Vertex AI; using it from now on');
      return res;
    } catch (e2) {
      useVertex = null; // neither worked; try both again next time
      if (keyRejected(e2)) console.warn(`[cartoon] key rejected by Gemini API (${e.message}) and Vertex AI (${e2.message})`);
      throw keyRejected(e2) ? e : e2;
    }
  }
}

/** One image-generation request; returns the image bytes or throws CartoonError. */
async function generate({ prompt, images, aspectRatio = '1:1', imageSize = '1K', timeout = 120000 }) {
  if (!enabled()) throw new CartoonError('off', 'AI illustration is not set up');
  const parts = [{ text: prompt }];
  for (const img of images) parts.push({ inlineData: { mimeType: 'image/jpeg', data: (await jpeg(img)).toString('base64') } });
  const request = {
    model: MODEL(),
    contents: [{ role: 'user', parts }],
    config: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio, imageSize }, httpOptions: { timeout } },
  };
  let res;
  try {
    res = await callGemini(request);
  } catch (e) {
    const status = e.status || e.code;
    throw new CartoonError(status === 429 ? 'busy' : keyRejected(e) ? 'key' : 'failed', e.message);
  }
  const cand = res && res.candidates && res.candidates[0];
  const part = cand && cand.content && (cand.content.parts || []).find((p) => p.inlineData && p.inlineData.data);
  if (!part) {
    const reason = (cand && cand.finishReason) || (res && res.promptFeedback && res.promptFeedback.blockReason) || 'NO_IMAGE';
    throw new CartoonError(String(reason));
  }
  return Buffer.from(part.inlineData.data, 'base64');
}

const STYLE = {
  story: 'a warm, soft digital gouache children\'s picture book style with gentle textures, simple cute features, big friendly eyes and rosy cheeks',
  coloring: 'a children\'s colouring book style: clean, bold black outlines only, no shading, no grey, no colour fill, white background',
};

/**
 * The child's face drawn in the book's style, framed like the photo crop
 * (hairline to chin, 4:5). `styleRef` is an image of the book's art.
 */
async function cartoonFace(photo, styleRef, kind) {
  const prompt = [
    'Image 1 is a photo of a child. Image 2 shows the art style of a children\'s book.',
    `Draw this same child's face as a close-up portrait in ${STYLE[kind] || STYLE.story}, matching image 2.`,
    'Keep the child\'s real likeness: face shape, skin tone, eye shape and colour, eyebrows, nose, smile, hair colour and hairline, and a hijab or glasses if they wear one.',
    'Framing: the face fills the picture from the hairline at the top to the chin at the bottom, centred, looking straight at the viewer, with a plain light background.',
    'Do not add any text, letters, borders or other people.',
  ].join(' ');
  const out = await generate({ prompt, images: [photo, styleRef], aspectRatio: '3:4', imageSize: '1K' });
  // 3:4 from the model -> the 4:5 face frame the book pages use.
  return sharp(out).resize(720, 900, { fit: 'cover', position: 'centre' }).jpeg({ quality: 92 }).toBuffer();
}

/**
 * Redraws one book page: `page` already has the child's face roughly placed
 * (so the model knows where and who); the model repaints the head naturally.
 * For the inside pages: a front cover goes to redrawCover (QA #101).
 */
async function redrawPage(page, face, kind) {
  const prompt = kind === 'coloring'
    ? [
      'Image 1 is a black-and-white colouring book page. The main child\'s face was pasted in and looks out of place.',
      'Redraw only that child\'s head (face and hair) with the same clean, bold black outlines as the rest of the page, so it looks like the child in image 2 (same face shape, eyes, smile and hairstyle).',
      'No shading, no grey, no colour. Keep the pose, hat or helmet, clothes, background, every other object, the line style and the composition exactly the same.',
      'Keep the bottom fifth of the page plain white. Do not add any text, letters or numbers.',
    ].join(' ')
    : [
      'Image 1 is a page of a children\'s picture book. The hero\'s face was pasted in and looks out of place.',
      'Redraw only the hero\'s head (face and hair) so it is painted naturally in exactly the same soft gouache style as the rest of the picture, looking like the child in image 2 (same face shape, skin tone, eyes, smile and hairstyle).',
      'Keep the pose, clothes, background, all other characters and objects, the colours and the composition exactly the same.',
      'Keep the bottom quarter of the picture as it is. Do not add any text, letters or numbers.',
    ].join(' ');
  return generate({ prompt, images: [page, face], aspectRatio: '1:1', imageSize: '2K', timeout: 180000 });
}

// A cover is painted in colour in both kinds of book (the colouring book's too: only its inside pages are line art).
const COVER_STYLE = {
  story: 'the same soft gouache style',
  coloring: 'the same soft, hand-coloured picture book style',
};
// A cover that comes back must be big enough to print (short side, px), square, and still in colour.
const COVER_MIN_PX = 1000;
const COVER_SQUARE = [0.9, 1.1]; // width / height
const COVER_COLOUR_KEPT = 0.5; // of the strongly coloured part of the cover that was sent

/** How much of a picture is strongly coloured (0..1): pixels whose channels are 48 or more apart, at 128 x 128. */
async function colourShare(img) {
  const { data } = await sharp(img).flatten({ background: '#ffffff' }).toColourspace('srgb').removeAlpha().resize(128, 128, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < data.length; i += 3) if (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) >= 48) n++;
  return n / (data.length / 3);
}

/**
 * A cheap check of a repainted cover against the cover that was sent: { width, height, colour, sent, ok, why }.
 * ok: it is a picture, at least COVER_MIN_PX on its short side, square (it is cropped to a square otherwise), and
 * it kept at least half of the sent cover's strong colour (a cover turned grey or into line art keeps none; the
 * book's own covers: 0.80 and 0.11 of the picture). It does not judge the likeness, or whether the layout was kept.
 * why: 'unreadable' | 'small' | 'shape' | 'grey', '' when ok.
 */
async function coverReport(img, sent) {
  let meta;
  let colour;
  try {
    meta = await sharp(img).metadata();
    colour = await colourShare(img);
  } catch (e) {
    return { width: 0, height: 0, colour: 0, sent: 0, ok: false, why: 'unreadable' };
  }
  const was = sent ? await colourShare(sent) : 0;
  const round = (v) => Math.round(v * 1e3) / 1e3;
  const shape = meta.width / meta.height;
  const why = Math.min(meta.width, meta.height) < COVER_MIN_PX ? 'small'
    : shape < COVER_SQUARE[0] || shape > COVER_SQUARE[1] ? 'shape'
      : colour < Math.max(0.02, was * COVER_COLOUR_KEPT) ? 'grey' : '';
  return { width: meta.width, height: meta.height, colour: round(colour), sent: round(was), ok: !why, why };
}

/**
 * Repaints a book's front cover: `cover` already has the child's face roughly placed, `face` is the child's photo
 * (the likeness and the colours). A cover is a full-colour painting whatever the book (QA #101: the colouring
 * book's cover went out with the black-and-white page prompt, and whatever came back was used).
 * Throws CartoonError 'badCover' when what comes back fails coverReport; the caller then keeps the cover it had.
 */
async function redrawCover(cover, face, kind) {
  const prompt = [
    'Image 1 is the front cover of a children\'s book: a full-colour painting. The child\'s face in it was pasted in from a photo and looks out of place.',
    `Repaint only that child's head (face and hair) so it is painted naturally in exactly ${COVER_STYLE[kind] || COVER_STYLE.story}, colours and brushwork as the rest of the cover, looking like the child in image 2 (same face shape, skin tone, eyes, smile and hairstyle, and a hijab or glasses if they wear one).`,
    'Keep the cover in full colour: do not turn it into a line drawing, a colouring page, grey or black and white.',
    'Keep the composition, the pose, the clothes, the background, every other object and all the colours exactly the same, and keep the top quarter of the picture as it is: the book\'s title is printed there.',
    'Do not add any text, letters or numbers.',
  ].join(' ');
  const out = await generate({ prompt, images: [cover, face], aspectRatio: '1:1', imageSize: '2K', timeout: 180000 });
  const report = await coverReport(out, cover);
  if (!report.ok) throw new CartoonError('badCover', `Image model: the cover came back ${report.why} (${report.width} x ${report.height}, colour ${report.colour} of ${report.sent})`);
  return out;
}

// The art style the cartoon face is drawn in: the book's own picture, the girl's for a girl (it was the boy's for
// everyone: QA #101; Management, 30 Nov).
const STYLE_REFS = {
  story: path.join(__dirname, 'book-assets', 'space', 'cover.jpg'),
  storyGirl: path.join(__dirname, 'book-assets', 'space', 'cover-girl.jpg'),
  coloring: path.join(__dirname, 'book-assets', 'dreams', 'astronaut.png'),
  coloringGirl: path.join(__dirname, 'book-assets', 'dreams', 'astronaut-girl.png'),
};
const styleRef = (kind, gender) => STYLE_REFS[`${kind === 'coloring' ? 'coloring' : 'story'}${gender === 'girl' ? 'Girl' : ''}`];
module.exports = { enabled, MODEL, callGemini, keyRejected, cartoonFace, redrawPage, redrawCover, coverReport, CartoonError, STYLE_REFS, styleRef };
