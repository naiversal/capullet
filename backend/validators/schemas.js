/**
 * Skema Joi untuk setiap request yang mengubah data.
 * Pengecekan yang butuh database (kategori ada, stok cukup, nama kembar, sandi lama benar)
 * tetap dilakukan di controller setelah validasi ini lolos.
 */
const { Joi } = require('./index');
const { isDateKey, todayKey, isValidPhone, normalizePhone } = require('../config/helpers');

// ---------- potongan skema yang sering dipakai ----------
/** Teks opsional: di-trim, boleh kosong, default ''. */
const text = (max, message = `Maksimal ${max} karakter`) =>
  Joi.string().trim().max(max).allow('').empty(null).default('').messages({ '*': message });

/** Teks wajib: di-trim, tidak boleh kosong. */
const requiredText = (max, emptyMessage, maxMessage = `Maksimal ${max} karakter`) =>
  Joi.string().trim().max(max).required().messages({ 'string.max': maxMessage, '*': emptyMessage });

/** Boolean dari JSON maupun form/multipart ('1'/'0', 'true'/'false', 'on'). */
const bool = (fallback) =>
  Joi.boolean().truthy('1', 1, 'on', 'yes').falsy('0', 0, 'off', 'no', '').empty(null).default(fallback);

/** Tanggal lokal "YYYY-MM-DD" yang tidak melebihi hari ini. */
const pastDate = (emptyMessage) =>
  Joi.string()
    .custom((v, h) => {
      if (!isDateKey(v)) return h.error('any.invalid');
      if (v > todayKey()) return h.error('date.future');
      return v;
    })
    .required()
    .messages({ 'date.future': 'Tanggal tidak boleh melebihi hari ini', '*': emptyMessage });

/** Nomor urut tampilan (FAQ / section); kosong = 0 (otomatis paling akhir). */
const order = Joi.number().integer().min(0).max(100000).empty('', null).default(0).messages({ '*': 'Urutan tidak valid' });

// ---------- Auth ----------
exports.login = Joi.object({
  username: Joi.string().trim().lowercase().max(100).required(),
  password: Joi.string().max(200).required(),
}).messages({ '*': 'Nama pengguna dan kata sandi wajib diisi' });

exports.changePassword = Joi.object({
  currentPassword: Joi.string().max(200).required().messages({ '*': 'Isi kata sandi lama' }),
  newPassword: Joi.string()
    .min(8)
    .max(72)
    .invalid(Joi.ref('currentPassword'))
    .required()
    .messages({
      'string.min': 'Minimal 8 karakter',
      'string.max': 'Maksimal 72 karakter',
      'any.invalid': 'Harus berbeda dari kata sandi lama',
      '*': 'Isi kata sandi baru',
    }),
});

// ---------- Kategori ----------
exports.category = Joi.object({
  name: requiredText(100, 'Nama kategori wajib diisi'),
});

// ---------- Produk ----------
exports.product = Joi.object({
  name: requiredText(200, 'Nama produk wajib diisi'),
  categoryId: Joi.number().integer().min(1).required().messages({ '*': 'Pilih kategori' }),
  price: Joi.number().greater(0).max(100000000).required().messages({ '*': 'Harga harus lebih dari 0' }),
  stock: Joi.number().integer().min(0).max(1000000).required().messages({ '*': 'Stok tidak boleh negatif' }),
  mainIngredients: text(255),
  description: text(2000),
  descriptionByAi: bool(false),
  isActive: bool(true),
  isBestSeller: bool(false),
  canFry: bool(false),
  fryPrice: Joi.number()
    .min(0)
    .max(100000000)
    .empty('', null)
    .when('canFry', { is: true, then: Joi.required(), otherwise: Joi.optional().default(0) })
    .messages({ '*': 'Harga tambahan goreng tidak valid' }),
});

exports.generateDescription = Joi.object({
  name: requiredText(200, 'Isi nama produk dulu'),
  categoryId: Joi.number().integer().min(1).required().messages({ '*': 'Pilih kategori dulu' }),
  price: Joi.number().greater(0).required().messages({ '*': 'Isi harga dulu' }),
  mainIngredients: text(255),
});

// ---------- Pesanan ----------
const DELIVERY = ['pickup', 'kurir'];
const PAYMENT = ['qris', 'transfer', 'cash'];
exports.ORDER_STATUSES = ['pending', 'dikonfirmasi', 'selesai', 'dibatalkan'];

exports.orderCustomer = Joi.object({
  customerName: requiredText(100, 'Nama wajib diisi'),
  phone: Joi.string()
    .trim()
    .custom((v, h) => (isValidPhone(v) ? normalizePhone(v) : h.error('any.invalid')))
    .required()
    .messages({ '*': 'Nomor WhatsApp tidak valid' }),
  deliveryMethod: Joi.string().valid(...DELIVERY).empty('', null).default('pickup').messages({ '*': 'Metode pengambilan tidak valid' }),
  paymentMethod: Joi.string().valid(...PAYMENT).empty('', null).default('transfer').messages({ '*': 'Metode pembayaran tidak valid' }),
  address: Joi.string()
    .trim()
    .max(500)
    .allow('')
    .empty(null)
    .default('')
    .when('deliveryMethod', { is: 'kurir', then: Joi.required().invalid('') })
    .messages({ 'string.max': 'Alamat maksimal 500 karakter', '*': 'Alamat wajib diisi untuk pengantaran' }),
  note: text(1000, 'Catatan maksimal 1000 karakter'),
  status: Joi.string().valid(...exports.ORDER_STATUSES).messages({ '*': 'Status tidak valid' }),
});

exports.orderItems = Joi.array()
  .items(
    Joi.object({
      productId: Joi.number().integer().min(1).required().messages({ '*': 'Ada produk yang tidak valid, silakan perbarui keranjang' }),
      qty: Joi.number().integer().min(1).max(999).required().messages({ '*': 'Jumlah setiap produk harus 1 sampai 999' }),
      fried: bool(false),
    }),
  )
  .min(1)
  .max(50)
  .required()
  .messages({
    'array.max': 'Maksimal 50 jenis produk dalam satu pesanan',
    'array.min': 'Pesanan harus berisi minimal 1 produk',
    'array.base': 'Pesanan harus berisi minimal 1 produk',
    'any.required': 'Pesanan harus berisi minimal 1 produk',
  });

exports.orderStatus = Joi.object({
  status: Joi.string().valid(...exports.ORDER_STATUSES).required().messages({ '*': 'Status tidak valid' }),
});

// ---------- Ulasan ----------
exports.review = Joi.object({
  name: requiredText(100, 'Nama wajib diisi', 'Nama maksimal 100 karakter'),
  profile: text(255),
  rating: Joi.number().integer().min(1).max(5).required().messages({ '*': 'Pilih rating 1–5 bintang' }),
  comment: Joi.string()
    .trim()
    .min(5)
    .max(1000)
    .required()
    .messages({ 'string.max': 'Ulasan maksimal 1000 karakter', '*': 'Ulasan minimal 5 karakter' }),
});

// ---------- Penjualan & belanja ----------
exports.sale = Joi.object({
  date: pastDate('Tanggal transaksi wajib diisi'),
  note: text(1000, 'Catatan terlalu panjang'),
  items: Joi.array()
    .items(
      Joi.object({
        productId: Joi.number().integer().min(1).required().messages({ '*': 'Pilih produk untuk setiap baris' }),
        qty: Joi.number().integer().min(1).max(100000).required().messages({ '*': 'Jumlah minimal 1' }),
        price: Joi.number().min(0).max(100000000).empty('', null).messages({ '*': 'Harga tidak valid' }),
      }),
    )
    .min(1)
    .max(100)
    .required()
    .messages({ 'array.max': 'Maksimal 100 baris produk', '*': 'Tambahkan minimal 1 produk' }),
});

exports.purchase = Joi.object({
  date: pastDate('Tanggal belanja wajib diisi'),
  note: text(500, 'Catatan maksimal 500 karakter'),
  items: Joi.array()
    .items(
      Joi.object({
        name: requiredText(150, 'Isi nama barang di setiap baris', 'Nama barang maksimal 150 karakter'),
        qty: Joi.number().greater(0).max(1000000).empty('', null).default(null).messages({ '*': 'Jumlah harus lebih dari 0, atau kosongkan saja' }),
        unit: text(20, 'Satuan maksimal 20 karakter'),
        subtotal: Joi.number().min(0).max(1000000000).required().messages({ '*': 'Isi harga di setiap baris' }),
        productId: Joi.number().integer().min(1).empty('', null, 0).default(null).messages({ '*': 'Produk yang dipilih tidak ditemukan' }),
      }),
    )
    .min(1)
    .max(100)
    .required()
    .messages({ 'array.max': 'Maksimal 100 baris barang', '*': 'Tambahkan minimal 1 barang' }),
});

// ---------- Konten: FAQ & Tentang Kami ----------
exports.faq = Joi.object({
  question: Joi.string().trim().min(5).max(300).required().messages({ 'string.max': 'Pertanyaan maksimal 300 karakter', '*': 'Pertanyaan minimal 5 karakter' }),
  answer: Joi.string().trim().min(5).max(1000).required().messages({ 'string.max': 'Jawaban maksimal 1000 karakter', '*': 'Jawaban minimal 5 karakter' }),
  order,
  isActive: bool(true),
});

exports.aboutSection = Joi.object({
  title: text(200),
  content: Joi.string().trim().min(5).max(5000).required().messages({ 'string.max': 'Isi maksimal 5000 karakter', '*': 'Isi minimal 5 karakter' }),
  order,
  isActive: bool(true),
});

/** Bungkus item pesanan agar error-nya tercatat pada field "items". */
exports.orderItemsBody = Joi.object({ items: exports.orderItems });
