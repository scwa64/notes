const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../auth');

const router = express.Router();

router.post('/', authenticateToken, (req, res) => {
  const { title, content } = req.body;
  const userId = req.user.id;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  db.run('INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)', 
    [userId, title, content || ''], 
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error creating note' });
      }

      db.get('SELECT * FROM notes WHERE id = ?', [this.lastID], (err, note) => {
        if (err) {
          return res.status(500).json({ error: 'Error retrieving created note' });
        }
        res.status(201).json(note);
      });
    }
  );
});

router.get('/', authenticateToken, (req, res) => {
  const userId = req.user.id;

  db.all('SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC', [userId], (err, notes) => {
    if (err) {
      return res.status(500).json({ error: 'Error retrieving notes' });
    }
    res.json(notes);
  });
});

router.get('/:id', authenticateToken, (req, res) => {
  const noteId = req.params.id;
  const userId = req.user.id;

  db.get('SELECT * FROM notes WHERE id = ? AND user_id = ?', [noteId, userId], (err, note) => {
    if (err) {
      return res.status(500).json({ error: 'Error retrieving note' });
    }

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    res.json(note);
  });
});

router.put('/:id', authenticateToken, (req, res) => {
  const noteId = req.params.id;
  const userId = req.user.id;
  const { title, content } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  db.run(
    'UPDATE notes SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
    [title, content || '', noteId, userId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error updating note' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Note not found' });
      }

      db.get('SELECT * FROM notes WHERE id = ?', [noteId], (err, note) => {
        if (err) {
          return res.status(500).json({ error: 'Error retrieving updated note' });
        }
        res.json(note);
      });
    }
  );
});

router.delete('/:id', authenticateToken, (req, res) => {
  const noteId = req.params.id;
  const userId = req.user.id;

  db.run('DELETE FROM notes WHERE id = ? AND user_id = ?', [noteId, userId], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Error deleting note' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }

    res.json({ message: 'Note deleted successfully' });
  });
});

module.exports = router;
