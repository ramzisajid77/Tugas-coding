const menu = [
  { id:1, nama:"Ayam Crispy Saus Mentai", harga:12000, img:"./images/mentai.jpg", desc:"Ayam renyah dengan saus mentai premium.", sauceList:["Mentai","Keju","Sadis","BBQ","Lada Hitam"], spicy:1, stars:4.8 },
  { id:2, nama:"Ayam Crispy Saus Keju", harga:12000, img:"./images/keju.jpg", desc:"Creamy & gurih dengan saus keju spesial.", sauceList:["Keju","Mentai","BBQ","Sadis","Lada Hitam"], spicy:0, stars:4.7 },
  { id:3, nama:"Ayam Crispy Saus Sadis", harga:12000, img:"./images/sadis.jpg", desc:"Pedas meresap bikin ketagihan!", sauceList:["Sadis","Mentai","BBQ","Keju","Lada Hitam"], spicy:3, stars:4.9 },
  { id:4, nama:"Ayam Crispy Saus BBQ", harga:12000, img:"./images/bbq.jpg", desc:"Rasa barbeque kaya & berasap.", sauceList:["BBQ","Keju","Mentai","Sadis","Lada Hitam"], spicy:1, stars:4.6 },
  { id:5, nama:"Crispy Saus Lada Hitam", harga:12000, img:"./images/lada.jpg", desc:"Aroma lada hitam yang menggoda.", sauceList:["Lada Hitam","BBQ","Keju","Mentai","Sadis"], spicy:2, stars:4.8 },
  { id:6, nama:"Ayam Crispy Saus Teriyaki", harga:12000, img:"./images/bbq2.jpg", desc:"Varian BBQ favorit, asap & manis seimbang.", sauceList:["BBQ","Mentai","Keju","Sadis","Lada Hitam"], spicy:1, stars:4.7 }
];

// hapus stray teks (mis. "nas") dan pastikan array nasi hanya berisi Nasi Putih
const nasi = [
  { id: 'nasi-putih', nama: 'Nasi Putih', harga: 3000 },
];

let pesanan = JSON.parse(localStorage.getItem('cart') || '[]');
let currentAddId = null;

function formatRupiah(n) {
  return Number(n).toLocaleString('id-ID');
}

// Database: Simpan pesanan ke database orders
function saveOrderToDatabase(items, total, customerName, paymentMethod = 'tunai', customerPhone = '') {
  const orderId = 'ORD-' + Date.now();
  const timestamp = new Date().toLocaleString('id-ID');

  const order = {
    id: orderId,
    items: items,
    total: total,
    status: 'pending',
    timestamp: timestamp,
    createdAt: Date.now(),
    // simpan persis dari input pemesan — TIDAK menggunakan session username
    customerName: customerName,
    customerPhone: customerPhone || '',
    paymentMethod: paymentMethod,
    paymentStatus: paymentMethod === 'tunai' ? 'unpaid' : 'pending'
  };

  let orders = JSON.parse(localStorage.getItem('adminOrders') || '[]');
  orders.push(order);
  localStorage.setItem('adminOrders', JSON.stringify(orders));

  return orderId;
}

function renderMenu(list) {
  const container = document.getElementById('menuList');
  if (!container) return;
  container.innerHTML = '';
  
  list.forEach(item => {
    const div = document.createElement('div');
    div.className = 'menu-item';
    div.innerHTML = `
      <div class="left">
        <img class="thumb" src="${item.img}" alt="${item.nama}" loading="lazy" onerror="this.src='https://via.placeholder.com/96x68?text=Menu'" />
        <div class="info">
          <div class="name">${item.nama}</div>
          <div class="desc">${item.desc}</div>
          <div class="menu-meta">
            <div class="badge">${item.sauceList[0]}</div>
            <div class="stars">★ ${item.stars}</div>
            <!-- Level pedas dihapus dari UI -->
          </div>
        </div>
      </div>
      <div style="text-align:right">
        <div style="font-weight:700;margin-bottom:8px">Rp ${formatRupiah(item.harga)}</div>
        <button class="btn primary" data-action="open" data-id="${item.id}">
          <span class="material-symbols-outlined">add_shopping_cart</span> Pesan
        </button>
      </div>
    `;
    container.appendChild(div);
  });
}

function openSauceModal(menuId) {
  const item = menu.find(m => m.id === Number(menuId));
  if (!item) return;
  
  document.getElementById('modalMenuTitle').textContent = item.nama;
  const sauceSelect = document.getElementById('modalSauceSelect');
  sauceSelect.innerHTML = item.sauceList.map(s => `<option>${s}</option>`).join('');
  // hapus penggunaan modalSpicy (level pedas) — tidak dipakai lagi
  document.getElementById('modalNasiSelect').value = '';
  document.getElementById('sauceModal').setAttribute('aria-hidden', 'false');
  currentAddId = item.id;
}

function closeSauceModal() {
  document.getElementById('sauceModal').setAttribute('aria-hidden', 'true');
  currentAddId = null;
}

function addToCartFromModal() {
  const sauce = document.getElementById('modalSauceSelect').value;
  // hapus spicy
  const nasiId = document.getElementById('modalNasiSelect').value;
  const item = menu.find(m => m.id === currentAddId);
  if (!item) return;
  
  let nasiNama = '';
  let nasiHarga = 0;
  
  if (nasiId === 'nasi-putih') {
    nasiNama = 'Nasi Putih';
    nasiHarga = 5000;
  }
  
  // cari berdasarkan id, sauce dan nasiId (tanpa spicy)
  const found = pesanan.find(p => p.id === item.id && p.sauce === sauce && p.nasiId === nasiId);
  if (found) {
    found.qty++;
  } else {
    pesanan.push({ 
      id: item.id, 
      nama: item.nama, 
      harga: item.harga, 
      qty: 1, 
      sauce, 
      // hapus spicy dari objek pesanan
      nasiId, 
      nasiNama, 
      nasiHarga 
    });
  }
  
  localStorage.setItem('cart', JSON.stringify(pesanan));
  updatePesanan();
  closeSauceModal();
}

function updatePesanan() {
  const listEl = document.getElementById('pesananList');
  const totalEl = document.getElementById('totalHarga');
  const badge = document.getElementById('cartBadge');
  const countEl = document.getElementById('cartCount');
  
  listEl.innerHTML = '';
  let total = 0, items = 0;
  
  if (pesanan.length === 0) {
    listEl.innerHTML = '<li class="muted-text">Belum ada pesanan.</li>';
  } else {
    pesanan.forEach(p => {
      total += (p.harga + (p.nasiHarga || 0)) * p.qty;
      items += p.qty;
      const li = document.createElement('li');
      li.className = 'pesanan-item';
      li.innerHTML = `
        <div>
          <div><strong>${p.nama}</strong> <small class="muted-text">(${p.sauce})</small></div>
          ${p.nasiNama ? `<div style="font-size:0.9rem;color:#6b4a2a">+ ${p.nasiNama}</div>` : ''}
          <div class="qty-controls">
            <button data-action="minus" data-id="${p.id}" data-sauce="${p.sauce}">−</button>
            <span>Qty: ${p.qty}</span>
            <button data-action="plus" data-id="${p.id}" data-sauce="${p.sauce}">+</button>
            <button data-action="remove" data-id="${p.id}" data-sauce="${p.sauce}">Hapus</button>
          </div>
        </div>
        <div><strong>Rp ${formatRupiah((p.harga + (p.nasiHarga || 0)) * p.qty)}</strong></div>
      `;
      listEl.appendChild(li);
    });
  }
  
  totalEl.textContent = `Total: Rp ${formatRupiah(total)}`;
  badge.textContent = String(items);
  countEl.textContent = `${items} item`;
}

function changeQty(action, id, sauce) {
  // cari index berdasarkan id + sauce (tanpa spicy)
  const idx = pesanan.findIndex(p => p.id === Number(id) && p.sauce === sauce);
  if (idx === -1) return;
  
  if (action === 'plus') pesanan[idx].qty++;
  else if (action === 'minus') {
    if (pesanan[idx].qty > 1) pesanan[idx].qty--;
    else pesanan.splice(idx, 1);
  } else if (action === 'remove') {
    pesanan.splice(idx, 1);
  }
  
  localStorage.setItem('cart', JSON.stringify(pesanan));
  updatePesanan();
}

function clearPesanan() {
  if (confirm('Hapus semua pesanan?')) {
    pesanan = [];
    localStorage.setItem('cart', JSON.stringify(pesanan));
    updatePesanan();
  }
}

function checkout() {
  if (pesanan.length === 0) {
    alert('Belum ada pesanan.');
    return;
  }
  
  const summary = pesanan.map(p => {
    const nasiText = p.nasiNama ? ` + ${p.nasiNama}` : '';
    const subtotal = (p.harga + (p.nasiHarga || 0)) * p.qty;
    return `<div>${p.qty}× ${p.nama} (${p.sauce})${nasiText} — Rp ${formatRupiah(subtotal)}</div>`;
  }).join('');
  
  const total = pesanan.reduce((sum, p) => sum + (p.harga + (p.nasiHarga || 0)) * p.qty, 0);
  document.getElementById('checkoutSummary').innerHTML = summary + `<hr><div><strong>Total: Rp ${formatRupiah(total)}</strong></div>`;
  document.getElementById('checkoutModal').setAttribute('aria-hidden', 'false');
}

function confirmCheckout() {
  const total = pesanan.reduce((sum, p) => sum + (p.harga + (p.nasiHarga || 0)) * p.qty, 0);
  const customerName = document.getElementById('customerName')?.value.trim();
  const customerPhone = document.getElementById('customerPhone')?.value.trim();
  const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'tunai';

  // WAJIB pakai nama pemesan — jangan fallback ke username akun
  if (!customerName) {
    alert('❌ Masukkan NAMA PEMESAN (sesuai yang akan diterima penjual).');
    document.getElementById('customerName')?.focus();
    return;
  }

  // Simpan ke database dengan nama pemesan dari form
  const orderId = saveOrderToDatabase(pesanan, total, customerName, paymentMethod, customerPhone);

  const paymentMethodLabel = {
    tunai: 'Tunai',
    qris: 'QRIS',
    transfer: 'Transfer Bank'
  }[paymentMethod] || 'Tunai';

  alert(`✅ Pesanan Berhasil Dikonfirmasi!\n\nID Pesanan: ${orderId}\nNama Pemesan: ${customerName}\nTotal: Rp ${formatRupiah(total)}\nPembayaran: ${paymentMethodLabel}\n\nTerima kasih!`);

  pesanan = [];
  localStorage.setItem('cart', JSON.stringify(pesanan));
  updatePesanan();
  document.getElementById('checkoutModal').setAttribute('aria-hidden', 'true');
}

function applySearchFilter() {
  const search = document.getElementById('searchInput').value.toLowerCase().trim();
  const filter = document.getElementById('filterSelect').value;
  
  let filtered = menu;
  
  // Filter by search text
  if (search) {
    filtered = filtered.filter(m => {
      const text = (m.nama + ' ' + m.desc + ' ' + m.sauceList.join(' ')).toLowerCase();
      return text.includes(search);
    });
  }
  
  // Filter by sauce
  if (filter !== 'all') {
    filtered = filtered.filter(m => m.sauceList.includes(filter));
  }
  
  renderMenu(filtered);
  
  // Tampilkan hasil
  const resultCount = filtered.length;
  const messageEl = document.getElementById('searchMessage');
  if (messageEl) {
    if (resultCount === 0) {
      messageEl.innerHTML = `<p style="color:#dc2626;text-align:center">❌ Tidak ada menu yang cocok</p>`;
    } else {
      messageEl.innerHTML = `<p style="color:#059669;text-align:center">✅ Ditemukan ${resultCount} menu</p>`;
    }
  }
}

// Cek login
function checkAuth() {
  const userRole = sessionStorage.getItem('userRole');
  const username = sessionStorage.getItem('username');
  
  if (!userRole) {
    window.location.href = 'login.html';
    return false;
  }
  
  const userDisplay = document.getElementById('userDisplay');
  if (userDisplay) {
    userDisplay.textContent = `👤 ${username}`;
  }
  
  const logoutBtn = document.getElementById('btnLogout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      if (confirm('Logout?')) {
        sessionStorage.clear();
        window.location.href = 'login.html';
      }
    });
  }
  
  return true;
}

// Pastikan payment details function ada
function updatePaymentDetails() {
  const method = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'tunai';
  const detailsDiv = document.getElementById('paymentDetails');
  const detailText = document.getElementById('paymentDetailText');
  const bankDetails = {
    tunai: '💵 Bayar tunai saat mengambil pesanan Anda',
    qris: '📱 Scan QRIS di tempat pembayaran atau melalui WhatsApp admin',
    transfer: '🏦 Transfer ke:\n• Mandiri: 0987654321\n• BRI: 5555666677'
  };
  if (detailText) detailText.textContent = bankDetails[method] || bankDetails.tunai;
  if (detailsDiv) detailsDiv.style.display = 'block';
}

// Debug & safe event binding
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  renderMenu(menu);
  updatePesanan();
  
  document.getElementById('menuList').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (btn && btn.dataset.action === 'open') openSauceModal(btn.dataset.id);
  });
  
  document.getElementById('closeSauceModal').addEventListener('click', closeSauceModal);
  document.getElementById('confirmAdd').addEventListener('click', addToCartFromModal);
  
  document.getElementById('pesananList').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (btn) changeQty(btn.dataset.action, btn.dataset.id, btn.dataset.sauce);
  });
  
  const searchInput = document.getElementById('searchInput');
  const filterSelect = document.getElementById('filterSelect');
  
  searchInput.addEventListener('input', applySearchFilter);
  searchInput.addEventListener('keyup', applySearchFilter);
  filterSelect.addEventListener('change', applySearchFilter);
  
  document.getElementById('btnClear').addEventListener('click', clearPesanan);
  document.getElementById('btnCheckout').addEventListener('click', checkout);
  
  // Close checkout modal
  document.getElementById('closeCheckout').addEventListener('click', () => {
    document.getElementById('checkoutModal').setAttribute('aria-hidden', 'true');
  });
  
  document.getElementById('closeCheckout2').addEventListener('click', () => {
    document.getElementById('checkoutModal').setAttribute('aria-hidden', 'true');
  });
  
  // Payment method change
  document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
    radio.addEventListener('change', updatePaymentDetails);
  });
  
  // Confirm checkout - pastikan button bisa diklik
  const confirmBtn = document.getElementById('confirmCheckout');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', confirmCheckout);
  }
  
  document.getElementById('scrollMenu').addEventListener('click', () => {
    document.getElementById('menuList').scrollIntoView({ behavior: 'smooth' });
  });
  
  const themeBtn = document.getElementById('btnTheme');
  if (localStorage.getItem('theme') === 'dark') document.body.classList.add('dark');
  themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
  });
});