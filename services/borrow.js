const User = require('../models/User');
const Book = require('../models/Book');
const BorrowRecord = require('../models/BorrowRecord');
const BorrowDetail = require('../models/BorrowDetail');
const Fine = require('../models/Fine');

const MAX_BORROW = 3;
const BORROW_DAYS = 7;

const generateBorrowCode = async () => {
   const now = new Date();

   const year = now.getFullYear();
   const month = String(now.getMonth() + 1).padStart(2, '0');

   const prefix = `BR${year}${month}`;

   // Tìm record trong tháng
   const startOfMonth = new Date(year, now.getMonth(), 1);
   const endOfMonth = new Date(year, now.getMonth() + 1, 1);

   const records = await BorrowRecord.find({
      borrow_date: {
         $gte: startOfMonth,
         $lt: endOfMonth
      }
   }).sort({ createdAt: -1 });

   let nextNumber = 1;

   if (records.length > 0) {
      const lastCode = records[0].code; // ví dụ BR202606-005
      const lastNumber = parseInt(lastCode.split('-')[1]);
      nextNumber = lastNumber + 1;
   }

   const sequence = String(nextNumber).padStart(3, '0');

   return `${prefix}-${sequence}`;
};

exports.borrowBooks = async ({ keyword, books }) => {
   // 1. Tìm user
   const user = await User.findOne({
      $or: [
         { name: keyword },
         { email: keyword },
         { phone: keyword }
      ]
   });

   if (!user) throw new Error('User không tồn tại');

   // 2. Check status
   if (user.status === 'blocked') {
      throw new Error('User đang bị block');
   }

   // 3. Check fine
   const records = await BorrowRecord.find({ user_id: user._id });
   const recordIds = records.map(r => r._id);

   const details = await BorrowDetail.find({
      borrow_id: { $in: recordIds }
   });
   const detailIds = details.map(d => d._id);

   const unpaidFine = await Fine.findOne({
      borrow_details_id: { $in: detailIds },
      status: false
   });

   if (unpaidFine) {
      throw new Error('User còn nợ tiền phạt');
   }

   // 4. Check số lượng đang mượn
   const activeRecords = await BorrowRecord.find({
      user_id: user._id,
      status: 'Borrowing'
   });

   let currentBorrowing = 0;

   for (let record of activeRecords) {
      const count = await BorrowDetail.countDocuments({
         borrow_id: record._id,
         book_return_date_details: null
      });
      currentBorrowing += count;
   }

   const newRequestCount = books.length;

   if (currentBorrowing + newRequestCount > MAX_BORROW) {
      throw new Error(
         `Chỉ được mượn tối đa ${MAX_BORROW} cuốn (hiện đang mượn ${currentBorrowing + newRequestCount})`
      );
   }

   // 4.5 CHỐNG TRÙNG SÁCH
   // Lấy tất cả BorrowDetail chưa trả của user
   const activeRecordIds = activeRecords.map(r => r._id);

   const activeDetails = await BorrowDetail.find({
      borrow_id: { $in: activeRecordIds },
      book_return_date_details: null
   });

   const borrowedBookIds = activeDetails.map(d => d.book_id.toString());

   // Kiểm tra trùng
   for (let item of books) {
      if (borrowedBookIds.includes(item.book_id.toString())) {
         throw new Error('Bạn đã mượn sách này rồi, không thể mượn lại');
      }
   }

   // 5. Check tồn kho
   for (let item of books) {
      const book = await Book.findById(item.book_id);

      if (!book) {
         throw new Error(`Sách không tồn tại: ${item.book_id}`);
      }

      if (book.quantity <= 0) {
         throw new Error(`Sách ${book.title} đã hết`);
      }
   }

   // 6. Tạo BorrowRecord
   const code = await generateBorrowCode();

   const borrowRecord = await BorrowRecord.create({
      user_id: user._id,
      code: code,
      borrow_date: new Date(),
      due_date: new Date(Date.now() + BORROW_DAYS * 24 * 60 * 60 * 1000),
      quantity: newRequestCount,
      total_quantity: newRequestCount,
      status: 'Borrowing'
   });

   // 7. Tạo BorrowDetail + update stock
   const borrowDetails = [];

   for (let item of books) {
      const book = await Book.findById(item.book_id);

      // trừ kho
      book.available_quantity -= 1;
      await book.save();

      const detail = await BorrowDetail.create({
         borrow_id: borrowRecord._id,
         book_id: book._id
      });

      borrowDetails.push(detail);
   }

   return {
      borrowRecord,
      borrowDetails
   };
};

module.exports = { generateBorrowCode };