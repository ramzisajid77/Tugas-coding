const STATUS_PENDING = 'pending';
const STATUS_READY = 'ready';
const STATUS_DONE = 'done';

// Database: Ambil semua pesanan
function getOrders() {
  return JSON.parse(localStorage.getItem('adminOrders') || '[]');
}

function saveOrders(orders) {
  localStorage.setItem('adminOrders', JSON.stringify(orders));
}

function formatRupiah(n) {
  return Number(n).toLocaleString('id-ID');
}

function renderOrders(filterStatus = 'all', searchId = '') {
  let orders = getOrders();
  
  if (filterStatus !== 'all') {
    orders = orders.filter(o => o.status === filterStatus);
  }
  
  if (searchId) {
    orders = orders.filter(o => o.id.includes(searchId.toUpperCase()));
  }
  
  orders.sort((a, b) => b.createdAt - a.createdAt);
  
  const container = document.getElementById('ordersList');
  if (!container) return;
  container.innerHTML = '';
  
  if (orders.length === 0) {
    container.innerHTML = '<p style="text-align:center;color:#6b4a2a">Tidak ada pesanan</p>';
    return;
  }
  
  orders.forEach(order => {
    const statusClass = `status-${order.status}`;
    const statusLabel = order.status === STATUS_PENDING ? 'Pending' : order.status === STATUS_READY ? 'Siap Diambil' : 'Selesai';
    
    const paymentMethodLabel = {
      tunai: '💵 Tunai',
      qris: '📱 QRIS',
      transfer: '🏦 Transfer'
    }[order.paymentMethod] || '—';
    
    const paymentStatusLabel = (order.paymentStatus || '').toLowerCase();
    const paymentStatusColor = paymentStatusLabel === 'unpaid' ? '#ef4444' : paymentStatusLabel === 'pending' ? '#f59e0b' : paymentStatusLabel === 'paid' ? '#10b981' : '#6b7280';
    const paymentStatusText = paymentStatusLabel === 'unpaid' ? 'Belum Bayar' : paymentStatusLabel === 'pending' ? 'Menunggu' : paymentStatusLabel === 'paid' ? 'Sudah Bayar' : (order.paymentStatus || '—');
    
    const itemsHTML = order.items.map(item => 
      `<div class="order-item">${item.qty}× ${item.nama} (${item.sauce})${item.nasiNama ? ` + ${item.nasiNama}` : ''} — Rp ${formatRupiah((item.harga + (item.nasiHarga || 0)) * item.qty)}</div>`
    ).join('');
    
    const paymentActionHTML = paymentStatusLabel !== 'paid'
      ? `<button class="btn-small btn-approve" onclick="confirmPayment('${order.id}')">✅ Konfirmasi Pembayaran</button>`
      : `<button class="btn-small" style="background:#f97316;color:#fff" onclick="revokePayment('${order.id}')">↺ Batalkan Konfirmasi</button>`;
    
    const card = document.createElement('div');
    card.className = 'order-card';
    card.innerHTML = `
      <div class="order-header">
        <div>
          <span class="order-id">${order.id}</span>
          <small style="color:#6b4a2a;margin-left:12px">👤 ${order.customerName || 'Customer'}</small>
        </div>
        <span class="order-status ${statusClass}">${statusLabel}</span>
      </div>
      <div style="font-size:0.9rem;color:#6b4a2a;margin-bottom:8px">${order.timestamp}</div>

      <!-- PAYMENT INFO -->
      <div style="font-size:0.9rem;color:#444;margin-bottom:8px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <div><strong>Pembayaran:</strong> ${paymentMethodLabel}</div>
        <div style="background:${paymentStatusColor};color:#fff;padding:4px 8px;border-radius:12px;font-weight:700;font-size:0.85rem">${paymentStatusText}</div>
        ${order.customerPhone ? `<div style="color:#6b4a2a">📱 ${order.customerPhone}</div>` : ''}
      </div>

      <div class="order-items">${itemsHTML}</div>
      <div class="order-footer">
        <span class="order-total">Total: Rp ${formatRupiah(order.total)}</span>
        <div class="order-actions">
          ${paymentActionHTML}
          ${order.status === STATUS_PENDING ? `<button class="btn-small btn-approve" onclick="changeStatus('${order.id}', '${STATUS_READY}')">✓ Siap</button>` : ''}
          ${order.status === STATUS_READY ? `<button class="btn-small btn-done" onclick="changeStatus('${order.id}', '${STATUS_DONE}')">✓ Selesai</button>` : ''}
          <button class="btn-small btn-delete" onclick="deleteOrder('${order.id}')">🗑️ Hapus</button>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
  
  updateStats();
}

// fungsi untuk mengkonfirmasi pembayaran
function confirmPayment(orderId) {
  if (!confirm('Konfirmasi pembayaran untuk pesanan ini?')) return;
  let orders = getOrders();
  const order = orders.find(o => o.id === orderId);
  if (!order) return;
  order.paymentStatus = 'paid';
  saveOrders(orders);
  renderOrders(document.getElementById('filterStatus')?.value || 'all', document.getElementById('searchOrder')?.value || '');
  playSound();
  alert('Pembayaran telah dikonfirmasi.');
}

// fungsi untuk membatalkan konfirmasi pembayaran
function revokePayment(orderId) {
  if (!confirm('Batalkan konfirmasi pembayaran untuk pesanan ini?')) return;
  let orders = getOrders();
  const order = orders.find(o => o.id === orderId);
  if (!order) return;
  // kembalikan ke status pending jika metode non-tunai, atau unpaid untuk tunai
  order.paymentStatus = order.paymentMethod === 'tunai' ? 'unpaid' : 'pending';
  saveOrders(orders);
  renderOrders(document.getElementById('filterStatus')?.value || 'all', document.getElementById('searchOrder')?.value || '');
  alert('Konfirmasi pembayaran dibatalkan.');
}

function changeStatus(orderId, newStatus) {
  let orders = getOrders();
  const order = orders.find(o => o.id === orderId);
  if (order) {
    order.status = newStatus;
    saveOrders(orders);
    renderOrders(document.getElementById('filterStatus').value, document.getElementById('searchOrder').value);
    playSound();
  }
}

function deleteOrder(orderId) {
  if (confirm('Hapus pesanan ini?')) {
    let orders = getOrders();
    orders = orders.filter(o => o.id !== orderId);
    saveOrders(orders);
    renderOrders(document.getElementById('filterStatus').value, document.getElementById('searchOrder').value);
  }
}

function clearAllOrders() {
  if (confirm('Hapus SEMUA pesanan? Tidak bisa dibatalkan!')) {
    localStorage.setItem('adminOrders', JSON.stringify([]));
    renderOrders();
  }
}

function updateStats() {
  const orders = getOrders();
  document.getElementById('totalPending').textContent = orders.filter(o => o.status === STATUS_PENDING).length;
  document.getElementById('totalReady').textContent = orders.filter(o => o.status === STATUS_READY).length;
  document.getElementById('totalDone').textContent = orders.filter(o => o.status === STATUS_DONE).length;
  
  const allOrders = getOrders();
  document.getElementById('reportTotal').textContent = allOrders.length;
  document.getElementById('reportRevenue').textContent = 'Rp ' + formatRupiah(allOrders.reduce((sum, o) => sum + o.total, 0));
  
  const doneOrders = allOrders.filter(o => o.status === STATUS_DONE);
  if (doneOrders.length > 0) {
    const menuCount = {};
    doneOrders.forEach(o => o.items.forEach(i => menuCount[i.nama] = (menuCount[i.nama] || 0) + i.qty));
    const topMenu = Object.entries(menuCount).sort((a, b) => b[1] - a[1])[0];
    document.getElementById('reportTopMenu').textContent = `${topMenu[0]} (${topMenu[1]}x)`;
  }
}

function playSound() {
  const audio = new Audio('data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==');
  if (document.getElementById('notifSound')?.checked) audio.play().catch(() => {});
}

function checkAdminAuth() {
  const userRole = sessionStorage.getItem('userRole');
  const username = sessionStorage.getItem('username');
  
  if (userRole !== 'seller') {
    alert('Anda tidak memiliki akses ke halaman ini!');
    window.location.href = 'login.html';
    return false;
  }
  
  document.getElementById('adminUser').textContent = `👨‍💼 ${username}`;
  
  document.getElementById('btnAdminLogout').addEventListener('click', () => {
    if (confirm('Logout?')) {
      sessionStorage.clear();
      window.location.href = 'login.html';
    }
  });
  
  return true;
}

document.addEventListener('DOMContentLoaded', () => {
  checkAdminAuth();
  renderOrders();
  
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      const view = e.target.dataset.view;
      document.querySelectorAll('.view-content').forEach(el => el.style.display = 'none');
      document.getElementById(`view${view.charAt(0).toUpperCase() + view.slice(1)}`).style.display = 'block';
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      e.target.classList.add('active');
    });
  });
  
  document.getElementById('filterStatus').addEventListener('change', function() {
    renderOrders(this.value, document.getElementById('searchOrder').value);
  });
  
  document.getElementById('searchOrder').addEventListener('input', function() {
    renderOrders(document.getElementById('filterStatus').value, this.value);
  });
  
  document.querySelector('.btn-logout').addEventListener('click', () => {
    if (confirm('Logout?')) window.location.href = 'login.html';
  });
  
  setInterval(() => renderOrders(), 5000);
});