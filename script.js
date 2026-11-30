const $ = (id) => document.getElementById(id);

const store = {
  products: JSON.parse(localStorage.getItem("cw_products") || "[]"),
  transactions: JSON.parse(localStorage.getItem("cw_transactions") || "[]")
};

function save() {
  localStorage.setItem("cw_products", JSON.stringify(store.products));
  localStorage.setItem("cw_transactions", JSON.stringify(store.transactions));
}

function rupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[char]);
}

function seedProducts() {
  if (store.products.length) return;

  store.products = [
    { id: crypto.randomUUID(), name: "Beras 5kg", purchasePrice: 64000, price: 68000, stock: 12 },
    { id: crypto.randomUUID(), name: "Gula Pasir 1kg", purchasePrice: 15000, price: 18000, stock: 20 },
    { id: crypto.randomUUID(), name: "Indomie Goreng", purchasePrice: 2800, price: 3500, stock: 48 },
    { id: crypto.randomUUID(), name: "Minyak Goreng 1L", purchasePrice: 17000, price: 20000, stock: 8 }
  ];
  save();
}

function isToday(date) {
  return new Date(date).toDateString() === new Date().toDateString();
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function updateSaleTotal() {
  const product = store.products.find((item) => item.id === $("saleProduct").value);
  const quantity = Math.max(0, Number($("saleQuantity").value) || 0);
  $("saleTotal").textContent = rupiah(product ? product.price * quantity : 0);
}

function renderProducts(filter = "") {
  const search = filter.toLowerCase();
  const products = store.products.filter((product) =>
    product.name.toLowerCase().includes(search)
  );

  $("productTable").innerHTML = products.length
    ? products.map((product) => `
      <tr>
        <td><strong>${escapeHtml(product.name)}</strong></td>
        <td>${rupiah(product.price)}</td>
        <td><span class="${product.stock <= 5 ? "stock-low" : "stock-ok"}">${product.stock}</span></td>
        <td>
          <button class="action-btn" onclick="editProduct('${product.id}')">Edit</button>
          <button class="action-btn delete-btn" onclick="deleteProduct('${product.id}')">Hapus</button>
        </td>
      </tr>`).join("")
    : '<tr><td colspan="4" class="empty">Produk belum tersedia</td></tr>';

  $("saleProduct").innerHTML = store.products.length
    ? store.products.map((product) => `
      <option value="${product.id}" ${product.stock <= 0 ? "disabled" : ""}>
        ${escapeHtml(product.name)} — ${rupiah(product.price)} (Stok ${product.stock})
      </option>`).join("")
    : '<option value="">Belum ada produk</option>';

  $("productCount").textContent = store.products.length;
  updateSaleTotal();
}

function renderTransactions() {
  const recent = [...store.transactions].reverse().slice(0, 5);

  $("recentTransactions").innerHTML = recent.length
    ? recent.map((transaction) => `
      <div class="transaction-item">
        <div>
          <p>${escapeHtml(transaction.productName)}</p>
          <small>${new Date(transaction.date).toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short"
          })} · ${transaction.quantity} item</small>
        </div>
        <strong>${rupiah(transaction.total)}</strong>
      </div>`).join("")
    : '<div class="empty">Belum ada transaksi</div>';

  $("transactionTable").innerHTML = [...store.transactions].reverse().map((transaction) => `
    <tr>
      <td>${new Date(transaction.date).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short"
      })}</td>
      <td>${escapeHtml(transaction.productName)}</td>
      <td>${transaction.quantity}</td>
      <td><strong>${rupiah(transaction.total)}</strong></td>
      <td><button class="action-btn delete-btn" onclick="deleteTransaction('${transaction.id}')">Hapus</button></td>
    </tr>`).join("") || '<tr><td colspan="5" class="empty">Belum ada transaksi</td></tr>';

  const todayTransactions = store.transactions.filter((transaction) => isToday(transaction.date));
  $("todaySales").textContent = rupiah(
    todayTransactions.reduce((total, transaction) => total + transaction.total, 0)
  );
  $("todayTransactions").textContent = todayTransactions.length;
}

window.editProduct = function (id) {
  const product = store.products.find((item) => item.id === id);
  if (!product) return;

  $("productId").value = product.id;
  $("productName").value = product.name;
  $("purchasePrice").value = product.purchasePrice || 0;
  $("productPrice").value = product.price;
  $("productStock").value = product.stock;
  $("modalTitle").textContent = "Edit Produk";
  $("productModal").classList.add("open");
};

window.deleteProduct = function (id) {
  if (!confirm("Hapus produk ini?")) return;

  store.products = store.products.filter((product) => product.id !== id);
  save();
  renderProducts($("productSearch").value);
  renderTransactions();
  showToast("Produk dihapus");
};

window.deleteTransaction = function (id) {
  if (!confirm("Hapus transaksi ini?")) return;

  store.transactions = store.transactions.filter((transaction) => transaction.id !== id);
  save();
  renderTransactions();
  showToast("Transaksi dihapus");
};

function openProductModal() {
  $("productForm").reset();
  $("productId").value = "";
  $("purchasePrice").value = 0;
  $("productStock").value = 0;
  $("modalTitle").textContent = "Tambah Produk";
  $("productModal").classList.add("open");
}

$("openProductModal").addEventListener("click", openProductModal);
$("closeModal").addEventListener("click", () => $("productModal").classList.remove("open"));

$("productModal").addEventListener("click", (event) => {
  if (event.target === $("productModal")) {
    $("productModal").classList.remove("open");
  }
});

$("productForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const id = $("productId").value;
  const product = {
    id: id || crypto.randomUUID(),
    name: $("productName").value.trim(),
    purchasePrice: Number($("purchasePrice").value),
    price: Number($("productPrice").value),
    stock: Number($("productStock").value)
  };

  if (!product.name) return showToast("Nama produk wajib diisi");
  if (!Number.isFinite(product.price) || product.price < 0) return showToast("Harga tidak valid");
  if (!Number.isInteger(product.stock) || product.stock < 0) return showToast("Stok tidak valid");

  if (id) {
    store.products = store.products.map((item) => item.id === id ? product : item);
  } else {
    store.products.push(product);
  }

  save();
  renderProducts($("productSearch").value);
  $("productModal").classList.remove("open");
  showToast(id ? "Produk diperbarui" : "Produk ditambahkan");
});

$("addSaleBtn").addEventListener("click", () => {
  const product = store.products.find((item) => item.id === $("saleProduct").value);
  const quantity = Number($("saleQuantity").value);

  if (!product) return showToast("Pilih produk terlebih dahulu");
  if (!Number.isInteger(quantity) || quantity < 1) return showToast("Jumlah tidak valid");
  if (quantity > product.stock) return showToast("Stok tidak mencukupi");

  product.stock -= quantity;
  store.transactions.push({
    id: crypto.randomUUID(),
    productId: product.id,
    productName: product.name,
    quantity,
    total: product.price * quantity,
    date: new Date().toISOString()
  });

  save();
  renderProducts();
  renderTransactions();
  $("saleQuantity").value = 1;
  showToast("Penjualan berhasil disimpan");
});

$("saleProduct").addEventListener("change", updateSaleTotal);
$("saleQuantity").addEventListener("input", updateSaleTotal);
$("productSearch").addEventListener("input", (event) => renderProducts(event.target.value));

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");

    document.querySelectorAll(".page").forEach((page) => page.classList.remove("active"));
    $(button.dataset.page + "Page").classList.add("active");
    $("pageTitle").textContent = button.textContent.trim();
    $("sidebar").classList.remove("open");
  });
});

$("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));

$("today").textContent = new Date().toLocaleDateString("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
});

seedProducts();
renderProducts();
renderTransactions();
