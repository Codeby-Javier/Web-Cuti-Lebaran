// Global state
let allData = [];
let currentFilter = 'all';
let statusChart = null;
let deptChart = null;
let deleteTarget = null;

// Default configuration
const defaultConfig = {
  app_title: 'Pengajuan Cuti Lebaran',
  welcome_text: '✨ Selamat datang! Ajukan cuti Lebaran Anda dengan mudah ✨',
  footer_text: '🌙 Selamat Hari Raya Idul Fitri - Mohon Maaf Lahir & Batin 🌙',
  primary_color: '#065f46',
  secondary_color: '#ffffff',
  accent_color: '#fbbf24',
  text_color: '#1f2937',
  button_color: '#059669',
  font_family: 'Poppins',
  font_size: 16
};

// Initialize App
async function initApp() {
  // Initialize Element SDK
  if (window.elementSdk) {
    window.elementSdk.init({
      defaultConfig,
      onConfigChange: async (config) => {
        // Update text content
        document.getElementById('app-title').textContent = config.app_title || defaultConfig.app_title;
        document.getElementById('welcome-text').textContent = config.welcome_text || defaultConfig.welcome_text;
        document.getElementById('footer-text').textContent = config.footer_text || defaultConfig.footer_text;
        
        // Update fonts
        const fontFamily = config.font_family || defaultConfig.font_family;
        document.body.style.fontFamily = `${fontFamily}, Poppins, sans-serif`;
        
        // Update font sizes
        const fontSize = config.font_size || defaultConfig.font_size;
        document.body.style.fontSize = `${fontSize}px`;
      },
      mapToCapabilities: (config) => ({
        recolorables: [
          {
            get: () => config.primary_color || defaultConfig.primary_color,
            set: (value) => window.elementSdk.setConfig({ primary_color: value })
          },
          {
            get: () => config.secondary_color || defaultConfig.secondary_color,
            set: (value) => window.elementSdk.setConfig({ secondary_color: value })
          },
          {
            get: () => config.accent_color || defaultConfig.accent_color,
            set: (value) => window.elementSdk.setConfig({ accent_color: value })
          },
          {
            get: () => config.text_color || defaultConfig.text_color,
            set: (value) => window.elementSdk.setConfig({ text_color: value })
          },
          {
            get: () => config.button_color || defaultConfig.button_color,
            set: (value) => window.elementSdk.setConfig({ button_color: value })
          }
        ],
        borderables: [],
        fontEditable: {
          get: () => config.font_family || defaultConfig.font_family,
          set: (value) => window.elementSdk.setConfig({ font_family: value })
        },
        fontSizeable: {
          get: () => config.font_size || defaultConfig.font_size,
          set: (value) => window.elementSdk.setConfig({ font_size: value })
        }
      }),
      mapToEditPanelValues: (config) => new Map([
        ['app_title', config.app_title || defaultConfig.app_title],
        ['welcome_text', config.welcome_text || defaultConfig.welcome_text],
        ['footer_text', config.footer_text || defaultConfig.footer_text]
      ])
    });
  }

  // Initialize charts
  initCharts();
  
  // Setup form handler
  setupFormHandler();
  
  // Setup delete modal
  setupDeleteModal();
  
  // Load initial data from localStorage
  loadInitialData();
}

// Initialize Charts
function initCharts() {
  const statusCtx = document.getElementById('statusChart').getContext('2d');
  statusChart = new Chart(statusCtx, {
    type: 'doughnut',
    data: {
      labels: ['Menunggu', 'Disetujui', 'Ditolak'],
      datasets: [{
        data: [0, 0, 0],
        backgroundColor: ['#fbbf24', '#22c55e', '#ef4444'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom'
        }
      }
    }
  });

  const deptCtx = document.getElementById('deptChart').getContext('2d');
  deptChart = new Chart(deptCtx, {
    type: 'bar',
    data: {
      labels: ['IT', 'HR', 'Finance', 'Marketing', 'Operations'],
      datasets: [{
        label: 'Jumlah Pengajuan',
        data: [0, 0, 0, 0, 0],
        backgroundColor: [
          'rgba(16, 185, 129, 0.8)',
          'rgba(251, 191, 36, 0.8)',
          'rgba(59, 130, 246, 0.8)',
          'rgba(239, 68, 68, 0.8)',
          'rgba(139, 92, 246, 0.8)'
        ],
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1
          }
        }
      }
    }
  });
}

// Update Charts
function updateCharts(data) {
  // Update status chart
  const pending = data.filter(d => d.status === 'Menunggu').length;
  const approved = data.filter(d => d.status === 'Disetujui').length;
  const rejected = data.filter(d => d.status === 'Ditolak').length;
  
  statusChart.data.datasets[0].data = [pending, approved, rejected];
  statusChart.update();

  // Update department chart
  const depts = ['IT', 'HR', 'Finance', 'Marketing', 'Operations'];
  const deptCounts = depts.map(dept => data.filter(d => d.departemen === dept).length);
  
  deptChart.data.datasets[0].data = deptCounts;
  deptChart.update();
}

// Update Statistics
function updateStats(data) {
  document.getElementById('total-count').textContent = data.length;
  document.getElementById('pending-count').textContent = data.filter(d => d.status === 'Menunggu').length;
  document.getElementById('approved-count').textContent = data.filter(d => d.status === 'Disetujui').length;
  document.getElementById('rejected-count').textContent = data.filter(d => d.status === 'Ditolak').length;
}

// Filter data array
function filterDataArray(data, filter) {
  if (filter === 'all') return data;
  return data.filter(d => d.status === filter);
}

// Filter data (called from buttons)
function filterData(filter) {
  currentFilter = filter;
  
  // Update active filter button
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('ring-2', 'ring-offset-2');
    if (btn.dataset.filter === filter) {
      btn.classList.add('ring-2', 'ring-offset-2');
    }
  });
  
  renderTable(filterDataArray(allData, filter));
}

// Render Table
function renderTable(data) {
  const tbody = document.getElementById('data-table');
  
  if (data.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="px-4 py-8 text-center text-gray-500">
          <div class="flex flex-col items-center gap-2">
            <span class="text-4xl">📭</span>
            <span>Belum ada data pengajuan</span>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = data.map(item => {
    const statusClass = item.status === 'Menunggu' ? 'status-pending' :
                       item.status === 'Disetujui' ? 'status-approved' : 'status-rejected';
    
    return `
      <tr class="hover:bg-emerald-50 transition-colors">
        <td class="px-4 py-3">
          <div class="font-medium text-gray-800">${escapeHtml(item.nama)}</div>
          <div class="text-xs text-gray-500">${escapeHtml(item.alasan?.substring(0, 30) || '')}...</div>
        </td>
        <td class="px-4 py-3 text-gray-600">${escapeHtml(item.departemen)}</td>
        <td class="px-4 py-3 text-sm text-gray-600">
          ${formatDate(item.tanggal_mulai)} - ${formatDate(item.tanggal_selesai)}
        </td>
        <td class="px-4 py-3">
          <span class="${statusClass} px-3 py-1 rounded-full text-white text-xs font-medium">
            ${escapeHtml(item.status)}
          </span>
        </td>
        <td class="px-4 py-3">
          <div class="flex justify-center gap-2">
            ${item.status === 'Menunggu' ? `
              <button onclick="updateStatus('${item.id}', 'Disetujui')" 
                class="p-2 text-green-600 hover:bg-green-100 rounded-lg transition-all" title="Setujui">
                ✓
              </button>
              <button onclick="updateStatus('${item.id}', 'Ditolak')" 
                class="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-all" title="Tolak">
                ✕
              </button>
            ` : ''}
            <button onclick="editData('${item.id}')" 
              class="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-all" title="Edit">
              ✏️
            </button>
            <button onclick="confirmDelete('${item.id}')" 
              class="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-all" title="Hapus">
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Setup Form Handler
function setupFormHandler() {
  const form = document.getElementById('cuti-form');
  const cancelBtn = document.getElementById('cancel-edit-btn');
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const editId = document.getElementById('edit-id').value;
    const formData = {
      nama: document.getElementById('nama').value,
      departemen: document.getElementById('departemen').value,
      tanggal_mulai: document.getElementById('tanggal-mulai').value,
      tanggal_selesai: document.getElementById('tanggal-selesai').value,
      alasan: document.getElementById('alasan').value
    };

    // Disable submit button
    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="animate-pulse">⏳ Memproses...</span>';

    try {
      setTimeout(() => {
        if (editId) {
          // Update existing record
          const index = allData.findIndex(d => d.id === editId);
          if (index !== -1) {
            allData[index] = {
              ...allData[index],
              ...formData
            };
            showToast('Pengajuan berhasil diperbarui! ✨');
            resetForm();
          }
        } else {
          // Create new record
          const newData = {
            id: Date.now().toString(),
            ...formData,
            status: 'Menunggu',
            created_at: new Date().toISOString()
          };
          
          allData.push(newData);
          showToast('Pengajuan cuti berhasil diajukan! 🎉');
          form.reset();
        }
        
        // Update UI
        renderTable(filterDataArray(allData, currentFilter));
        updateStats(allData);
        updateCharts(allData);
        
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span id="submit-text">✨ Ajukan Cuti</span>';
      }, 500);
    } catch (error) {
      showToast('Terjadi kesalahan', 'error');
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span id="submit-text">✨ Ajukan Cuti</span>';
    }
  });

  cancelBtn.addEventListener('click', resetForm);
}

// Reset Form
function resetForm() {
  document.getElementById('cuti-form').reset();
  document.getElementById('edit-id').value = '';
  document.getElementById('form-title').textContent = 'Form Pengajuan Baru';
  document.getElementById('submit-text').textContent = '✨ Ajukan Cuti';
  document.getElementById('cancel-edit-btn').classList.add('hidden');
}

// Edit Data
function editData(id) {
  const data = allData.find(d => d.id === id);
  if (!data) return;
  
  document.getElementById('edit-id').value = id;
  document.getElementById('nama').value = data.nama;
  document.getElementById('departemen').value = data.departemen;
  document.getElementById('tanggal-mulai').value = data.tanggal_mulai;
  document.getElementById('tanggal-selesai').value = data.tanggal_selesai;
  document.getElementById('alasan').value = data.alasan;
  
  document.getElementById('form-title').textContent = 'Edit Pengajuan';
  document.getElementById('submit-text').textContent = '💾 Simpan Perubahan';
  document.getElementById('cancel-edit-btn').classList.remove('hidden');
  
  // Scroll to form
  document.getElementById('cuti-form').scrollIntoView({ behavior: 'smooth' });
}

// Update Status
async function updateStatus(id, newStatus) {
  const index = allData.findIndex(d => d.id === id);
  if (index !== -1) {
    allData[index].status = newStatus;
    showToast(`Status berhasil diubah menjadi ${newStatus}! ✨`);
    renderTable(filterDataArray(allData, currentFilter));
    updateStats(allData);
    updateCharts(allData);
  }
}

// Setup Delete Modal
function setupDeleteModal() {
  const modal = document.getElementById('delete-modal');
  const confirmBtn = document.getElementById('confirm-delete');
  const cancelBtn = document.getElementById('cancel-delete');
  
  confirmBtn.addEventListener('click', async () => {
    if (deleteTarget) {
      const index = allData.findIndex(d => d.id === deleteTarget);
      if (index !== -1) {
        allData.splice(index, 1);
        showToast('Pengajuan berhasil dihapus! 🗑️');
        renderTable(filterDataArray(allData, currentFilter));
        updateStats(allData);
        updateCharts(allData);
      }
    }
    closeDeleteModal();
  });
  
  cancelBtn.addEventListener('click', closeDeleteModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeDeleteModal();
  });
}

// Confirm Delete
function confirmDelete(id) {
  deleteTarget = id;
  document.getElementById('delete-modal').classList.remove('hidden');
}

// Close Delete Modal
function closeDeleteModal() {
  deleteTarget = null;
  document.getElementById('delete-modal').classList.add('hidden');
}

// Show Toast
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  
  toastMessage.textContent = message;
  toast.querySelector('div').classList.remove('border-emerald-500', 'border-red-500');
  toast.querySelector('div').classList.add(type === 'success' ? 'border-emerald-500' : 'border-red-500');
  
  toast.classList.remove('translate-y-full', 'opacity-0');
  toast.classList.add('translate-y-0', 'opacity-100');
  
  setTimeout(() => {
    toast.classList.add('translate-y-full', 'opacity-0');
    toast.classList.remove('translate-y-0', 'opacity-100');
  }, 3000);
}

// Helper: Format Date
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

// Helper: Escape HTML
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Load initial data
function loadInitialData() {
  // Data dimulai kosong - tidak ada seeding data
  renderTable([]);
  updateStats([]);
}

// Initialize app when ready
initApp();
