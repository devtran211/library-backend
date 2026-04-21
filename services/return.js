const User = require('../models/User');
const BorrowRecord = require('../models/BorrowRecord');
const BorrowDetail = require('../models/BorrowDetail');
const Fine = require('../models/Fine');

const LATE_FEE_PER_DAY = 5000;
const DAMAGE_FEE = 20000;
const LOST_FEE = 50000;

exports.returnBooks = async ({ code, keyword, bookIds, conditions }) => {
   let record;

   // 1. Tìm theo code (ưu tiên)
   if (code) {
      record = await BorrowRecord.findOne({
         code: code,
         status: 'Borrowing'
      });
   }

   // 2. Nếu không có code → tìm theo user
   if (!record && keyword) {
      const user = await User.findOne({
         $or: [{ email: keyword }, { phone: keyword }]
      });

      if (!user) throw new Error('User not found');

      record = await BorrowRecord.findOne({
         user_id: user._id,
         status: 'Borrowing'
      });
   }

   if (!record) throw new Error('Borrow record not found');

   // 3. Lấy sách chưa trả
   let details = await BorrowDetail.find({
      borrow_id: record._id,
      book_return_date_details: null
   });

   if (!details.length) throw new Error('No books to return');

   // 4. Filter nếu trả từng cuốn
   if (bookIds && bookIds.length) {
      details = details.filter(d =>
         bookIds.includes(d.book_id.toString())
      );
   }

   const now = new Date();
   let totalReturned = 0;

   for (const detail of details) {
      let fineAmount = 0;
      let reason = [];

      const condition = conditions?.[detail.book_id] || 'good';

      // ⏱ Trễ hạn
      if (now > record.due_date) {
         const lateDays = Math.ceil(
            (now - record.due_date) / (1000 * 60 * 60 * 24)
         );

         const lateFee = lateDays * LATE_FEE_PER_DAY;
         fineAmount += lateFee;
         reason.push(`Late ${lateDays} days`);
      }

      // Hỏng
      if (condition === 'damaged') {
         fineAmount += DAMAGE_FEE;
         reason.push('Damaged book');
      }

      // Mất
      if (condition === 'lost') {
         fineAmount += LOST_FEE;
         reason.push('Lost book');
      }

      // Update detail
      detail.book_return_date_details = now;
      detail.book_condition = condition;
      await detail.save();

      // Tạo fine
      if (fineAmount > 0) {
         await Fine.create({
            borrow_details_id: detail._id,
            amount: fineAmount,
            reason: reason.join(', ')
         });
      }

      totalReturned++;
   }

   // 5. Update record
   record.quantity -= totalReturned;

   if (record.quantity <= 0) {
      record.quantity = 0;

      // Nếu có sách lost → đổi status đặc biệt
      const hasLost = details.some(
         d => conditions?.[d.book_id] === 'lost'
      );

      record.status = hasLost
         ? 'Insufficient payment (book lost)'
         : 'Returned';
   }

   await record.save();

   return {
      message: 'Return books successfully',
      code: record.code,
      returned: totalReturned,
      remaining: record.quantity
   };
};