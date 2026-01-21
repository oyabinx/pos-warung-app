const barcodeInput = document.getElementById('barcode-input');
const statusMessage = document.getElementById('status-message');
const cartBody = document.getElementById('cart-body');
const grandTotalEl = document.getElementById('grand-total');
const btnPay = document.getElementById('btn-pay');
const btnCancel = document.getElementById('btn-cancel');

let cart = [];
let isProcessing = false;

// Format Currency
const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(number);
};

// Focus management
function focusInput() {
    barcodeInput.focus();
}

// Ensure input is always focused (unless clicking buttons)
document.addEventListener('click', (e) => {
    if (e.target.tagName !== 'BUTTON') {
        focusInput();
    }
});
// Also refocus after processing
barcodeInput.addEventListener('blur', () => {
    setTimeout(focusInput, 100);
});

// Add Item Logic
async function addItem(barcode) {
    if (isProcessing) return;
    isProcessing = true;
    statusMessage.textContent = "Mencari...";
    statusMessage.style.color = "yellow";

    try {
        const product = await window.api.getProduct(barcode);

        if (product) {
            // Check if exists in cart
            const existing = cart.find(item => item.barcode === product.barcode);
            if (existing) {
                existing.qty += 1;
            } else {
                cart.push({ ...product, qty: 1 });
            }
            updateCartUI();
            statusMessage.textContent = `Ditemukan: ${product.name}`;
            statusMessage.style.color = "var(--success-color)";
            barcodeInput.value = '';
        } else {
            statusMessage.textContent = "Barang tidak ditemukan!";
            statusMessage.style.color = "var(--danger-color)";
            // Play error sound (optional)
        }
    } catch (err) {
        console.error(err);
        statusMessage.textContent = "Error sistem";
    } finally {
        isProcessing = false;
    }
}

// UI Update
function updateCartUI() {
    cartBody.innerHTML = '';
    let total = 0;

    cart.forEach(item => {
        const subtotal = item.price * item.qty;
        total += subtotal;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.name}</td>
            <td>${formatRupiah(item.price)}</td>
            <td>${item.qty}</td>
            <td>${formatRupiah(subtotal)}</td>
        `;
        cartBody.appendChild(row);
    });

    // Scroll to bottom
    const container = document.querySelector('.cart-section');
    container.scrollTop = container.scrollHeight;

    grandTotalEl.textContent = formatRupiah(total);
}

// Input Handler
barcodeInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const barcode = barcodeInput.value.trim();
        if (barcode) {
            addItem(barcode);
        } else {
            // If empty enter, maybe trigger pay? 
            // Better to be explicit for safety.
        }
    }
});

// Pay Handler
btnPay.addEventListener('click', async () => {
    if (cart.length === 0) {
        statusMessage.textContent = "Keranjang kosong!";
        return;
    }

    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const result = await window.api.saveTransaction({
        total,
        items: cart
    });

    if (result.success) {
        alert(`TRANSAKSI BERHASIL!\nTotal: ${formatRupiah(total)}`);
        cart = [];
        updateCartUI();
        barcodeInput.value = '';
        statusMessage.textContent = "Siap Scan";
    } else {
        alert("GAGAL MENYIMPAN TRANSAKSI");
    }
    focusInput();
});

// Cancel Handler
btnCancel.addEventListener('click', () => {
    if (confirm("Hapus semua barang di keranjang?")) {
        cart = [];
        updateCartUI();
        statusMessage.textContent = "Transaksi Dibatalkan";
        focusInput();
    }
});

// Global Shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'F4') {
        btnCancel.click();
    }
});

// Initial Focus
focusInput();
