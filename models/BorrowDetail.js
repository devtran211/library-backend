var mongoose = require('mongoose');

var BorrowDetailSchema = mongoose.Schema(
   {
      borrow_id: {
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'borrow_records'
      },
      book_id: {
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'books'
      },
      book_return_date_details: {
         type: Date,
         required: false
      },
      book_condition: {
         type: String,
         enum: ['Trả muộn', 'Hỏng sách', 'Mất sách'],
         //default: 'Chưa trả'
      }
   }
);

var BorrowDetailModel = mongoose.model('borrow_details', BorrowDetailSchema);

module.exports = BorrowDetailModel;