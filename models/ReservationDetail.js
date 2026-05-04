// models/reservationDetail.model.js
const mongoose = require('mongoose');

const reservationDetailSchema = new mongoose.Schema(
{
   reservation_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'reservations',
      required: true,
      index: true
   },

   book_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'books',
      required: true
   },

   quantity: {
      type: Number,
      required: true,
      min: 1
   }
},
{
   timestamps: true
}
);

module.exports = mongoose.model('reservation_details', reservationDetailSchema);