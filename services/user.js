const User = require("../models/User");
const bcrypt = require("bcryptjs");

// Librarians

exports.createLibrarian = async (data) => {
   const { name, email, phone, password } = data;

   // check trùng
   const existEmail = await User.findOne({ email });
   if (existEmail) throw new Error("Email đã tồn tại");

   if (phone) {
      const existPhone = await User.findOne({ phone });
      if (existPhone) throw new Error("Phone đã tồn tại");
   }

   const hashedPassword = await bcrypt.hash(password, 10);

   const librarian = new User({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "librarian"
   });

   return await librarian.save();
};

exports.getLibrarians = async () => {
   return await User.find({ role: "librarian" }).select("-password");
};

exports.updateUser = async (id, data) => {
   return await User.findByIdAndUpdate(id, data, { new: true }).select("-password");
};

exports.deleteUser = async (id) => {
   return await User.findByIdAndDelete(id);
};

// Readers

exports.getReaders = async () => {
   return await User.find({ role: "reader" }).select("-password");
};


