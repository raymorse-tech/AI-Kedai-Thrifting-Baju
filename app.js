(function () {
  'use strict';

  // Konfigurasi publik (bukan rahasia). Ganti dengan nomor WhatsApp toko, format internasional tanpa + atau 0 di depan.
  var CONFIG = {
    WA_NUMBER: '6281234567890',
    STORE: 'Kedai Thrifting Baju Morse',
    STORAGE_KEY: 'morse_cart_v1'
  };

  var PRODUCTS = [
    { id: 'p01', name: 'Kemeja Flanel Kotak Merah', category: 'Kemeja', size: 'L', cond: 'Seperti Baru', price: 65000, icon: '👔' },
    { id: 'p02', name: 'Kemeja Denim Vintage', category: 'Kemeja', size: 'M', cond: 'Bagus', price: 85000, icon: '👔' },
    { id: 'p03', name: 'Kaos Band Retro 90an', category: 'Kaos', size: 'L', cond: 'Bagus', price: 55000, icon: '👕' },
    { id: 'p04', name: 'Kaos Polos Katun Krem', category: 'Kaos', size: 'M', cond: 'Seperti Baru', price: 30000, icon: '👕' },
    { id: 'p05', name: 'Kaos Oversize Grafis', category: 'Kaos', size: 'XL', cond: 'Bagus', price: 45000, icon: '👕' },
    { id: 'p06', name: 'Jaket Bomber Hitam', category: 'Jaket', size: 'L', cond: 'Bagus', price: 135000, icon: '🧥' },
    { id: 'p07', name: 'Jaket Jeans Washed', category: 'Jaket', size: 'M', cond: 'Layak Pakai', price: 110000, icon: '🧥' },
    { id: 'p08', name: 'Hoodie Zip Abu Tua', category: 'Jaket', size: 'XL', cond: 'Seperti Baru', price: 95000, icon: '🧥' },
    { id: 'p09', name: 'Celana Chino Coklat', category: 'Celana', size: '32', cond: 'Bagus', price: 75000, icon: '👖' },
    { id: 'p10', name: 'Celana Jeans Lurus Biru', category: 'Celana', size: '30', cond: 'Bagus', price: 90000, icon: '👖' },
    { id: 'p11', name: 'Celana Kulot Linen Krem', category: 'Celana', size: 'M', cond: 'Seperti Baru', price: 60000, icon: '👖' },
    { id: 'p12', name: 'Dress Midi Floral', category: 'Dress', size: 'M', cond: 'Seperti Baru', price: 80000, icon: '👗' },
    { id: 'p13', name: 'Rok Plisket Hijau Sage', category: 'Dress', size: 'S', cond: 'Bagus', price: 50000, icon: '👗' },
    { id: 'p14', name: 'Topi Baseball Klasik', category: 'Aksesoris', size: 'All', cond: 'Bagus', price: 25000, icon: '🧢' },
    { id: 'p15', name: 'Syal Rajut Wol', category: 'Aksesoris', size: 'All', cond: 'Seperti Baru', price: 35000, icon: '🧣' },
    { id: 'p16', name: 'Tas Selempang Kanvas', category: 'Aksesoris', size: 'All', cond: 'Layak Pakai', price: 40000, icon: '👜' }
  ];

  var BY_ID = {};
  PRODUCTS.forEach(function (p) { BY_ID[p.id] = p; });

  var state = { category: 'Semua', query: '', sort: 'default', cart: [] };
  var $ = function (id) { return document.getElementById(id); };
  var lastFocus = null;

  // ---------- Util ----------
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function rupiah(n) {
    return 'Rp' + new Intl.NumberFormat('id-ID').format(n);
  }

  function toneOf(id) {
    var n = parseInt(id.slice(1), 10) || 0;
    return 'tone-' + (n % 6);
  }

  // ---------- Penyimpanan ----------
  function loadCart() {
    try {
      var raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      var data = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(data)) return [];
      var seen = {};
      return data.filter(function (id) {
        if (typeof id !== 'string' || !BY_ID[id] || seen[id]) return false;
        seen[id] = true;
        return true;
      });
    } catch (e) {
      return [];
    }
  }

  function saveCart() {
    try { localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state.cart)); } catch (e) { /* penyimpanan tidak tersedia */ }
  }

  // ---------- Toast ----------
  function toast(message, isError) {
    var zone = $('toast-zone');
    var t = el('div', 'toast' + (isError ? ' error' : ''), message);
    zone.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, 2400);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2800);
  }

  // ---------- Katalog ----------
  function categories() {
    var list = ['Semua'];
    PRODUCTS.forEach(function (p) { if (list.indexOf(p.category) === -1) list.push(p.category); });
    return list;
  }

  function renderCategories() {
    var box = $('category-list');
    box.textContent = '';
    categories().forEach(function (c) {
      var b = el('button', 'chip' + (c === state.category ? ' active' : ''), c);
      b.type = 'button';
      b.setAttribute('aria-pressed', c === state.category ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.category = c;
        renderCategories();
        renderProducts();
      });
      box.appendChild(b);
    });
  }

  function filtered() {
    var q = state.query.trim().toLowerCase();
    var list = PRODUCTS.filter(function (p) {
      var okCat = state.category === 'Semua' || p.category === state.category;
      var okQ = !q || (p.name + ' ' + p.category + ' ' + p.cond).toLowerCase().indexOf(q) !== -1;
      return okCat && okQ;
    });
    if (state.sort === 'low') list.sort(function (a, b) { return a.price - b.price; });
    if (state.sort === 'high') list.sort(function (a, b) { return b.price - a.price; });
    if (state.sort === 'name') list.sort(function (a, b) { return a.name.localeCompare(b.name, 'id'); });
    return list;
  }

  function inCart(id) { return state.cart.indexOf(id) !== -1; }

  function productCard(p) {
    var card = el('article', 'card product');
    var thumb = el('div', 'thumb ' + toneOf(p.id));
    thumb.appendChild(el('span', '', p.icon));
    thumb.appendChild(el('span', 'cond', p.cond));
    thumb.setAttribute('role', 'img');
    thumb.setAttribute('aria-label', p.name);
    var body = el('div', 'p-body');
    body.appendChild(el('span', 'p-cat', p.category));
    body.appendChild(el('h3', 'p-name', p.name));
    body.appendChild(el('p', 'p-meta', 'Ukuran ' + p.size));
    body.appendChild(el('p', 'p-price', rupiah(p.price)));
    var added = inCart(p.id);
    var btn = el('button', 'btn p-btn ' + (added ? 'btn-outline' : 'btn-primary'), added ? 'Sudah di Keranjang' : '+ Keranjang');
    btn.type = 'button';
    btn.disabled = added;
    btn.addEventListener('click', function () { addToCart(p.id); });
    body.appendChild(btn);
    card.appendChild(thumb);
    card.appendChild(body);
    return card;
  }

  function renderProducts() {
    var grid = $('product-grid');
    var list = filtered();
    grid.textContent = '';
    list.forEach(function (p) { grid.appendChild(productCard(p)); });
    $('result-count').textContent = 'Menampilkan ' + list.length + ' dari ' + PRODUCTS.length + ' produk';
    $('empty-state').hidden = list.length !== 0;
    grid.hidden = list.length === 0;
  }

  // ---------- Keranjang ----------
  function addToCart(id) {
    if (!BY_ID[id] || inCart(id)) return;
    state.cart.push(id);
    saveCart();
    renderCart();
    renderProducts();
    toast(BY_ID[id].name + ' masuk keranjang');
  }

  function removeFromCart(id) {
    state.cart = state.cart.filter(function (x) { return x !== id; });
    saveCart();
    renderCart();
    renderProducts();
    toast('Barang dihapus dari keranjang');
  }

  function total() {
    return state.cart.reduce(function (sum, id) { return sum + BY_ID[id].price; }, 0);
  }

  function renderCart() {
    var box = $('cart-items');
    box.textContent = '';
    if (state.cart.length === 0) {
      var empty = el('div', 'cart-empty');
      empty.appendChild(el('p', '', '🛍️'));
      empty.appendChild(el('p', '', 'Keranjangmu masih kosong.'));
      box.appendChild(empty);
    } else {
      state.cart.forEach(function (id) {
        var p = BY_ID[id];
        var row = el('div', 'cart-item');
        row.appendChild(el('div', 'ci-thumb ' + toneOf(p.id), p.icon));
        var info = el('div', 'ci-info');
        info.appendChild(el('div', 'ci-name', p.name));
        info.appendChild(el('div', 'ci-meta', p.category + ' \u2022 Ukuran ' + p.size));
        info.appendChild(el('div', 'ci-price', rupiah(p.price)));
        var rm = el('button', 'btn btn-icon ci-remove', 'Hapus');
        rm.type = 'button';
        rm.setAttribute('aria-label', 'Hapus ' + p.name + ' dari keranjang');
        rm.addEventListener('click', function () { removeFromCart(id); });
        row.appendChild(info);
        row.appendChild(rm);
        box.appendChild(row);
      });
    }
    $('cart-total').textContent = rupiah(total());
    $('cart-badge').textContent = String(state.cart.length);
    $('checkout-btn').disabled = state.cart.length === 0;
    $('clear-cart').hidden = state.cart.length === 0;
  }

  function openCart() {
    lastFocus = document.activeElement;
    $('overlay').hidden = false;
    var d = $('cart-drawer');
    d.classList.add('open');
    d.setAttribute('aria-hidden', 'false');
    $('cart-close').focus();
  }

  function closeCart() {
    $('overlay').hidden = true;
    var d = $('cart-drawer');
    d.classList.remove('open');
    d.setAttribute('aria-hidden', 'true');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // ---------- Modal ----------
  function openModal() { $('modal').hidden = false; $('modal-cancel').focus(); }
  function closeModal() { $('modal').hidden = true; }

  // ---------- Checkout WhatsApp ----------
  function validName(raw) {
    var name = raw.replace(/\s+/g, ' ').trim();
    if (name.length < 2 || name.length > 40) return null;
    if (!/^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F .'\-]*$/.test(name)) return null;
    return name;
  }

  function checkout() {
    var err = $('name-error');
    if (state.cart.length === 0) { toast('Keranjang masih kosong', true); return; }
    var name = validName($('buyer-name').value);
    if (!name) {
      err.textContent = 'Isi nama 2-40 karakter (huruf, spasi, titik, apostrof, atau strip).';
      err.hidden = false;
      $('buyer-name').focus();
      return;
    }
    err.hidden = true;
    var lines = ['Halo ' + CONFIG.STORE + ', saya ' + name + ' ingin memesan:', ''];
    state.cart.forEach(function (id, i) {
      var p = BY_ID[id];
      lines.push((i + 1) + '. ' + p.name + ' (Ukuran ' + p.size + ') - ' + rupiah(p.price));
    });
    lines.push('', 'Total: ' + rupiah(total()), 'Mohon info ketersediaan dan cara pembayaran. Terima kasih!');
    var url = 'https://wa.me/' + CONFIG.WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));
    var w = window.open(url, '_blank', 'noopener,noreferrer');
    if (!w) window.location.assign(url);
    toast('Membuka WhatsApp...');
  }

  // ---------- Navigasi ----------
  function setupNav() {
    var nav = $('main-nav');
    var tgl = $('nav-toggle');
    tgl.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      tgl.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('open');
        tgl.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // ---------- Init ----------
  function init() {
    state.cart = loadCart();
    $('year').textContent = String(new Date().getFullYear());
    $('contact-wa').href = 'https://wa.me/' + CONFIG.WA_NUMBER + '?text=' + encodeURIComponent('Halo ' + CONFIG.STORE + ', saya ingin bertanya.');

    renderCategories();
    renderProducts();
    renderCart();
    setupNav();

    $('search-input').addEventListener('input', function (e) {
      state.query = e.target.value.slice(0, 60);
      renderProducts();
    });
    $('sort-select').addEventListener('change', function (e) {
      state.sort = e.target.value;
      renderProducts();
    });
    $('reset-filter').addEventListener('click', function () {
      state.category = 'Semua';
      state.query = '';
      state.sort = 'default';
      $('search-input').value = '';
      $('sort-select').value = 'default';
      renderCategories();
      renderProducts();
    });

    $('cart-open').addEventListener('click', openCart);
    $('cart-close').addEventListener('click', closeCart);
    $('overlay').addEventListener('click', closeCart);
    $('checkout-btn').addEventListener('click', checkout);
    $('clear-cart').addEventListener('click', openModal);
    $('modal-cancel').addEventListener('click', closeModal);
    $('modal-confirm').addEventListener('click', function () {
      state.cart = [];
      saveCart();
      renderCart();
      renderProducts();
      closeModal();
      toast('Keranjang dikosongkan');
    });
    $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) closeModal(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('modal').hidden) closeModal();
      else if ($('cart-drawer').classList.contains('open')) closeCart();
    });
    $('buyer-name').addEventListener('input', function () { $('name-error').hidden = true; });
  }

  init();
})();
