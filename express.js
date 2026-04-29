const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT;

// MIDDLEWARE CONFIGURATION

// 1. CORS Middleware - Allow cross-origin requests
app.use(cors());

// 2. Body Parser Middleware - Parse JSON requests with size limit
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// 3. Request Logging Middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  
  // Capture response time
  const startTime = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    console.log(`[${timestamp}] Response: ${res.statusCode} - ${duration}ms`);
  });
  
  next();
});

// 4. Request Validation Middleware
app.use((req, res, next) => {
  if (req.method === 'POST' || req.method === 'PUT') {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ error: 'Request body is required' });
    }
  }
  next();
});

let expenses = [
  { id: 1, amount: 50.00, date: '2024-04-20', category: 'Food', note: 'Lunch' },
  { id: 2, amount: 30.00, date: '2024-04-21', category: 'Transport', note: 'Taxi' },
  { id: 3, amount: 100.00, date: '2024-04-22', category: 'Entertainment', note: 'Movie tickets' }
];
let nextId = 4;

const validateExpense = (expense) => {
  const { amount, date, category } = expense;
  
  // Validate amount
  if (amount === undefined || amount === null) {
    return 'Amount is required';
  }
  const numAmount = Number(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    return 'Amount must be a valid positive number';
  }
  
  // Validate date
  if (!date || typeof date !== 'string') {
    return 'Date is required and must be a string';
  }
  const dateStr = date.trim();
  if (!dateStr) {
    return 'Date cannot be empty';
  }
  const dateObj = new Date(dateStr);
  if (isNaN(dateObj.getTime())) {
    return 'Date must be a valid date format (e.g., YYYY-MM-DD)';
  }
  
  // Validate category
  if (!category || typeof category !== 'string') {
    return 'Category is required and must be a string';
  }
  const categoryStr = category.trim();
  if (!categoryStr || categoryStr.length < 2) {
    return 'Category must be at least 2 characters long';
  }
  
  return null;
};

app.get('/expenses', (req, res) => {
  res.json(expenses);
});

app.get('/expenses/:id', (req, res) => {
  const id = Number(req.params.id);
  const expense = expenses.find((item) => item.id === id);
  if (!expense) {
    return res.status(404).json({ error: 'Expense not found' });
  }
  res.json(expense);
});

app.post('/expenses', (req, res) => {
  const error = validateExpense(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const expense = {
    id: nextId++,
    amount: Number(req.body.amount),
    date: String(req.body.date).trim(),
    category: String(req.body.category).trim(),
    note: (req.body.note ? String(req.body.note).trim() : '')
  };

  expenses.push(expense);
  res.status(201).json(expense);
});

app.put('/expenses/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = expenses.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Expense not found' });
  }

  const updatedExpense = { ...expenses[index] };

  if (req.body.amount !== undefined) {
    const numAmount = Number(req.body.amount);
    if (!isNaN(numAmount)) {
      updatedExpense.amount = numAmount;
    }
  }
  if (req.body.date !== undefined && req.body.date) {
    updatedExpense.date = String(req.body.date).trim();
  }
  if (req.body.category !== undefined && req.body.category) {
    updatedExpense.category = String(req.body.category).trim();
  }
  if (req.body.note !== undefined && req.body.note) {
    updatedExpense.note = String(req.body.note).trim();
  }

  const error = validateExpense(updatedExpense);
  if (error) {
    return res.status(400).json({ error });
  }

  expenses[index] = updatedExpense;
  res.json(updatedExpense);
});

app.put('/expenses', (req, res) => {
  const items = req.body;
  if (!Array.isArray(items)) {
    return res.status(400).json({ error: 'Request body must be an array of expense objects' });
  }

  const updatedExpenses = [];

  for (const item of items) {
    const id = Number(item.id);
    if (!id) {
      return res.status(400).json({ error: 'Each expense object must include a valid id' });
    }

    const index = expenses.findIndex((existing) => existing.id === id);
    if (index === -1) {
      return res.status(404).json({ error: `Expense with id ${id} not found` });
    }

    const updatedExpense = {
      ...expenses[index],
      amount: item.amount !== undefined ? Number(item.amount) : expenses[index].amount,
      date: item.date !== undefined ? String(item.date).trim() : expenses[index].date,
      category: item.category !== undefined ? String(item.category).trim() : expenses[index].category,
      note: item.note !== undefined ? String(item.note).trim() : expenses[index].note,
    };

    const error = validateExpense(updatedExpense);
    if (error) {
      return res.status(400).json({ error: `Expense id ${id}: ${error}` });
    }

    expenses[index] = updatedExpense;
    updatedExpenses.push(updatedExpense);
  }

  res.json(updatedExpenses);
});

app.delete('/expenses/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = expenses.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Expense not found' });
  }

  expenses.splice(index, 1);
  res.status(204).send();
});

// 6. 404 Not Found Middleware
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.path });
});

// 7. Error Handler Middleware
app.use((err, req, res, next) => {
  console.error(`Error: ${err.message}`);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Expense tracker API listening on port ${PORT}`);
});