const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-Memory Data Stores
let products = [
  {
    id: 1,
    name: 'Wireless Noise-Cancelling Headphones',
    price: 3499,
    stock: 12,
    image: 'https://picsum.photos/seed/headphones/400/250',
    description: 'Over-ear Bluetooth 5.3 headphones with 30-hour battery life.'
  },
  {
    id: 2,
    name: 'Mechanical Gaming Keyboard',
    price: 2799,
    stock: 8,
    image: 'https://picsum.photos/seed/keyboard/400/250',
    description: 'Compact RGB mechanical keyboard with tactile brown switches.'
  },
  {
    id: 3,
    name: '4K USB-C Docking Station',
    price: 1899,
    stock: 15,
    image: 'https://picsum.photos/seed/dock/400/250',
    description: '7-in-1 aluminum hub with HDMI, USB 3.0, and 100W PD charging.'
  }
];

let orders = [];
let nextProductId = 4;

// ==========================================
// 1. PRODUCT ROUTES (Storefront + Seller Panel)
// ==========================================

// GET all products
app.get('/api/products', (req, res) => {
  res.json(products);
});

// POST add a new product (Seller Master Panel)
app.post('/api/products', (req, res) => {
  const { name, price, stock, image, description } = req.body;
  if (!name || price === undefined || stock === undefined) {
    return res.status(400).json({ error: 'Name, price, and stock are required.' });
  }

  const newProduct = {
    id: nextProductId++,
    name: name.trim(),
    price: parseFloat(price),
    stock: parseInt(stock, 10),
    image: image && image.trim() ? image.trim() : `https://picsum.photos/seed/prod${nextProductId}/400/250`,
    description: description ? description.trim() : 'Quality product.'
  };

  products.push(newProduct);
  res.status(201).json(newProduct);
});

// PUT edit an existing product (Seller Master Panel)
app.put('/api/products/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const product = products.find(p => p.id === id);

  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const { name, price, stock, image, description } = req.body;
  if (name !== undefined) product.name = name.trim();
  if (price !== undefined) product.price = parseFloat(price);
  if (stock !== undefined) product.stock = parseInt(stock, 10);
  if (image !== undefined && image.trim()) product.image = image.trim();
  if (description !== undefined) product.description = description.trim();

  res.json(product);
});

// ==========================================
// 2. CHECKOUT & ORDERS ROUTES
// ==========================================

// GET all successful orders
app.get('/api/orders', (req, res) => {
  res.json(orders);
});

// POST process payment & create order
app.post('/api/checkout', (req, res) => {
  const { customerName, paymentMethod, paymentDetail, items } = req.body;

  if (!customerName || !paymentMethod || !paymentDetail || !items || items.length === 0) {
    return res.status(400).json({ error: 'Complete customer, payment, and cart details are required.' });
  }

  // Verify stock & compute server-side total
  let totalAmount = 0;
  for (const item of items) {
    const product = products.find(p => p.id === item.id);
    if (!product) {
      return res.status(404).json({ error: `Product ID ${item.id} no longer exists.` });
    }
    if (product.stock < item.qty) {
      return res.status(400).json({ error: `Insufficient stock for "${product.name}". Only ${product.stock} left.` });
    }
    totalAmount += product.price * item.qty;
  }

  // Deduct stock after payment validation
  for (const item of items) {
    const product = products.find(p => p.id === item.id);
    product.stock -= item.qty;
  }

  const newOrder = {
    orderId: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
    customerName: customerName.trim(),
    paymentMethod,
    paymentMasked: paymentMethod === 'Card'
      ? `Card ending in ${paymentDetail.slice(-4)}`
      : `UPI (${paymentDetail})`,
    items,
    totalAmount,
    status: 'Paid & Confirmed',
    date: new Date().toLocaleString()
  };

  orders.unshift(newOrder); // Latest order appears first
  res.status(201).json(newOrder);
});

app.listen(PORT, () => {
  console.log(`E-Commerce server running at http://localhost:${PORT}`);
});