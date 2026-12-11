(function () {
  'use strict';

/* =========================================
   HELPERS
   ========================================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const store = {
  get(key, session) { try { return (session ? sessionStorage : localStorage).getItem(key); } catch (e) { return null; } },
  set(key, val, session) { try { (session ? sessionStorage : localStorage).setItem(key, val); } catch (e) { /* storage blocked */ } }
};

const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="100%" height="100%" fill="#EDE6D6"/>' +
  '<text x="50%" y="50%" fill="#C4932B" font-family="Georgia" font-size="30" text-anchor="middle">BidSpirit</text></svg>');

// Broken image fallback (works for images added later too)

document.addEventListener('error', function (e) {
  const t = e.target;
  if (!t || t.tagName !== 'IMG') return;
  // 1st failure: try the original image. 2nd failure: show the placeholder.
  if (t.dataset.orig && !t.dataset.triedOrig) { t.dataset.triedOrig = '1'; t.src = t.dataset.orig; return; }
  if (!t.dataset.fallback) { t.dataset.fallback = '1'; t.src = PLACEHOLDER; }
}, true);

/* =========================================
   DATA
   ========================================= */
const CURRENCIES = {
  USD: { symbol: '$', rate: 1 },
  PKR: { symbol: 'Rs. ', rate: 280 },   // approximate demo rate
  GBP: { symbol: '£', rate: 0.79 },
  EUR: { symbol: '€', rate: 0.92 }
};
let currency = 'USD';
const money = v => CURRENCIES[currency].symbol + Math.round(v * CURRENCIES[currency].rate).toLocaleString('en-US');

// Each click on + or - changes a bid by this amount (in USD)
const BID_STEP = 50;

const CATS = {
  'fine-art': { name: 'Fine Art' },
  'antiques': { name: 'Antiques' },
  'furniture': { name: 'Furniture' },
  'collectibles': { name: 'Collectibles' }
};
const ERAS = { victorian: 'Victorian', georgian: 'Georgian', imperial: '19th C. Imperial', renaissance: 'Renaissance', baroque: 'Baroque', edo: 'Edo Period' };

const SECTIONS = {
  popular: { label: 'Popular Items', status: 'Live', pill: 'live', dateLabel: 'Ends', priceLabel: 'Current Bid' },
  sponsored: { label: 'Sponsored Auction', status: 'Live', pill: 'live', dateLabel: 'Ends', priceLabel: 'Current Bid' },
  upcoming: { label: 'Upcoming Auction', status: 'Upcoming', pill: 'soon', dateLabel: 'Starts', priceLabel: 'Base Price' },
  completed: { label: 'Completed Auction', status: 'Completed', pill: 'done', dateLabel: 'Ended', priceLabel: 'Sold For' }
};

const P = 'assets/images/Popular Items/';
const S = 'assets/images/Sponsored Items/';
const U = 'https://images.unsplash.com/';
// Each lot's image. Local files must show the item named in the comment.
const IMG = {
  101: 'assets/images/items/gilded-pastoral-oil-painting-france.jpg',
  102: 'assets/images/items/georgian-brass-bracket-clock.jpg',
  103: 'assets/images/items/mahogany-salon-settee.jpg',
  104: 'assets/images/items/sevres-porcelain-vase-pair.jpg',
  105: 'assets/images/items/antique-landscape-canvas-italy.jpg',
  106: 'assets/images/items/carved-walnut-display-cabinet.jpg',
  107: 'assets/images/items/gilt-bronze-mantel-clock.jpg',
  108: U + 'photo-1610701596007-11502861dcfa?w=1600&q=90',  // porcelain figurine
  109: 'assets/images/items/classical-marble-bust.jpg',
  110: U + 'photo-1499933374294-4584851497cc?w=1600&q=90',  // writing desk

  201: 'assets/images/items/impressionist-garden-study.jpg',
  202: 'assets/images/items/french-giltwood-console-table.jpg',
  203: 'assets/images/items/decorative-bronze-sculpture.jpg',
  204: 'assets/images/items/porcelain-dinner-service.jpg',
  205: 'assets/images/items/old-master-portrait-study.jpg',

  301: U + 'photo-1578749556568-bc2c40e68b61?w=1600&q=90',  // blue and white urn
  302: U + 'photo-1577083552431-6e5fd01988ec?w=1600&q=90',  // harbour scene
  303: U + 'photo-1555041469-a586c61ea9bc?w=1600&q=90',     // carved armchair
  304: U + 'photo-1509048191080-d2984bad6ae5?w=1600&q=90',  // pocket watch
  305: 'assets/images/items/landscape-watercolour-scotland.jpg',

  401: U + 'photo-1509048191080-d2984bad6ae5?w=1600&q=90',  // pocket watch
  402: U + 'photo-1499933374294-4584851497cc?w=1600&q=90',  // writing desk
  403: 'assets/images/items/gilded-frame-oil-portrait.jpg',
  404: U + 'photo-1533090161767-e6ffed986c88?w=1600&q=90',  // brass telescope
  405: U + 'photo-1610701596007-11502861dcfa?w=1600&q=90'   // porcelain figurine
};

function it(lot, section, category, era, title, price, low, high, year, origin, cond, desc, img, date) {
  return {
    lot, section, category, era, title, price, low, high, year, origin, cond, desc,
    img: IMG[lot] || img,
    orig: img,
    date,
    base: section === 'upcoming' ? price : low,
    myBid: price + BID_STEP   // the amount shown in the card's bid box
  };
}
const items = [
  // ---- Popular Items ----
  it(101, 'popular', 'fine-art', 'victorian', 'Gilded Pastoral Oil Painting', 2450, 2000, 3000, '1878', 'France', 'Excellent', 'A framed oil landscape painting with a warm pastoral scene and gilded frame.', P + 'gal1.png', 'Dec 12, 2026'),
  it(102, 'popular', 'antiques', 'georgian', 'Georgian Brass Bracket Clock', 3100, 2600, 3400, '1795', 'London, England', 'Very Good', 'A traditional brass bracket clock with a classic dial and decorative case.', P + 'gal2.png', 'Dec 14, 2026'),
  it(103, 'popular', 'furniture', 'georgian', 'Mahogany Salon Settee', 4200, 3800, 5000, '1785', 'England', 'Excellent', 'An elegant carved mahogany settee inspired by Georgian salon furniture.', P + 'gal3.png', 'Dec 16, 2026'),
  it(104, 'popular', 'collectibles', 'victorian', 'Sèvres Porcelain Vase Pair', 1950, 1600, 2400, '1882', 'Paris, France', 'Very Good', 'A decorative pair of porcelain vases with gilded detailing.', P + 'gal4.png', 'Dec 18, 2026'),
  it(105, 'popular', 'fine-art', 'victorian', 'Antique Landscape Canvas', 2850, 2300, 3300, '1864', 'Italy', 'Good', 'A nineteenth-century landscape painting in a decorative frame.', P + 'gal5.png', 'Dec 20, 2026'),
  it(106, 'popular', 'furniture', 'victorian', 'Carved Walnut Display Cabinet', 3750, 3200, 4500, '1890', 'France', 'Very Good', 'A tall walnut cabinet with glass display doors and carved details.', P + 'gal6.png', 'Dec 22, 2026'),
  it(107, 'popular', 'antiques', 'imperial', 'Gilt Bronze Mantel Clock', 2250, 1800, 2700, '1870', 'Germany', 'Good', 'A decorative gilt-bronze mantel clock with ornate detailing.', P + '7.png', 'Dec 24, 2026'),
  it(108, 'popular', 'collectibles', 'victorian', 'Vintage Porcelain Figurine', 980, 750, 1200, '1895', 'Austria', 'Excellent', 'A finely detailed porcelain figurine suitable for a cabinet collection.', P + 'gal8.png', 'Dec 26, 2026'),
  it(109, 'popular', 'fine-art', 'imperial', 'Classical Marble Bust', 5200, 4500, 6000, '1840', 'Rome, Italy', 'Very Good', 'A classical-style carved marble portrait bust on a stone base.', P + 'gal9.png', 'Dec 28, 2026'),
  it(110, 'popular', 'furniture', 'imperial', 'Rosewood Writing Desk', 5100, 4000, 5500, '1875', 'Canton, China', 'Very Good', 'A richly grained rosewood writing desk with traditional craftsmanship.', P + 'gal10.png', 'Dec 30, 2026'),

  // ---- Sponsored Auctions ----
  it(201, 'sponsored', 'fine-art', 'victorian', 'Impressionist Garden Study', 6400, 5500, 7200, '1892', 'France', 'Excellent', 'A luminous garden study in the style of late nineteenth-century painting.', S + 'gal1.png', 'Dec 15, 2026'),
  it(202, 'sponsored', 'furniture', 'victorian', 'French Giltwood Console Table', 4800, 4200, 5600, '1880', 'France', 'Very Good', 'A carved giltwood console table with an elegant marble top.', S + 'gal2.png', 'Dec 19, 2026'),
  it(203, 'sponsored', 'antiques', 'imperial', 'Decorative Bronze Sculpture', 3500, 2900, 4100, '1865', 'Belgium', 'Very Good', 'A bronze decorative sculpture with a dark patinated finish.', S + 'gal3.png', 'Dec 23, 2026'),
  it(204, 'sponsored', 'collectibles', 'victorian', 'Antique Porcelain Dinner Service', 2700, 2200, 3200, '1888', 'England', 'Very Good', 'A collectible porcelain service with a refined decorative pattern.', S + 'gal4.png', 'Dec 27, 2026'),
  it(205, 'sponsored', 'fine-art', 'georgian', 'Old Master Portrait Study', 7200, 6500, 8500, '1802', 'Netherlands', 'Good', 'A traditional portrait study presented in a period-style frame.', S + 'gal5.png', 'Jan 03, 2027'),

  // ---- Upcoming Auctions ----
  it(301, 'upcoming', 'antiques', 'imperial', 'Blue and White Imperial Urn', 1400, 1500, 2200, '19th Century', 'Jingdezhen, China', 'Excellent', 'A blue-and-white porcelain urn inspired by imperial decorative arts.', U + 'photo-1578749556568-bc2c40e68b61?w=800', 'Dec 12, 2026'),
  it(302, 'upcoming', 'fine-art', 'georgian', 'Classical Harbour Scene', 2800, 3000, 4200, '1810', 'Venice, Italy', 'Good', 'A classical harbour scene depicting historic European coastal life.', U + 'photo-1577083552431-6e5fd01988ec?w=800', 'Dec 15, 2026'),
  it(303, 'upcoming', 'furniture', 'victorian', 'Victorian Carved Armchair', 1850, 1600, 2300, '1885', 'England', 'Very Good', 'A carved wooden armchair with upholstered seat and back.', U + 'photo-1555041469-a586c61ea9bc?w=800', 'Dec 18, 2026'),
  it(304, 'upcoming', 'collectibles', 'victorian', 'Silver Pocket Watch', 1650, 1300, 1900, '1891', 'Switzerland', 'Good', 'A collectible mechanical pocket watch with a silver case.', U + 'photo-1509048191080-d2984bad6ae5?w=800', 'Dec 21, 2026'),
  it(305, 'upcoming', 'fine-art', 'georgian', 'Landscape Watercolour', 1250, 1000, 1600, '1820', 'Scotland', 'Very Good', 'A delicate landscape watercolour in a simple period frame.', U + 'photo-1579783902614-a3fb3927b6a5?w=800', 'Dec 28, 2026'),

  // ---- Completed Auctions ----
  it(401, 'completed', 'collectibles', 'victorian', 'Gold Chronometer Pocket Watch', 3650, 2800, 3500, '1889', 'Switzerland', 'Good', 'An antique gold-tone chronometer pocket watch with mechanical detailing.', U + 'photo-1509048191080-d2984bad6ae5?w=800', 'Nov 28, 2026'),
  it(402, 'completed', 'furniture', 'imperial', 'Carved Rosewood Writing Desk', 5100, 4000, 5500, '19th Century', 'Canton, China', 'Very Good', 'A beautifully carved rosewood writing desk with traditional design.', U + 'photo-1499933374294-4584851497cc?w=800', 'Nov 25, 2026'),
  it(403, 'completed', 'fine-art', 'victorian', 'Gilded Frame Oil Portrait', 4300, 3500, 4700, '1872', 'France', 'Excellent', 'A formal oil portrait in a richly decorated gilded frame.', U + 'photo-1579783902614-a3fb3927b6a5?w=800', 'Nov 22, 2026'),
  it(404, 'completed', 'antiques', 'georgian', 'Antique Brass Telescope', 2150, 1700, 2400, '1798', 'England', 'Very Good', 'A brass nautical telescope with a traditional leather-covered barrel.', U + 'photo-1533090161767-e6ffed986c88?w=800', 'Nov 18, 2026'),
  it(405, 'completed', 'collectibles', 'victorian', "Porcelain Collector's Figurine", 1320, 900, 1400, '1886', 'Germany', 'Very Good', 'A decorative porcelain figurine from a nineteenth-century collection.', U + 'photo-1610701596007-11502861dcfa?w=800', 'Nov 12, 2026')
];

// Real museum artworks (public domain, images from Wikimedia Commons).
const commons = file => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=1280';

const REAL = {
  101: { title: 'A Sunday on La Grande Jatte', era: 'victorian', year: '1884–86', origin: 'Paris, France',
         desc: 'Georges Seurat, oil on canvas. Parisians relax by the Seine, painted in tiny dots of colour. Art Institute of Chicago.',
         file: 'A Sunday on La Grande Jatte, Georges Seurat, 1884.jpg' },
  105: { title: 'The Birth of Venus', era: 'renaissance', year: 'c. 1485', origin: 'Florence, Italy',
         desc: 'Sandro Botticelli, tempera on canvas. The goddess Venus arrives on a shell. Uffizi Gallery, Florence.',
         file: 'Sandro Botticelli - La nascita di Venere - Google Art Project - edited.jpg' },
  201: { title: 'Water Lilies', era: 'victorian', year: '1906', origin: 'Giverny, France',
         desc: 'Claude Monet, oil on canvas, 87.6 × 92.7 cm. A close view of his lily pond. Art Institute of Chicago.',
         file: 'Claude Monet - Water Lilies - 1906, Ryerson.jpg' },
  205: { title: 'The Milkmaid', era: 'baroque', year: 'c. 1657–58', origin: 'Delft, Netherlands',
         desc: 'Johannes Vermeer, oil on canvas. A maid pours milk in a quiet kitchen. Rijksmuseum, Amsterdam.',
         file: 'Johannes Vermeer - Het melkmeisje - Google Art Project.jpg' },
  302: { title: 'The Starry Night', era: 'victorian', year: '1889', origin: 'Saint-Rémy, France',
         desc: 'Vincent van Gogh, oil on canvas. A swirling night sky over a village. Museum of Modern Art, New York.',
         file: 'Van Gogh - Starry Night - Google Art Project.jpg' },
  305: { title: 'The Great Wave off Kanagawa', era: 'edo', year: 'c. 1831', origin: 'Edo, Japan',
         desc: 'Katsushika Hokusai, colour woodblock print from the series Thirty-six Views of Mount Fuji.',
         file: 'Great Wave off Kanagawa2.jpg' },
  403: { title: 'Mona Lisa', era: 'renaissance', year: 'c. 1503–19', origin: 'Florence, Italy',
         desc: 'Leonardo da Vinci, oil on poplar panel. A seated woman with a calm expression. Louvre, Paris.',
         file: 'Mona Lisa, by Leonardo da Vinci, from C2RMF retouched.jpg' },

  // NEW: these three used the same photo as another lot, so each now has its own picture and heading
  401: { title: 'Antique Pocket Watch with Chain', era: 'victorian', year: 'c. 1890', origin: 'Europe',
         desc: 'A classic antique pocket watch with a polished case and a fine chain.',
         file: 'Pocket watch with chain.jpg' },
  402: { title: 'Folding Bureau Brisé Desk', era: 'georgian', year: '18th Century', origin: 'France',
         desc: 'A small French writing desk with a folding top. Metropolitan Museum of Art, New York.',
         file: 'Small desk with folding top (bureau brisé) MET DP102696.jpg' },
  405: { title: 'Verge Escapement Pocket Watch', era: 'victorian', year: '1845', origin: 'Europe',
         desc: 'A mechanical pocket watch from 1845 with a traditional verge escapement movement.',
         file: '1845 Verge Escapement pocket watch.jpg' }
};

items.forEach(i => {
  const r = REAL[i.lot];
  if (r) Object.assign(i, r, { img: commons(r.file) });
});

const galleryImages = [
  { src: 'https://i.pinimg.com/736x/a5/e5/e7/a5e5e7c9205178c0c5c4fa26947330fb.jpg', cap: 'Auction house highlights' },
  { src: 'https://i.pinimg.com/736x/25/5b/5c/255b5c32034e2676b5548d1158e7bf28.jpg', cap: 'Rare collectible' },
  { src: 'https://i.pinimg.com/1200x/5b/86/ec/5b86ec248d504dcd80399a74f2fe2ecd.jpg', cap: 'Antique treasure' },
  { src: 'https://i.pinimg.com/236x/95/37/e2/9537e274c00a22f983383d7f5d3ccc05.jpg', cap: 'Fine art display' },
  { src: 'https://i.pinimg.com/1200x/1e/0d/65/1e0d659cd69478f1f78ac2d2bb2fba90.jpg', cap: 'Decorative piece' },
  { src: 'https://i.pinimg.com/736x/04/20/dc/0420dc741f53670d290df7895007d49a.jpg', cap: 'Vintage find' },
  // NEW: two auction hall pictures (Wikimedia Commons) replace "Imperial porcelain" and "Carved furniture"
  { src: commons("Microcosm of London Plate 006 - Auction Room, Christie's.jpg"), cap: "Auction room at Christie's, London" },
  { src: commons('Auction Scene - Galerie Georges Petit, Paris (1911) Gustave Francois.png'), cap: 'Auction hall in Paris, 1911' }
];

/* =========================================
   RENDERING (cards, categories, gallery)
   ========================================= */
// NEW: bid box (only live auctions can be bid on)
function bidHTML(i) {
  if (SECTIONS[i.section].pill !== 'live') return '';
  return `
              <div class="bid-box" data-lot="${i.lot}">
                <button type="button" class="bid-step" data-bid="down" aria-label="Decrease bid">&minus;</button>
                <span class="bid-amount" aria-live="polite">${money(i.myBid)}</span>
                <button type="button" class="bid-step" data-bid="up" aria-label="Increase bid">+</button>
                <button type="button" class="btn-bid" data-bid="place">Bid</button>
              </div>`;
}

function cardHTML(i) {
  const s = SECTIONS[i.section];
  return `
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
          <article class="item-card" data-lot="${i.lot}">
            <div class="item-img">
              <span class="status-pill ${s.pill}">${s.status}</span>
              <img src="${esc(i.img)}" data-orig="${esc(i.orig)}" alt="${esc(i.title)}" loading="lazy">
            </div>
            <div class="item-body">
              <div class="item-top">
                <span class="badge bs-section-badge">${s.label}</span>
                <span class="bs-lot-num">Lot #${i.lot} • ${CATS[i.category].name}</span>
              </div>
              <h3 class="item-title" title="${esc(i.title)}">${esc(i.title)}</h3>
              <p class="item-meta">${ERAS[i.era]} • ${esc(i.year)} • ${esc(i.origin)}</p>
              <p class="item-desc">${esc(i.desc)}</p>
              <div class="item-foot">
                <div><span class="price-label">${s.priceLabel}</span><span class="price-value">${money(i.price)}</span>${i.section === 'upcoming' ? '' : '<span class="base-price">Base price ' + money(i.base) + '</span>'}</div>
                <button type="button" class="btn-details" aria-label="View details of ${esc(i.title)}">View Details</button>
              </div>${bidHTML(i)}
            </div>
          </article>
        </div>`;
}

let activeCat = 'fine-art';

function renderCategory() {
  const list = items.filter(i => i.category === activeCat);
  $('#catPanelTitle').textContent = CATS[activeCat].name + ' — ' + list.length + ' items';
  $('#categoryGrid').innerHTML = list.map(cardHTML).join('');
  $$('.cat-card').forEach(btn => {
    const on = btn.dataset.cat === activeCat;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on);
  });
}

function renderAll() {
  Object.keys(SECTIONS).forEach(sec => {
    $('#' + sec + 'Grid').innerHTML = items.filter(i => i.section === sec).map(cardHTML).join('');
  });
  renderCategory();
}

function setCategory(cat) {
  if (!CATS[cat]) return;
  activeCat = cat;
  renderCategory();
}

// category counts
$$('[data-count]').forEach(el => {
  const n = items.filter(i => i.category === el.dataset.count).length;
  el.textContent = n + ' items';
});

// gallery
$('#galleryGrid').innerHTML = galleryImages.map((g, idx) => `
      <div class="col-6 col-md-4 col-lg-3">
        <button type="button" class="gal-item" data-idx="${idx}" aria-label="Enlarge image: ${esc(g.cap)}">
          <img src="${esc(g.src)}" alt="${esc(g.cap)}" loading="lazy">
          <span class="gal-cap">${esc(g.cap)}</span>
        </button>
      </div>`).join('');

renderAll();

/* =========================================
   BIDDING (+ / - / Bid buttons on the cards)
   ========================================= */
function handleBid(btn) {
  const lot = Number(btn.closest('.bid-box').dataset.lot);
  const i = items.find(x => x.lot === lot);
  const action = btn.dataset.bid;

  if (action === 'up') i.myBid += BID_STEP;
  if (action === 'down') i.myBid = Math.max(i.price + BID_STEP, i.myBid - BID_STEP);  // must beat the current bid
  if (action === 'place') {
    i.price = i.myBid;               // my bid becomes the current bid
    i.myBid = i.price + BID_STEP;    // next bid starts one step higher
    $('#welcomeToastBody').textContent = 'Bid placed: ' + money(i.price) + ' on ' + i.title;
    toast.show();
  }

  // update every card of this lot (it can appear in a section and in a category)
  $$('.item-card[data-lot="' + lot + '"]').forEach(card => {
    $('.price-value', card).textContent = money(i.price);
    $('.bid-amount', card).textContent = money(i.myBid);
  });
}

/* =========================================
   POPUPS (item details + gallery)
   ========================================= */
const itemModal = new bootstrap.Modal($('#itemModal'));
const galleryModal = new bootstrap.Modal($('#galleryModal'));

function openItem(lot) {
  const i = items.find(x => x.lot === lot);
  if (!i) return;
  const s = SECTIONS[i.section];
  $('#itemModalTitle').textContent = i.title;
  const img = $('#itemModalImage');
  img.dataset.fallback = '';
  img.dataset.triedOrig = '';
  img.dataset.orig = i.orig;
  img.src = i.img;
  img.alt = i.title;
  $('#itemModalDesc').textContent = i.desc;

  const rows = [
    ['Auction Status', s.status + ' — ' + s.dateLabel + ' ' + i.date],
    ['Lot Number', '#' + i.lot],
    ['Category', CATS[i.category].name],
    ['Era', ERAS[i.era]],
    ['Year', i.year],
    ['Origin', i.origin],
    ['Condition', i.cond],
    ['Base Price', money(i.base)]
  ];
  if (i.section !== 'upcoming') rows.push([i.section === 'completed' ? 'Sold Price' : 'Current Bid', money(i.price)]);
  rows.push(['Estimated Value', money(i.low) + ' – ' + money(i.high)]);

  $('#itemModalInfo').innerHTML = rows.map(r => `<div class="info-row"><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('');
  itemModal.show();
}

function openGallery(idx) {
  const g = galleryImages[idx];
  if (!g) return;
  $('#galleryModalTitle').textContent = g.cap;
  const img = $('#galleryModalImg');
  img.dataset.fallback = '';
  img.src = g.src;
  img.alt = g.cap;
  galleryModal.show();
}

document.addEventListener('click', function (e) {
  const bid = e.target.closest('[data-bid]');           // bid buttons must not open the popup
  if (bid) { handleBid(bid); return; }
  const card = e.target.closest('.item-card');
  if (card) { openItem(Number(card.dataset.lot)); return; }
  const gal = e.target.closest('.gal-item');
  if (gal) { openGallery(Number(gal.dataset.idx)); return; }
  const cat = e.target.closest('.cat-card');
  if (cat) { setCategory(cat.dataset.cat); return; }
  const link = e.target.closest('[data-cat-link]');
  if (link) { setCategory(link.dataset.catLink); }
});

/* =========================================
   CURRENCY
   ========================================= */
$('#currencySelect').addEventListener('change', function () {
  currency = this.value;
  renderAll();
});

/* =========================================
   PERSONALIZED WELCOME (first name, kept for the session)
   ========================================= */
const nameModalEl = $('#nameModal');
const nameModal = new bootstrap.Modal(nameModalEl);
const nameInput = $('#firstNameInput');
const nameBtn = $('#visitorName');
const toast = new bootstrap.Toast($('#welcomeToast'));

function cleanName(raw) {
  const first = (raw || '').trim().split(/\s+/)[0];
  if (!/^\p{L}[\p{L}'’-]{0,29}$/u.test(first)) return null;
  return first.charAt(0).toUpperCase() + first.slice(1);
}

function setVisitor(name, announce) {
  store.set('bs_visitor', name, true);
  nameBtn.textContent = 'Welcome, ' + name + '!';
  if (announce) {
    $('#welcomeToastBody').textContent = 'Welcome, ' + name + '!';
    toast.show();
  }
}

nameModalEl.addEventListener('shown.bs.modal', () => nameInput.focus());

$('#nameForm').addEventListener('submit', function (e) {
  e.preventDefault();
  const name = cleanName(nameInput.value);
  if (!name) { nameInput.classList.add('is-invalid'); nameInput.focus(); return; }
  nameInput.classList.remove('is-invalid');
  setVisitor(name, true);
  nameModal.hide();
});
nameInput.addEventListener('input', () => nameInput.classList.remove('is-invalid'));

$('#skipNameBtn').addEventListener('click', function () {
  setVisitor('Guest', true);
  nameModal.hide();
});

nameBtn.addEventListener('click', function () {
  const current = store.get('bs_visitor', true);
  nameInput.value = current && current !== 'Guest' ? current : '';
  nameModal.show();
});

const savedName = store.get('bs_visitor', true);
if (savedName) { setVisitor(savedName, false); } else { nameModal.show(); }

/* =========================================
   DEMO VISITOR COUNTER (frontend only)
   ========================================= */
(function () {
  let count = parseInt(store.get('bs_visits', false), 10);
  if (!count || count < 1250) count = 1250;
  if (!store.get('bs_counted', true)) {
    count += 1;
    store.set('bs_visits', String(count), false);
    store.set('bs_counted', '1', true);
  }
  $('#visitorCount').textContent = count.toLocaleString('en-US');
})();

/* =========================================
   BOTTOM TICKER: date, time, location
   ========================================= */
function updateTicker() {
  const now = new Date();
  const d = now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const t = now.toLocaleTimeString();
  $$('.tk-date').forEach(el => el.textContent = d);
  $$('.tk-time').forEach(el => el.textContent = t);
}
function setLocation(text) { $$('.tk-loc').forEach(el => el.textContent = text); }

updateTicker();
setInterval(updateTicker, 1000);

(function () {
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown time zone').replace(/_/g, ' ');
  const fallback = 'Location unavailable (time zone: ' + tz + ')';
  if (!('geolocation' in navigator)) { setLocation(fallback); return; }
  navigator.geolocation.getCurrentPosition(
    pos => setLocation('Lat ' + pos.coords.latitude.toFixed(2) + '°, Lon ' + pos.coords.longitude.toFixed(2) + '°'),
    () => setLocation(fallback),
    { timeout: 8000, maximumAge: 600000 }
  );
})();

/* =========================================
   ABOUT: BID EXAMPLE TOGGLE
   ========================================= */
(function () {
  const btn = $('#exampleBtn'), text = $('#bidText');
  let shown = false;
  btn.addEventListener('click', function () {
    shown = !shown;
    text.innerHTML = shown
      ? '<strong>Example:</strong> An antique watch starts at <strong>Rs. 10,000</strong>. Visitor A offers Rs. 11,000, Visitor B offers Rs. 12,000 and Visitor C offers <strong>Rs. 13,000</strong>. The highest offer wins!'
      : '<strong>Bidding</strong> means offering a price to buy an auction item. Each new bid must beat the current offer, and the highest bidder when the auction ends wins the item.';
    btn.textContent = shown ? 'Show Definition' : 'Show Bid Example';
  });
})();

/* =========================================
   FEEDBACK: slider + stars + form
   ========================================= */
(function () {
  const slides = [
    { quote: '"The team\'s expertise and communication were exceptional."', author: 'Sarah Mitchell', role: '• Verified Visitor' },
    { quote: '"Found rare antique pieces with smooth and honest bidding."', author: 'Daniel Brooks', role: '• Collector' },
    { quote: '"Clean layout, clear item details, and great auction support."', author: 'Claire Bennett', role: '• Regular Bidder' }
  ];
  let index = 0, timer = null;
  const quoteEl = $('#testimonialQuote'), authorEl = $('#testimonialAuthor'), roleEl = $('#testimonialRole'), dotsBox = $('#sliderDots');

  function buildDots() {
    dotsBox.innerHTML = '';
    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'slider-dot' + (i === index ? ' active' : '');
      dot.setAttribute('aria-label', 'Show feedback ' + (i + 1));
      dot.addEventListener('click', () => { show(i); restart(); });
      dotsBox.appendChild(dot);
    });
  }
  function show(i) {
    index = (i + slides.length) % slides.length;
    quoteEl.textContent = slides[index].quote;
    authorEl.textContent = slides[index].author;
    roleEl.textContent = slides[index].role;
    $$('.slider-dot').forEach((d, n) => d.classList.toggle('active', n === index));
  }
  function restart() {
    clearInterval(timer);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => show(index + 1), 7000);
  }
  $('#prevSlide').addEventListener('click', () => { show(index - 1); restart(); });
  $('#nextSlide').addEventListener('click', () => { show(index + 1); restart(); });
  buildDots(); show(0); restart();

  // stars
  let stars = 0;
  const starBtns = $$('.star-btn'), ratingText = $('#ratingText'), status = $('#statusText');
  starBtns.forEach(btn => btn.addEventListener('click', function () {
    stars = Number(this.dataset.value);
    ratingText.textContent = stars + ' / 5 Stars';
    starBtns.forEach((s, i) => s.classList.toggle('active', i < stars));
  }));

  // submit
  $('#feedbackForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const box = $('#commentInput');
    const comment = box.value.trim();
    status.classList.add('error');
    if (stars === 0) { status.textContent = 'Please click a star to rate.'; return; }
    if (comment === '') { status.textContent = 'Please write your feedback.'; box.focus(); return; }

    status.classList.remove('error');
    status.textContent = 'Thank you for your ' + stars + '-star feedback!';

    const visitor = store.get('bs_visitor', true) || 'Guest';
    slides.unshift({ quote: '"' + comment + '"', author: visitor, role: '• ' + stars + '/5 Stars' });
    buildDots(); show(0); restart();

    box.value = '';
    stars = 0;
    ratingText.textContent = 'Rate us';
    starBtns.forEach(s => s.classList.remove('active'));
  });
})();

/* =========================================
   NAVIGATION: active link on scroll + click, close mobile menu
   ========================================= */
(function () {
  const menu = $('#navbarMenu');
  new bootstrap.ScrollSpy(document.body, { target: '#navbarMenu', rootMargin: '-90px 0px -55% 0px' });

  $$('#navbarMenu .nav-link:not(.dropdown-toggle), #navbarMenu .dropdown-item').forEach(link => {
    link.addEventListener('click', function () {
      $$('#navbarMenu .nav-link, #navbarMenu .dropdown-item').forEach(l => l.classList.remove('active'));
      this.classList.add('active');
      if (menu.classList.contains('show')) {
        const inst = bootstrap.Collapse.getInstance(menu);
        if (inst) inst.hide();
      }
    });
  });
})();

(function () {
  const els = $$('.fade-section');
  if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('is-visible')); return; }
  document.documentElement.classList.add('js-ready');   // <-- new line
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => en.target.classList.toggle('is-visible', en.isIntersecting));
  }, { threshold: 0.06 });
  els.forEach(el => io.observe(el));
})();

})();