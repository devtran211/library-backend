var mongoose = require('mongoose');

var FineSchema = mongoose.Schema(
   {
      borrow_details_id: {
         type: mongoose.Schema.Types.ObjectId, 
         ref: 'borrow_details'
      },
      amount: Number,
      status: Boolean,
      reason: String,
      created_at: {
         type: Date,
         default: Date.now
      }
   }
);

var FineModel = mongoose.model('fines', FineSchema);

module.exports = FineModel;