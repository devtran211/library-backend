const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const borrowService = require('../services/borrow');
const BorrowRecord = require('../models/BorrowRecord');
const BorrowDetail = require('../models/BorrowDetail');
const Book = require("../models/Book");
const Fine = require("../models/Fine");

// 1. Lấy tất cả BorrowRecord
router.get('/', async (req, res) => {
   try {
      const records = await BorrowRecord.find()
         .populate('user_id', 'name email phone')
         .sort({ borrow_date: -1 });

      res.json(records);
   } catch (err) {
      res.status(500).json({
         message: err.message
      });
   }
});

// 1.1. Chỉ lấy các record các status là Borrowing
router.get("/borrowing", async (req, res) => {
  try {
    const records = await BorrowRecord.find({
      status: "Borrowing"
    })
      .populate('user_id', 'name email phone')
      .sort({ borrow_date: -1 });

    res.json({records});
  } catch (err) {
      res.status(500).json({
      message: err.message
    });
  }
});

// 2. Lấy BorrowDetail theo BorrowRecord
router.get('/borrow-details/:id', async (req, res) => {
   try {
      const borrowId = req.params.id;

      // 1. Lấy BorrowDetail
      const details = await BorrowDetail.find({
         borrow_id: borrowId
      }).populate({
         path: 'book_id',
         select: 'title author image_url'
      });

      // 2. Lấy tất cả detailIds
      const detailIds = details.map(d => d._id);

      // 3. Lấy Fine
      const fines = await Fine.find({
         borrow_details_id: { $in: detailIds }
      });

      // 4. Map fine vào từng detail
      const result = details.map(detail => {
         const fine = fines.find(f =>
            f.borrow_details_id.toString() === detail._id.toString()
         );

         return {
            ...detail.toObject(),
            fine: fine || null
         };
      });

      res.json(result);

   } catch (err) {
      res.status(500).json({
         message: err.message
      });
   }
});

router.post('/create', async (req, res) => {
   try {
      const { keyword, books } = req.body;

      const result = await borrowService.borrowBooks({
         keyword,
         books
      });

      res.json({
         message: 'Mượn sách thành công',
         data: result
      });
   } catch (err) {
      res.status(400).json({
         message: err.message
      });
   }
});

router.delete('/delete/:id', async (req, res) => {
   try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
         return res.status(400).json({ message: 'ID không hợp lệ' });
      }

      // Tìm BorrowRecord
      const record = await BorrowRecord.findById(id);

      if (!record) {
         return res.status(404).json({ message: 'Không tìm thấy BorrowRecord' });
      }

      // 2. Rule 1: Không cho xóa nếu đã trả
      if (record.status === 'Returned') {
         return res.status(400).json({
            message: 'Không thể xóa phiếu đã trả'
         });
      }

      // 3. Rule 2: Không cho xóa nếu > 1 ngày
      const now = new Date();
      const borrowDate = new Date(record.borrow_date);

      const diffTime = now - borrowDate;
      const diffDays = diffTime / (1000 * 60 * 60 * 24);

      if (diffDays >= 1) {
         return res.status(400).json({
            message: 'Không thể xóa phiếu đã mượn quá 1 ngày'
         });
      }

      // 4. Lấy BorrowDetail
      const details = await BorrowDetail.find({
         borrow_id: id
      });

      // 5. Trả lại kho
      for (let detail of details) {
         const book = await Book.findById(detail.book_id);

         if (book) {
            book.available_quantity += 1;
            await book.save();
         }
      }

      // 6. Xóa BorrowDetail
      await BorrowDetail.deleteMany({ borrow_id: id });

      // 7. Xóa BorrowRecord
      await BorrowRecord.findByIdAndDelete(id);

      res.json({
         message: 'Xóa BorrowRecord thành công'
      });

   } catch (err) {
      res.status(500).json({
         message: err.message
      });
   }
});

module.exports = router;