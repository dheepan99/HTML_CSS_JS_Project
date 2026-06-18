/* ============================================
   Customer Management System — Script
   CRUD + Validation + LocalStorage persistence
   ============================================ */

(() => {
  'use strict';

  // ---------- State ----------
  const STORAGE_KEY = 'cms_customers';
  let customers = [];
  let editingId = null;          // null = create mode, else customer ID being edited
  let sortAsc = true;            // sort direction toggle

  // ---------- DOM ----------
  const form = document.getElementById('customerForm');
  const formTitle = document.getElementById('formTitle');
  const modeBadge = document.getElementById('modeBadge');
  const submitBtn = document.getElementById('submitBtn');
  const resetBtn = document.getElementById('resetBtn');
  const tbody = document.getElementById('customerTableBody');
  const emptyState = document.getElementById('emptyState');
  const totalCount = document.getElementById('totalCount');
  const searchInput = document.getElementById('searchInput');
  const filterType = document.getElementById('filterType');
  const filterStatus = document.getElementById('filterStatus');
  const sortBtn = document.getElementById('sortBtn');
  const toast = document.getElementById('toast');

  // ---------- Storage ----------
  function loadCustomers() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      customers = raw ? JSON.parse(raw) : [];
    } catch {
      customers = [];
    }
  }
  function saveCustomers() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
  }

  // ---------- Utilities ----------
  function generateCustomerId() {
    const maxNum = customers.reduce((m, c) => {
      const n = parseInt((c.customerId || '').replace(/\D/g, ''), 10);
      return isNaN(n) ? m : Math.max(m, n);
    }, 0);
    return 'CUS-' + String(maxNum + 1).padStart(4, '0');
  }
  function todayISO() { return new Date().toISOString().split('T')[0]; }

  function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = 'toast show ' + type;
    setTimeout(() => { toast.className = 'toast'; }, 2800);
  }

  function clearErrors() {
    document.querySelectorAll('.error').forEach(el => el.textContent = '');
  }

  function setError(field, msg) {
    const el = document.getElementById('err-' + field);
    if (el) el.textContent = msg;
  }

  // ---------- Validation ----------
  function validateForm(data) {
    clearErrors();
    let ok = true;

    if (!data.name) { setError('name', 'Name is required'); ok = false; }
    else if (!/^[A-Za-z ]+$/.test(data.name)) { setError('name', 'Only alphabets and spaces allowed'); ok = false; }

    if (!data.email) { setError('email', 'Email is required'); ok = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { setError('email', 'Invalid email format'); ok = false; }

    if (!data.mobile) { setError('mobile', 'Mobile is required'); ok = false; }
    else if (!/^\d{10}$/.test(data.mobile)) { setError('mobile', 'Must be exactly 10 digits'); ok = false; }

    if (!data.gender) { setError('gender', 'Please select gender'); ok = false; }
    if (!data.dob) { setError('dob', 'Date of birth is required'); ok = false; }
    if (!data.address) { setError('address', 'Address is required'); ok = false; }
    if (!data.city) { setError('city', 'Please select a city'); ok = false; }
    if (!data.state) { setError('state', 'Please select a state'); ok = false; }

    if (!data.pincode) { setError('pincode', 'Pincode is required'); ok = false; }
    else if (!/^\d{6}$/.test(data.pincode)) { setError('pincode', 'Must be exactly 6 digits'); ok = false; }

    if (!data.customerType) { setError('customerType', 'Please select type'); ok = false; }
    if (!data.status) { setError('status', 'Please select status'); ok = false; }
    if (!data.registrationDate) { setError('registrationDate', 'Required'); ok = false; }

    return ok;
  }

  // ---------- Form helpers ----------
  function readForm() {
    const fd = new FormData(form);
    return {
      customerId: document.getElementById('customerId').value.trim(),
      name: (fd.get('name') || '').toString().trim(),
      email: (fd.get('email') || '').toString().trim(),
      mobile: (fd.get('mobile') || '').toString().trim(),
      gender: fd.get('gender') || '',
      dob: fd.get('dob') || '',
      address: (fd.get('address') || '').toString().trim(),
      city: fd.get('city') || '',
      state: fd.get('state') || '',
      pincode: (fd.get('pincode') || '').toString().trim(),
      customerType: fd.get('customerType') || '',
      status: fd.get('status') || '',
      registrationDate: fd.get('registrationDate') || '',
    };
  }

  function fillForm(c) {
    document.getElementById('customerId').value = c.customerId;
    document.getElementById('name').value = c.name;
    document.getElementById('email').value = c.email;
    document.getElementById('mobile').value = c.mobile;
    const g = document.querySelector(`input[name="gender"][value="${c.gender}"]`);
    if (g) g.checked = true;
    document.getElementById('dob').value = c.dob;
    document.getElementById('address').value = c.address;
    document.getElementById('city').value = c.city;
    document.getElementById('state').value = c.state;
    document.getElementById('pincode').value = c.pincode;
    document.getElementById('customerType').value = c.customerType;
    document.getElementById('status').value = c.status;
    document.getElementById('registrationDate').value = c.registrationDate;
  }

  function resetForm() {
    form.reset();
    clearErrors();
    editingId = null;
    document.getElementById('customerId').value = generateCustomerId();
    document.getElementById('registrationDate').value = todayISO();
    formTitle.textContent = 'Add New Customer';
    submitBtn.textContent = 'Add Customer';
    modeBadge.textContent = 'CREATE MODE';
    modeBadge.classList.remove('edit-mode');
  }

  // ---------- CRUD ----------
  function handleSubmit(e) {
    e.preventDefault();
    const data = readForm();
    if (!validateForm(data)) {
      showToast('Please fix the errors in the form', 'error');
      return;
    }

    if (editingId) {
      const idx = customers.findIndex(c => c.customerId === editingId);
      if (idx > -1) {
        customers[idx] = { ...data, customerId: editingId };
        saveCustomers();
        showToast('Customer updated successfully', 'success');
      }
    } else {
      customers.push(data);
      saveCustomers();
      showToast('Customer added successfully', 'success');
    }

    resetForm();
    renderTable();
  }

  function editCustomer(id) {
    const c = customers.find(x => x.customerId === id);
    if (!c) return;
    editingId = id;
    fillForm(c);
    formTitle.textContent = 'Edit Customer';
    submitBtn.textContent = 'Update Customer';
    modeBadge.textContent = 'EDIT MODE';
    modeBadge.classList.add('edit-mode');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function deleteCustomer(id) {
    if (!confirm('Are you sure you want to delete this customer?')) return;
    customers = customers.filter(c => c.customerId !== id);
    saveCustomers();
    if (editingId === id) resetForm();
    renderTable();
    showToast('Customer deleted', 'info');
  }

  // ---------- Render ----------
  function getFilteredCustomers() {
    const q = searchInput.value.trim().toLowerCase();
    const t = filterType.value;
    const s = filterStatus.value;

    let list = customers.filter(c => {
      if (q && !c.name.toLowerCase().includes(q)) return false;
      if (t && c.customerType !== t) return false;
      if (s && c.status !== s) return false;
      return true;
    });

    list.sort((a, b) =>
      sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    );
    return list;
  }

  function renderTable() {
    const list = getFilteredCustomers();
    totalCount.textContent = customers.length;

    if (list.length === 0) {
      tbody.innerHTML = '';
      emptyState.style.display = 'block';
      emptyState.textContent = customers.length === 0
        ? 'No customers yet. Add one above to get started.'
        : 'No customers match your filters.';
      return;
    }
    emptyState.style.display = 'none';

    tbody.innerHTML = list.map(c => `
      <tr>
        <td><strong>${escapeHtml(c.customerId)}</strong></td>
        <td>${escapeHtml(c.name)}</td>
        <td>${escapeHtml(c.email)}</td>
        <td>${escapeHtml(c.mobile)}</td>
        <td>${escapeHtml(c.gender)}</td>
        <td>${escapeHtml(c.city)}</td>
        <td><span class="pill pill-${escapeHtml(c.customerType)}">${escapeHtml(c.customerType)}</span></td>
        <td><span class="pill pill-${escapeHtml(c.status)}">${escapeHtml(c.status)}</span></td>
        <td>${escapeHtml(c.registrationDate)}</td>
        <td class="actions-cell">
          <button class="btn btn-sm btn-edit" data-action="edit" data-id="${escapeHtml(c.customerId)}">Edit</button>
          <button class="btn btn-sm btn-delete" data-action="delete" data-id="${escapeHtml(c.customerId)}">Delete</button>
        </td>
      </tr>
    `).join('');
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  // ---------- Event listeners ----------
  function attachListeners() {
    form.addEventListener('submit', handleSubmit);
    resetBtn.addEventListener('click', resetForm);

    // Restrict mobile & pincode to digits
    document.getElementById('mobile').addEventListener('input', e => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
    });
    document.getElementById('pincode').addEventListener('input', e => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
    });
    document.getElementById('name').addEventListener('input', e => {
      e.target.value = e.target.value.replace(/[^A-Za-z ]/g, '');
    });

    // Search & filters
    searchInput.addEventListener('input', renderTable);
    filterType.addEventListener('change', renderTable);
    filterStatus.addEventListener('change', renderTable);

    // Sort toggle
    sortBtn.addEventListener('click', () => {
      sortAsc = !sortAsc;
      sortBtn.textContent = `Sort by Name ${sortAsc ? '↑' : '↓'}`;
      renderTable();
    });

    // Delegated table actions
    tbody.addEventListener('click', e => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.dataset.action === 'edit') editCustomer(id);
      if (btn.dataset.action === 'delete') deleteCustomer(id);
    });
  }

  // ---------- Init ----------
  function init() {
    loadCustomers();
    attachListeners();
    resetForm();
    renderTable();
  }

  document.addEventListener('DOMContentLoaded', init);
})();