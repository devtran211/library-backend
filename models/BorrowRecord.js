var mongoose = require('mongoose');

var BorrowRecordSchema = mongoose.Schema(
   {
      user_id: {
         type: mongoose.Schema.Types.ObjectId, 
         ref: 'users'
      },
      code: {
         type: String,
         unique: true
      },
      borrow_date: {
         type: Date,
         required: true
      },
      due_date: {
         type: Date,
         required: true
      },
      quantity: Number,
      total_quantity: Number,
      status: {
         type: String,
         enum: ['Borrowing', 'Returned.', 'Insufficient payment (book lost)'],
         default: 'Borrowing'
      },
   }
);

var BorrowRecordModel = mongoose.model('borrow_records', BorrowRecordSchema);

module.exports = BorrowRecordModel;