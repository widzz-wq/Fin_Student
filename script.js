/* ==========================================================================
   1. INISIALISASI DATA & ELEMEN DOM
   ========================================================================== */
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

const CATEGORY_LABELS = {
    Kiriman: '💰 Kiriman / Beasiswa',
    Makanan: '🍜 Makanan & Minuman',
    Pendidikan: '📚 Kebutuhan Kuliah / Print',
    Kosan: '🏠 Biaya Kos / Kontrakan',
    Transportasi: '⛽ Bensin / Transportasi',
    Hiburan: '🎮 Nongkrong / Hiburan',
    Lainnya: '🗂️ Lain-lain'
};

// Elemen Form & Input
const expenseForm = document.getElementById('expense-form');
const transactionIdInput = document.getElementById('transaction-id');
const transTitleInput = document.getElementById('trans-title');
const transTypeInput = document.getElementById('trans-type');
const transCategoryInput = document.getElementById('trans-category');
const transAmountInput = document.getElementById('trans-amount');
const transDateInput = document.getElementById('trans-date');
const formTitle = document.getElementById('form-title');
const btnSubmit = document.getElementById('btn-submit');
const btnCancel = document.getElementById('btn-cancel');
const typeSegmented = document.getElementById('type-segmented');
const errTitle = document.getElementById('err-title');
const errAmount = document.getElementById('err-amount');

// Elemen Dashboard
const totalSaldoEl = document.getElementById('total-saldo');
const totalPemasukanEl = document.getElementById('total-pemasukan');
const totalPengeluaranEl = document.getElementById('total-pengeluaran');
const saldoSubEl = document.getElementById('saldo-sub');
const incomeSubEl = document.getElementById('income-sub');
const expenseSubEl = document.getElementById('expense-sub');
const breakdownEl = document.getElementById('category-breakdown');

// Elemen Filter, Sort & List
const filterType = document.getElementById('filter-type');
const filterCategory = document.getElementById('filter-category');
const sortBy = document.getElementById('sort-by');
const searchBox = document.getElementById('search-box');
const historyList = document.getElementById('history-list');
const emptyState = document.getElementById('empty-state');
const resultCountEl = document.getElementById('result-count');

// Toolbar
const btnExport = document.getElementById('btn-export');
const btnDeleteAll = document.getElementById('btn-delete-all');

// Modal & Toast
const confirmModal = document.getElementById('confirm-modal');
const confirmTitle = document.getElementById('confirm-title');
const confirmText = document.getElementById('confirm-text');
const confirmOk = document.getElementById('confirm-ok');
const confirmCancel = document.getElementById('confirm-cancel');
const toastStack = document.getElementById('toast-stack');

// Theme
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');

let pendingConfirmAction = null;

/* ==========================================================================
   2. UTILITY FUNCTIONS
   ========================================================================== */
const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(number);
};

const formatTanggal = (isoDate) => {
    if (!isoDate) return '';
    const d = new Date(isoDate + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

const updateLocalStorage = () => {
    localStorage.setItem('transactions', JSON.stringify(transactions));
};

function showToast(message, variant = 'default') {
    const toast = document.createElement('div');
    toast.className = 'toast' + (variant !== 'default' ? ` toast-${variant}` : '');
    toast.textContent = message;
    toastStack.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function openConfirm(title, text, onConfirm) {
    confirmTitle.textContent = title;
    confirmText.textContent = text;
    pendingConfirmAction = onConfirm;
    confirmModal.classList.remove('d-none');
}

function closeConfirm() {
    confirmModal.classList.add('d-none');
    pendingConfirmAction = null;
}

confirmCancel.addEventListener('click', closeConfirm);
confirmModal.addEventListener('click', (e) => { if (e.target === confirmModal) closeConfirm(); });
confirmOk.addEventListener('click', () => {
    if (typeof pendingConfirmAction === 'function') pendingConfirmAction();
    closeConfirm();
});

/* ==========================================================================
   3. THEME TOGGLE
   ========================================================================== */
function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('theme', theme);
}
applyTheme(localStorage.getItem('theme') || 'light');
themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
});

/* ==========================================================================
   4. SEGMENTED CONTROL (Jenis Transaksi)
   ========================================================================== */
typeSegmented.addEventListener('click', (e) => {
    const btn = e.target.closest('.segment');
    if (!btn) return;
    [...typeSegmented.querySelectorAll('.segment')].forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    transTypeInput.value = btn.dataset.value;
});

function setSegmentedValue(value) {
    [...typeSegmented.querySelectorAll('.segment')].forEach(s => {
        s.classList.toggle('active', s.dataset.value === value);
    });
    transTypeInput.value = value;
}

/* ==========================================================================
   5. POPULATE FILTER KATEGORI
   ========================================================================== */
function populateCategoryFilter() {
    const current = filterCategory.value || 'semua';
    filterCategory.innerHTML = '<option value="semua">Semua Kategori</option>';
    Object.keys(CATEGORY_LABELS).forEach(key => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = CATEGORY_LABELS[key];
        filterCategory.appendChild(opt);
    });
    filterCategory.value = current;
}

/* ==========================================================================
   6. RENDER UTAMA: KALKULASI, FILTER, SORT, LIST, BREAKDOWN
   ========================================================================== */
function renderDOM() {
    // 6a. Statistik
    const incomeItems = transactions.filter(item => item.type === 'pemasukan');
    const expenseItems = transactions.filter(item => item.type === 'pengeluaran');
    const pemasukan = incomeItems.reduce((sum, item) => sum + item.amount, 0);
    const pengeluaran = expenseItems.reduce((sum, item) => sum + item.amount, 0);
    const saldo = pemasukan - pengeluaran;

    totalSaldoEl.textContent = formatRupiah(saldo);
    totalPemasukanEl.textContent = formatRupiah(pemasukan);
    totalPengeluaranEl.textContent = formatRupiah(pengeluaran);
    incomeSubEl.textContent = `${incomeItems.length} transaksi`;
    expenseSubEl.textContent = `${expenseItems.length} transaksi`;
    saldoSubEl.textContent = transactions.length === 0
        ? 'Belum ada transaksi'
        : (saldo < 0 ? 'Pengeluaran melebihi pemasukan' : 'Kondisi kas aman');

    totalSaldoEl.style.color = saldo < 0 ? 'var(--expense)' : 'var(--ink)';

    // 6b. Filter + Search
    const selectedFilter = filterType.value;
    const selectedCategory = filterCategory.value;
    const keyword = searchBox.value.toLowerCase();

    let filteredTransactions = transactions.filter(item => {
        const matchesFilter = selectedFilter === 'semua' || item.type === selectedFilter;
        const matchesCategory = selectedCategory === 'semua' || item.category === selectedCategory;
        const matchesSearch = item.title.toLowerCase().includes(keyword) || item.category.toLowerCase().includes(keyword);
        return matchesFilter && matchesCategory && matchesSearch;
    });

    // 6c. Sort
    const sortValue = sortBy.value;
    filteredTransactions = [...filteredTransactions].sort((a, b) => {
        switch (sortValue) {
            case 'terlama': return new Date(a.date) - new Date(b.date) || String(a.id).localeCompare(String(b.id));
            case 'tertinggi': return b.amount - a.amount;
            case 'terendah': return a.amount - b.amount;
            default: return new Date(b.date) - new Date(a.date) || String(b.id).localeCompare(String(a.id)); // terbaru
        }
    });

    resultCountEl.textContent = `${filteredTransactions.length} transaksi ditemukan`;

    // 6d. Render List
    historyList.innerHTML = '';

    if (filteredTransactions.length === 0) {
        emptyState.classList.remove('d-none');
    } else {
        emptyState.classList.add('d-none');

        filteredTransactions.forEach(item => {
            const row = document.createElement('div');
            row.classList.add('transaction-item', `item-${item.type}`);

            const sign = item.type === 'pemasukan' ? '+' : '-';
            const amountClass = item.type === 'pemasukan' ? 'text-success' : 'text-danger';
            const categoryLabel = CATEGORY_LABELS[item.category] || item.category;

            row.innerHTML = `
                <div class="item-details">
                    <span class="item-title">${escapeHtml(item.title)}</span>
                    <div class="item-meta">
                        <span class="item-badge">${categoryLabel}</span>
                        <span class="item-date">${formatTanggal(item.date)}</span>
                    </div>
                </div>
                <div class="item-right">
                    <span class="item-amount ${amountClass}">${sign} ${formatRupiah(item.amount)}</span>
                    <div class="item-actions">
                        <button class="action-icon-btn btn-edit-icon" data-action="edit" data-id="${item.id}">Edit</button>
                        <button class="action-icon-btn btn-delete-icon" data-action="delete" data-id="${item.id}">Hapus</button>
                    </div>
                </div>
            `;
            historyList.appendChild(row);
        });
    }

    renderBreakdown(expenseItems, pengeluaran);
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function renderBreakdown(expenseItems, totalExpense) {
    if (expenseItems.length === 0 || totalExpense === 0) {
        breakdownEl.innerHTML = '<p class="breakdown-empty">Belum ada data pengeluaran.</p>';
        return;
    }

    const totals = {};
    expenseItems.forEach(item => {
        totals[item.category] = (totals[item.category] || 0) + item.amount;
    });

    const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5);

    breakdownEl.innerHTML = sorted.map(([category, amount]) => {
        const percent = Math.round((amount / totalExpense) * 100);
        const label = CATEGORY_LABELS[category] || category;
        return `
            <div class="breakdown-row">
                <div class="breakdown-top">
                    <span>${label}</span>
                    <span class="breakdown-value">${percent}%</span>
                </div>
                <div class="breakdown-track">
                    <div class="breakdown-fill" style="width:${percent}%"></div>
                </div>
            </div>
        `;
    }).join('');
}

/* ==========================================================================
   7. VALIDASI FORM
   ========================================================================= */
function validateForm() {
    let valid = true;
    errTitle.textContent = '';
    errAmount.textContent = '';
    transTitleInput.classList.remove('field-invalid');
    transAmountInput.classList.remove('field-invalid');

    if (transTitleInput.value.trim().length < 3) {
        errTitle.textContent = 'Deskripsi minimal 3 karakter.';
        transTitleInput.classList.add('field-invalid');
        valid = false;
    }

    const amountVal = parseInt(transAmountInput.value, 10);
    if (!amountVal || amountVal <= 0) {
        errAmount.textContent = 'Nominal harus lebih dari 0.';
        transAmountInput.classList.add('field-invalid');
        valid = false;
    }

    return valid;
}

/* ==========================================================================
   8. CREATE & UPDATE
   ========================================================================== */
expenseForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateForm()) return;

    const id = transactionIdInput.value;
    const title = transTitleInput.value.trim();
    const type = transTypeInput.value;
    const category = transCategoryInput.value;
    const amount = parseInt(transAmountInput.value, 10);
    const date = transDateInput.value;

    if (id === "") {
        // ID disimpan konsisten sebagai String
        const newTransaction = { id: String(Date.now()), title, type, category, amount, date };
        transactions.push(newTransaction);
        showToast('Transaksi berhasil dicatat 🎉', 'success');
    } else {
        const index = transactions.findIndex(item => String(item.id) === String(id));
        if (index !== -1) {
            transactions[index] = { ...transactions[index], title, type, category, amount, date };
            showToast('Transaksi berhasil diperbarui', 'success');
        }
        resetFormState();
    }

    updateLocalStorage();
    renderDOM();
    expenseForm.reset();
    setSegmentedValue('pemasukan');
    transDateInput.value = todayISO();
});

/* ==========================================================================
   9. EDIT & DELETE TRIGGER (PERBAIKAN SINKRONISASI STRING ID)
   ========================================================================== */
historyList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    
    // Ambil ID sebagai String dari dataset DOM secara konsisten
    const id = String(btn.dataset.id);

    if (btn.dataset.action === 'edit') {
        editTransaction(id);
    } else if (btn.dataset.action === 'delete') {
        const target = transactions.find(item => String(item.id) === id);
        openConfirm(
            'Hapus transaksi ini?',
            target ? `"${target.title}" akan dihapus permanen dari catatan.` : 'Tindakan ini tidak bisa dibatalkan.',
            () => deleteTransaction(id)
        );
    }
});

function editTransaction(id) {
    const targetItem = transactions.find(item => String(item.id) === String(id));
    if (!targetItem) return;

    transactionIdInput.value = targetItem.id;
    transTitleInput.value = targetItem.title;
    setSegmentedValue(targetItem.type);
    transCategoryInput.value = targetItem.category;
    transAmountInput.value = targetItem.amount;
    transDateInput.value = targetItem.date;

    formTitle.textContent = "Edit Transaksi";
    btnSubmit.textContent = "Perbarui Transaksi";
    btnCancel.classList.remove('d-none');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteTransaction(id) {
    // Memakai pencocokan string agar aman dari bug type mismatch
    transactions = transactions.filter(item => String(item.id) !== String(id));
    updateLocalStorage();
    renderDOM();
    showToast('Transaksi dihapus', 'danger');

    if (String(transactionIdInput.value) === String(id)) {
        resetFormState();
        expenseForm.reset();
        setSegmentedValue('pemasukan');
        transDateInput.value = todayISO();
    }
}

btnCancel.addEventListener('click', function () {
    resetFormState();
    expenseForm.reset();
    setSegmentedValue('pemasukan');
    transDateInput.value = todayISO();
});

function resetFormState() {
    transactionIdInput.value = "";
    formTitle.textContent = "Catat Transaksi Baru";
    btnSubmit.textContent = "Simpan Transaksi";
    btnCancel.classList.add('d-none');
    errTitle.textContent = '';
    errAmount.textContent = '';
    transTitleInput.classList.remove('field-invalid');
    transAmountInput.classList.remove('field-invalid');
}

/* ==========================================================================
   10. HAPUS SEMUA & EKSPOR CSV
   ========================================================================== */
btnDeleteAll.addEventListener('click', () => {
    if (transactions.length === 0) {
        showToast('Belum ada transaksi untuk dihapus');
        return;
    }
    openConfirm(
        'Hapus semua transaksi?',
        `Seluruh ${transactions.length} catatan akan dihapus permanen. Pastikan sudah diekspor jika perlu.`,
        () => {
            transactions = [];
            updateLocalStorage();
            resetFormState();
            expenseForm.reset();
            setSegmentedValue('pemasukan');
            transDateInput.value = todayISO();
            renderDOM();
            showToast('Semua transaksi telah dihapus', 'danger');
        }
    );
});

btnExport.addEventListener('click', () => {
    if (transactions.length === 0) {
        showToast('Belum ada data untuk diekspor');
        return;
    }
    const header = ['Tanggal', 'Deskripsi', 'Jenis', 'Kategori', 'Nominal'];
    const rows = [...transactions]
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .map(item => [
            item.date,
            `"${item.title.replace(/"/g, '""')}"`,
            item.type,
            item.category,
            item.amount
        ].join(','));

    const csvContent = [header.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `buku-kas-${todayISO()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('CSV berhasil diunduh', 'success');
});

/* ==========================================================================
   11. FILTER, SEARCH & SORT LISTENERS
   ========================================================================== */
filterType.addEventListener('change', renderDOM);
filterCategory.addEventListener('change', renderDOM);
sortBy.addEventListener('change', renderDOM);
searchBox.addEventListener('input', renderDOM);

/* ==========================================================================
   12. INIT RUNNER
   ========================================================================== */
function todayISO() {
    const d = new Date();
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().split('T')[0];
}

populateCategoryFilter();
transDateInput.value = todayISO();
setSegmentedValue('pemasukan');
renderDOM();