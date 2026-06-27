const express = require('express');
const db = require('../../db/database');

const router = express.Router();

// GET /authors
// Return all authors.
router.get('/', (req, res) => {
  try {
    const authors = db.prepare('SELECT * FROM authors').all();
    res.json(authors);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /authors/:id
// Return a single author. 404 if not found.
router.get('/:id', (req, res) => {
  try {
    const author = db.prepare('SELECT * FROM authors WHERE id = ?').get(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    res.json(author);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /authors
// Create a new author. Body: { name, bio? }
// Respond 201 with the created author.
router.post('/', (req, res) => {
  try {
    const { name, bio } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    const result = db.prepare('INSERT INTO authors (name, bio) VALUES (?, ?)').run(name, bio !== undefined ? bio : null);
    const newAuthor = db.prepare('SELECT * FROM authors WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newAuthor);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH /authors/:id
// Update name and/or bio. Body: { name?, bio? }
// Respond 200 with the updated author. 404 if not found.
router.patch('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const author = db.prepare('SELECT * FROM authors WHERE id = ?').get(id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    const { name, bio } = req.body;

    const updatedName = name !== undefined ? name : author.name;
    const updatedBio = bio !== undefined ? bio : author.bio;

    db.prepare('UPDATE authors SET name = ?, bio = ? WHERE id = ?').run(updatedName, updatedBio, id);
    const updatedAuthor = db.prepare('SELECT * FROM authors WHERE id = ?').get(id);
    res.json(updatedAuthor);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /authors/:id
// Delete an author and their books (cascade). 204 on success. 404 if not found.
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const author = db.prepare('SELECT * FROM authors WHERE id = ?').get(id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    db.prepare('DELETE FROM authors WHERE id = ?').run(id);
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /authors/:id/books
// Return all books by this author. 404 if author not found.
router.get('/:id/books', (req, res) => {
  try {
    const { id } = req.params;
    const author = db.prepare('SELECT * FROM authors WHERE id = ?').get(id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    const books = db.prepare('SELECT * FROM books WHERE author_id = ?').all(id);
    res.json(books);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
