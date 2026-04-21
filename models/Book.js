var mongoose = require('mongoose');

var BookSchema = mongoose.Schema(
   {
      image_url: {
         type: String
      },
      title: {
         type: String,
         required: true
      },
      author: String,
      category_id: {
         type: mongoose.Schema.Types.ObjectId,
         ref: 'categories' 
      },
      publisher: String,
      publish_year: Number,
      price: {
         type: Number,
         required: true,
         default: 0.0
      },
      available_quantity: Number,
      shelf_location: String,
      created_at: {
         type: Date,
         default: Date.now
      }
   }
);

var BookModel = mongoose.model('books', BookSchema);

module.exports = BookModel;