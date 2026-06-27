const express = require('express');
const db = require('../../db/database');

const router = express.Router();

// GET /books
// Return all books. Optional query param: ?author_id=<id>
router.get('/', (req, res) => {
  try {
    const { author_id } = req.query;
    let books;
    if (author_id) {
      books = db.prepare('SELECT * FROM books WHERE author_id = ?').all(author_id);
    } else {
      books = db.prepare('SELECT * FROM books').all();
    }
    for (const book of books) {
      book.author = db.prepare('SELECT * FROM authors WHERE id = ?').get(book.author_id);
    }
    res.json(books);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /books/:id
// Return a single book including its author info. 404 if not found.
router.get('/:id', (req, res) => {
  try {
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    const author = db.prepare('SELECT * FROM authors WHERE id = ?').get(book.author_id);
    book.author = author;
    res.json(book);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /books
// Create a new book. Body: { title, year?, author_id }
// Respond 201 with the created book. 404 if author_id does not exist.
router.post('/', (req, res) => {
  try {
    const { title, year, author_id } = req.body;
    if (!title || author_id === undefined) {
      return res.status(400).json({ error: 'Title and author_id are required' });
    }
    const author = db.prepare('SELECT * FROM authors WHERE id = ?').get(author_id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    const result = db.prepare('INSERT INTO books (title, year, author_id) VALUES (?, ?, ?)').run(
      title,
      year !== undefined ? year : null,
      author_id
    );
    const newBook = db.prepare('SELECT * FROM books WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newBook);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH /books/:id
// Update title, year, or author_id. Body: { title?, year?, author_id? }
// Respond 200 with the updated book. 404 if not found.
router.patch('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    const { title, year, author_id } = req.body;

    const updatedTitle = title !== undefined ? title : book.title;
    const updatedYear = year !== undefined ? year : book.year;
    const updatedAuthorId = author_id !== undefined ? author_id : book.author_id;

    if (author_id !== undefined) {
      const author = db.prepare('SELECT * FROM authors WHERE id = ?').get(author_id);
      if (!author) {
        return res.status(404).json({ error: 'Author not found' });
      }
    }

    db.prepare('UPDATE books SET title = ?, year = ?, author_id = ? WHERE id = ?').run(
      updatedTitle,
      updatedYear,
      updatedAuthorId,
      id
    );
    const updatedBook = db.prepare('SELECT * FROM books WHERE id = ?').get(id);
    res.json(updatedBook);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /books/:id
// Delete a book. 204 on success. 404 if not found.
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    db.prepare('DELETE FROM books WHERE id = ?').run(id);
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
