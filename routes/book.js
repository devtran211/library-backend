const express = require('express');
const router = express.Router();
const Book = require('../models/Book'); 

// SEARCH BOOK
router.get('/search', async (req, res) => {
   try {
      const { keyword } = req.query;

      // Nếu không có keyword → trả toàn bộ (hoặc rỗng tùy bạn)
      if (!keyword || keyword.trim() === '') {
         return res.json([]);
      }

      // Regex search (không phân biệt hoa thường)
      const books = await Book.find({
         $or: [
            { title: { $regex: keyword, $options: 'i' } },
            { author: { $regex: keyword, $options: 'i' } }
         ]
      });

      res.json({
         total: books.length,
         data: books
      });

   } catch (err) {
      res.status(500).json({
         message: err.message
      });
   }
});

// CREATE BOOK
router.post('/create', async (req, res) => {
   try {
      const {
         title,
         author,
         category_id,
         publisher,
         publish_year,
         available_quantity,
         shelf_location,
         image_url
      } = req.body;

      if (!title) {
         return res.status(400).json({ message: 'Title is required' });
      }

      const newBook = new Book({
         title,
         author,
         category_id,
         publisher,
         publish_year,
         available_quantity,
         shelf_location,
         image_url // ✅ thêm ảnh
      });

      const saved = await newBook.save();

      res.status(201).json({
         message: 'Create book success',
         data: saved
      });

   } catch (err) {
      res.status(500).json({ message: err.message });
   }
});

// GET ALL BOOKS
router.get('/', async (req, res) => {
   try {
      const books = await Book.find()
         .populate('category_id'); // join category

      res.json({
         count: books.length,
         data: books
      });

   } catch (err) {
      res.status(500).json({ message: err.message });
   }
});

// GET BOOK BY ID
router.get('/:id', async (req, res) => {
   try {
      const book = await Book.findById(req.params.id)
         .populate('category_id');

      if (!book) {
         return res.status(404).json({ message: 'Book not found' });
      }

      res.json(book);

   } catch (err) {
      res.status(500).json({ message: err.message });
   }
});

// UPDATE BOOK
router.put('/update/:id', async (req, res) => {
   try {
      const updated = await Book.findByIdAndUpdate(
         req.params.id,
         req.body, // có thể chứa image_url
         { new: true, runValidators: true }
      );

      if (!updated) {
         return res.status(404).json({ message: 'Book not found' });
      }

      res.json({
         message: 'Update success',
         data: updated
      });

   } catch (err) {
      res.status(500).json({ message: err.message });
   }
});

// DELETE BOOK
router.delete('/delete/:id', async (req, res) => {
   try {
      const deleted = await Book.findByIdAndDelete(req.params.id);

      if (!deleted) {
         return res.status(404).json({ message: 'Book not found' });
      }

      res.json({
         message: 'Delete success',
         data: deleted
      });

   } catch (err) {
      res.status(500).json({ message: err.message });
   }
});

router.patch('/:id/image', async (req, res) => {
   try {
      const { image_url } = req.body;

      if (!image_url) {
         return res.status(400).json({ message: 'Image URL is required' });
      }

      const updated = await Book.findByIdAndUpdate(
         req.params.id,
         { image_url },
         { new: true, runValidators: true }
      );

      if (!updated) {
         return res.status(404).json({ message: 'Book not found' });
      }

      res.json({
         message: 'Update image success',
         data: updated
      });

   } catch (err) {
      res.status(500).json({ message: err.message });
   }
});

module.exports = router;