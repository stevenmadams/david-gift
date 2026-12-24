// The last page: two gift card pictures David can save to his phone.
// They are drawn here, on his own device, because they contain
// his private gift card codes. Nothing is uploaded anywhere.

const keep = document.getElementById('keep');
const saveButton = document.getElementById('save');
const saveNote = document.getElementById('savenote');
const files = [];

const CARD_W = 1080, CARD_H = 1350;
const DISPLAY = '"Dela Gothic One", "Arial Black", sans-serif';
const HAND = '"Reenie Beanie", "Bradley Hand", cursive';

const loadPicture = src => new Promise((done, fail) => {
  const i = new Image();
  i.onload = () => done(i);
  i.onerror = () => fail(new Error(`Could not load ${src}`));
  i.src = src;
});

// A scrap of paper with ragged edges
function scrap(g, x, y, w, h, colour, rand, edges = 'tblr') {
  const p = new Path2D(), jag = side => (edges.includes(side) ? rand() * 16 : 0);
  for (let i = 0; i <= w; i += 24) p.lineTo(x + i, y + jag('t'));
  for (let i = 0; i <= h; i += 24) p.lineTo(x + w - jag('r'), y + i);
  for (let i = w; i >= 0; i -= 24) p.lineTo(x + i, y + h - jag('b'));
  for (let i = h; i >= 0; i -= 24) p.lineTo(x + jag('l'), y + i);
  p.closePath();
  g.save();
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 28; g.fillStyle = colour;
  g.fill(p);
  g.restore();
}

function words(g, text, x, y, font, colour = '#000') {
  g.font = font; g.fillStyle = colour; g.textBaseline = 'alphabetic';
  g.fillText(text, x, y);
}

function sparkle(g, x, y, r) {
  g.save();
  g.translate(x, y); g.scale(r / 46, r / 46);
  const s = new Path2D('M0-46Q5-7 46 0Q5 7 0 46Q-5 7-46 0Q-5-7 0-46Z');
  g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#000'; g.stroke(s);
  g.fillStyle = '#ffd84a'; g.fill(s);
  g.restore();
}

function googly(g, x, y, r) {
  g.beginPath(); g.arc(x, y, r, 0, 7);
  g.fillStyle = '#fff'; g.fill(); g.lineWidth = r * .14; g.strokeStyle = '#000'; g.stroke();
  g.beginPath(); g.arc(x + r * .08, y + r * .43, r * .5, 0, 7); g.fillStyle = '#000'; g.fill();
}

function scanCode(g, text, x, y, size) {
  const qr = qrcode(0, 'M');
  qr.addData(text); qr.make();
  const n = qr.getModuleCount(), cell = Math.floor(size / (n + 8)), pad = (size - cell * n) / 2;
  g.fillStyle = '#fff'; g.fillRect(x, y, size, size);
  g.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (qr.isDark(r, c)) g.fillRect(x + pad + c * cell, y + pad + r * cell, cell, cell);
  }
}

async function shaveCard(url) {
  const david = await loadPicture('photos/beach-cutout.png');
  const rand = random(21), c = drawPaper(CARD_W, CARD_H, 2.4, PAPERS.red, rand), g = c.getContext('2d');
  const w = 560, x = CARD_W - w + 12, y = 70;
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30;
  g.drawImage(david, x, y, w, w * david.height / david.width);
  g.restore();
  for (const [px, py, r] of [[.44, .05, 54], [.15, .06, 42], [.74, .015, 32], [.9, .066, 36], [.32, .1, 24]]) {
    sparkle(g, x + w * px, y + w * 2.0375 * py * 1.0 + 20, r);
  }
  g.save(); g.translate(60, 190); g.rotate(-.05);
  scrap(g, 0, 0, 430, 330, GREEN, rand);
  words(g, 'Treat', 44, 112, `78px ${DISPLAY}`, '#fff');
  words(g, 'yo self', 44, 198, `78px ${DISPLAY}`, '#fff');
  words(g, '2027', 44, 284, `78px ${DISPLAY}`, '#fff');
  g.restore();
  scrap(g, -10, 810, CARD_W + 20, CARD_H, WHITE, rand, 't');
  words(g, 'Head shave', 64, 950, `92px ${DISPLAY}`);
  words(g, 'To: David   From: Steven', 68, 1040, `72px ${HAND}`);
  if (shave) {
    words(g, shave.number, 64, 1160, `45px ${DISPLAY}`);
    words(g, 'Show this at the', 64, 1240, `36px ${DISPLAY}`);
    words(g, 'barber shop.', 64, 1288, `36px ${DISPLAY}`);
    scanCode(g, shave.scan, 745, 985, 315);
  } else {
    words(g, 'Scan the code to open', 68, 1180, `36px ${DISPLAY}`);
    words(g, 'your gift card.', 68, 1228, `36px ${DISPLAY}`);
    scanCode(g, url, 720, 970, 340);
  }
  return c;
}

async function coffeeCard() {
  const david = await loadPicture('photos/sip-cutout.png');
  const rand = random(8), c = drawPaper(CARD_W, CARD_H, 2.4, PAPERS.green, rand), g = c.getContext('2d');
  const w = 640, y = 80, k = w / 622;
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30;
  g.drawImage(david, 0, y, w, w * david.height / david.width);
  g.restore();
  googly(g, 299 * k, y + 194 * k, 25 * k);
  googly(g, 367 * k, y + 226 * k, 22 * k);
  g.save(); g.translate(590, 130); g.rotate(.05);
  scrap(g, 0, 0, 430, 240, RED, rand);
  words(g, 'Treat', 44, 106, `78px ${DISPLAY}`, '#fff');
  words(g, 'yo self', 44, 192, `78px ${DISPLAY}`, '#fff');
  g.restore();
  scrap(g, -10, 850, CARD_W + 20, CARD_H, WHITE, rand, 't');
  words(g, 'SKALD Coffee', 64, 985, `88px ${DISPLAY}`);
  words(g, 'To: David   From: Steven', 68, 1066, `72px ${HAND}`);
  if (skald) {
    words(g, skald.number, 64, 1164, `48px ${DISPLAY}`);
    words(g, `PIN ${skald.pin}`, 64, 1230, `48px ${DISPLAY}`);
    words(g, 'Show this at the counter.', 64, 1300, `32px ${DISPLAY}`);
    scanCode(g, skald.number.replaceAll(' ', ''), 766, 1036, 270);
  }
  return c;
}

async function makeCards(url) {
  await Promise.all([document.fonts.load(`80px ${DISPLAY}`), document.fonts.load(`80px ${HAND}`)]);
  const made = [['david-head-shave-gift-card', await shaveCard(url)], ['david-skald-coffee-gift-card', await coffeeCard()]];
  for (const [i, [name, canvas]] of made.entries()) {
    const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', .92));
    files.push(new File([blob], `${name}.jpg`, { type: 'image/jpeg' }));
    const img = document.getElementById(`card-${i + 1}`);
    img.src = URL.createObjectURL(blob);
    img.hidden = false;
  }
  saveButton.disabled = false;
}

// iPhones only put pictures in Photos through the share sheet; elsewhere a download does it
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

saveButton?.addEventListener('click', async () => {
  if (isApple) {
    if (!navigator.canShare?.({ files })) {
      saveNote.textContent = 'Press and hold each card, then choose Save to Photos.';
      return;
    }
    try {
      await navigator.share({ files });
    } catch (error) {
      if (error.name !== 'AbortError') saveNote.textContent = 'Press and hold each card, then choose Save to Photos.';
    }
    return;
  }
  for (const file of files) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    await new Promise(done => setTimeout(done, 400));   // browsers drop back-to-back downloads
  }
  saveNote.textContent = 'Saved. Both cards are in your downloads.';
});

if (keep) {
  if (isApple) saveButton.textContent = 'Save both to your photos';
  // Only iPhones can turn a saved picture into a Wallet pass
  if (/iPhone/.test(navigator.userAgent)) {
    const wallet = document.getElementById('wallet');
    wallet.hidden = false;
    wallet.addEventListener('click', () => document.getElementById('walletsteps').showModal());
  }
  makeCards(document.getElementById('giftcard').href).catch(error => {
    console.error(error);
    saveNote.textContent = 'The cards did not load. Refresh the page to try again.';
  });
}
