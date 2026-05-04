const BorrowRecord = require("../models/BorrowRecord");
const BorrowDetail = require("../models/BorrowDetail");
const Book = require("../models/Book");
const Fine = require("../models/Fine");
const User = require("../models/User");

exports.searchBorrowRecords = async (keyword) => {
   if (!keyword) {
      throw new Error("Thiếu keyword");
   }

   keyword = keyword.trim();

   let borrowRecords = [];

   // Tìm user trước
   const user = await User.findOne({
      $or: [
         {name: { $regex: keyword, $options: "i" }},
         { email: keyword },
         { phone: keyword }
      ]
   });

   if (user) {
      borrowRecords = await BorrowRecord.find({
         user_id: user._id,
         status: "Borrowing"
      }).populate("user_id", "name email phone");
   } else {
      // 👉 Tìm theo code
      const record = await BorrowRecord.findOne({
         code: keyword
      }).populate("user_id", "name email phone");

      if (record && record.status === "Borrowing") {
         borrowRecords.push(record);
      }
   }

   if (!borrowRecords.length) {
      throw new Error("Không tìm thấy phiếu mượn hợp lệ");
   }

   return borrowRecords;
};

exports.getBorrowDetailsByBorrowId = async (borrow_id) => {
  // 1. Lấy BorrowRecord
  const borrow = await BorrowRecord.findById(borrow_id)
    .populate("user_id");

  if (!borrow) {
    throw new Error("Không tìm thấy phiếu mượn");
  }

  // 2. Lấy BorrowDetail
  const details = await BorrowDetail.find({
    borrow_id,
    book_return_date_details: null
  }).populate("book_id");

  if (!details.length) {
    throw new Error("Không có sách trong phiếu mượn");
  }

  // 3. Format lại data (rất quan trọng)
  const formattedBorrow = {
    _id: borrow._id,
    user: {
      _id: borrow.user_id?._id,
      name: borrow.user_id?.name,
      email: borrow.user_id?.email,
      phone: borrow.user_id?.phone
    },
    borrow_date: borrow.borrow_date,
    due_date: borrow.due_date,
    status: borrow.status,
    quantity: borrow.quantity
  };

  const formattedDetails = details.map((d) => ({
    _id: d._id,
    book: {
      _id: d.book_id?._id,
      title: d.book_id?.title
    },
    book_return_date_details: d.book_return_date_details,
    book_condition: d.book_condition
  }));

  // 4. Return chuẩn cho FE
  return {
    borrow: formattedBorrow,
    details: formattedDetails
  };
};

exports.returnBooks = async ({ borrow_id, returns }) => {

   // 1. Tìm BorrowRecord
   const record = await BorrowRecord.findById(borrow_id);

   if (!record) throw new Error("Không tìm thấy phiếu mượn");
   if (record.status !== "Borrowing") {
      throw new Error("Phiếu mượn không hợp lệ");
   }

   // 2. Lấy BorrowDetail
   const borrowDetails = await BorrowDetail.find({
      _id: { $in: returns.map(r => r.borrow_detail_id) },
      borrow_id: record._id
   });

   if (!borrowDetails.length) {
      throw new Error("Không tìm thấy sách cần trả");
   }

   // 3. Xử lý từng cuốn
   for (let item of returns) {
      const detail = borrowDetails.find(
         d => d._id.toString() === item.borrow_detail_id
      );

      if (!detail) continue;

      // cập nhật
      detail.book_return_date_details = new Date();
      detail.book_condition = item.condition;

      // validate
      if (item.fee < 0) {
         throw new Error("Fee không hợp lệ");
      }

      if (!["Paid", "Unpaid"].includes(item.fine_status)) {
         throw new Error("Trạng thái fine không hợp lệ");
      }

      const fineStatusBoolean = item.fine_status === "Paid";

      // auto late_days (vẫn giữ)
      const today = new Date();
      const due = new Date(record.due_date);

      const lateDays = Math.max(
         0,
         Math.ceil((today - due) / (1000 * 60 * 60 * 24))
      );

      // set fee
      let fineAmount = item.fee || 0;

      // reason
      let reason = [];

      if (lateDays > 0) {
         fineAmount *= item.fee;
         reason.push(`Late ${lateDays} days`);
      }

      if (item.condition === "damaged") {
         reason.push("Damaged");
      }

      if (item.condition === "lost") {
         reason.push("Lost");
      }  

      // update book + record
      if (item.condition !== "lost") {
         await Book.findByIdAndUpdate(detail.book_id, {
            $inc: { available_quantity: 1 }
         });

         record.quantity -= 1;
      }

      // tạo fine
      if (fineAmount > 0) {
         await Fine.create({
            borrow_details_id: detail._id,
            amount: fineAmount,
            status: fineStatusBoolean,
            reason: item.condition
         });
      }

      await detail.save();
   }

   // update status
   const hasLost = await BorrowDetail.findOne({
      borrow_id: record._id,
      book_condition: "lost"
   });

   if (hasLost) {
      record.status = "Insufficient payment (book lost)";
   } else if (record.quantity === 0) {
      record.status = "Returned";
   } else {
      record.status = "Borrowing";
   }

   await record.save();

   return { message: "Trả sách thành công" };
};