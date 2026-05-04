const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
{
   user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'users',
      required: true,
      index: true
   },
   code: {
         type: String,
         unique: true
   },
   status: {
      type: String,
      enum: ['pending', 'confirmed', 'expired', 'cancelled'],
      default: 'pending',
      index: true
   },

   expire_at: {
      type: Date,
      required: true,
      index: true
   }
},
{
   timestamps: true
}
);

// Index tối ưu query expire
reservationSchema.index({ status: 1, expire_at: 1 });

module.exports = mongoose.model('reservations', reservationSchema);