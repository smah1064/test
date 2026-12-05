// Designer B: decodes the QR code in each computer frame's PNG with the site's vendored jsQR (public/vendor/jsQR-1.4.0.js).
const path = require('path');
const sharp = require(path.join(__dirname, '../../../../../node_modules/sharp'));
const jsQR = require(path.join(__dirname, '../../../../../public/vendor/jsQR-1.4.0.js'));
(async () => {
  for (const f of process.argv.slice(2)) {
    const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const r = jsQR(new Uint8ClampedArray(data), info.width, info.height);
    console.log(path.basename(f), r ? 'DECODED ' + r.data + ' (version ' + r.version + ')' : 'NOT DECODED');
  }
})();
