const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = "your_secret_key";

// Validate password
const validatePassword = (password) => {
   const regex = /^(?=.*[A-Z]).{8,}$/;
   return regex.test(password);
};

// REGISTER
exports.register = async (data) => {
   const { name, email, phone, password } = data;

   // Check password
   if (!validatePassword(password)) {
      throw new Error("Password phải >= 8 ký tự và có ít nhất 1 chữ hoa");
   }

   // Check email tồn tại
   const existEmail = await User.findOne({ email });
   if (existEmail) {
      throw new Error("Email đã tồn tại");
   }

   // Check phone tồn tại
   if (phone) {
      const existPhone = await User.findOne({ phone });
      if (existPhone) {
         throw new Error("Phone đã tồn tại");
      }
   }

   // Hash password
   const hashedPassword = await bcrypt.hash(password, 10);

   const newUser = new User({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "reader",
      status: "active"
   });

   return await newUser.save();
};

// LOGIN
exports.login = async (data) => {
   const { email, password } = data;

   const user = await User.findOne({ email });
   if (!user) {
      throw new Error("Email không tồn tại");
   }

   const isMatch = await bcrypt.compare(password, user.password);
   if (!isMatch) {
      throw new Error("Sai mật khẩu");
   }

   // Tạo token (2 giờ)
   const token = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: "2h" }
   );

   return {
      user,
      token
   };
};