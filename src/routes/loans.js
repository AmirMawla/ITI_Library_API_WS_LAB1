const express = require('express');
const db = require('../../db/database');

const router = express.Router();

// GET /loans
// Return all loans. Optional query param: ?returned=true|false
// (filter by whether returned_at is set)
router.get('/', (req, res) => {
  try {
    const { returned } = req.query;
    let loans;
    if (returned === 'true') {
      loans = db.prepare('SELECT * FROM loans WHERE returned_at IS NOT NULL').all();
    } else if (returned === 'false') {
      loans = db.prepare('SELECT * FROM loans WHERE returned_at IS NULL').all();
    } else {
      loans = db.prepare('SELECT * FROM loans').all();
    }
    res.json(loans);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /loans/:id
// Return a single loan including book info. 404 if not found.
router.get('/:id', (req, res) => {
  try {
    const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(req.params.id);
    if (!loan) {
      return res.status(404).json({ error: 'Loan not found' });
    }
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(loan.book_id);
    loan.book = book;
    res.json(loan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /loans
// Check out a book. Body: { book_id, borrower_name }
// 404 if book not found.
// 409 if the book is already on active loan (returned_at IS NULL).
// Respond 201 with the created loan.
router.post('/', (req, res) => {
  try {
    const { book_id, borrower_name } = req.body;
    if (book_id === undefined || !borrower_name) {
      return res.status(400).json({ error: 'book_id and borrower_name are required' });
    }
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(book_id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    const activeLoan = db.prepare('SELECT * FROM loans WHERE book_id = ? AND returned_at IS NULL').get(book_id);
    if (activeLoan) {
      return res.status(409).json({ error: 'Book is already on active loan' });
    }
    const result = db.prepare('INSERT INTO loans (book_id, borrower_name) VALUES (?, ?)').run(book_id, borrower_name);
    const newLoan = db.prepare('SELECT * FROM loans WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newLoan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH /loans/:id/return
// Mark a loan as returned (set returned_at = today).
// 404 if loan not found. 409 if already returned.
// Respond 200 with the updated loan.
router.patch('/:id/return', (req, res) => {
  try {
    const { id } = req.params;
    const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(id);
    if (!loan) {
      return res.status(404).json({ error: 'Loan not found' });
    }
    if (loan.returned_at) {
      return res.status(409).json({ error: 'Book already returned' });
    }
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const today = `${year}-${month}-${day}`;

    db.prepare('UPDATE loans SET returned_at = ? WHERE id = ?').run(today, id);
    const updatedLoan = db.prepare('SELECT * FROM loans WHERE id = ?').get(id);
    res.json(updatedLoan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
