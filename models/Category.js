var mongoose = require('mongoose');

var CategorySchema = mongoose.Schema(
   {
      name: {
         type: String,
         required: true
      }
   }
);

var CategoryModel = mongoose.model('categories', CategorySchema);

module.exports = CategoryModel;