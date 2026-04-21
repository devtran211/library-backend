var mongoose = require('mongoose');

var UserSchema = mongoose.Schema(
   {
      name: {
         type: String,
         required: true
      },
      email: {
        type: String,
        required: true,
        unique: true
      },
      phone: {
        type: String,
        unique: true,
        sparse: true // cho phép null nhưng không trùng khi có giá trị
      },
      password: {
        type: String,
        required: true
      },
      role: String,
      status: String,
      created_at: {
         type: Date,
         default: Date.now // Tự động lấy thời gian hiện tại
      }
   }
);

var UserModel = mongoose.model('users', UserSchema);

module.exports = UserModel;