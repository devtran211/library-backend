const Reservation = require('../models/Reservation');
const ReservationDetail = require('../models/ReservationDetail');
const BorrowRecord = require('../models/BorrowRecord');
const BorrowDetail = require('../models/BorrowDetail');
const Book = require('../models/Book'); 
const Counter = require('../models/Counter');

const generateReservationCode = async () => {

   const now = new Date();

   const year = now.getFullYear();
   const month = String(now.getMonth() + 1).padStart(2, '0');

   const prefix = `RS${year}${month}`;

   // key theo tháng (để reset mỗi tháng)
   const key = `reservation_${year}_${month}`;

   // 🔥 Atomic update (KHÔNG BAO GIỜ TRÙNG)
   const counter = await Counter.findOneAndUpdate(
      { key },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
   );

   const sequence = String(counter.seq).padStart(3, '0');

   return `${prefix}-${sequence}`;
};

// Helper: tạo expire time (2h)
const getExpireTime = () => {
   return new Date(Date.now() + 2 * 60 * 60 * 1000);
};

const MAX_BOOKS = 3;
const BORROW_DAYS = 7;

// 1. CREATE RESERVATION (USER)
exports.createReservation = async ({ user_id, books }) => {

   const MAX_BOOKS = 3;

   // =====================================================
   // 🔥 1. VALIDATE INPUT
   // =====================================================
   if (!books || books.length === 0) {
      throw new Error('Danh sách sách không được rỗng');
   }

   // ❌ Check trùng trong request
   const seen = new Set();
   for (let item of books) {
      const id = item.book_id.toString();

      if (seen.has(id)) {
         throw new Error('Danh sách sách bị trùng');
      }

      seen.add(id);
   }

   // =====================================================
   // 🔥 2. LẤY RESERVATION PENDING
   // =====================================================
   const reservations = await Reservation.find({
      user_id,
      status: 'pending'
   }).select('_id');

   const reservationIds = reservations.map(r => r._id);

   let currentTotal = 0;
   let existingBookIds = new Set();

   if (reservationIds.length > 0) {

      const existingDetails = await ReservationDetail.find({
         reservation_id: { $in: reservationIds }
      });

      // 👉 Tổng số sách đã đặt
      currentTotal = existingDetails.reduce(
         (sum, item) => sum + item.quantity,
         0
      );

      // 👉 Danh sách book đã đặt
      existingBookIds = new Set(
         existingDetails.map(item => item.book_id.toString())
      );
   }

   // =====================================================
   // 🔥 3. CHECK TRÙNG GIỮA CÁC RESERVATION
   // =====================================================
   for (let item of books) {
      const bookId = item.book_id.toString();
      if (existingBookIds.has(bookId)) {
         throw new Error(`Bạn đã đặt sách ${item.title} trước đó, không thể đặt lại`);
      }
   }

   // =====================================================
   // 🔥 4. CHECK LIMIT 3 CUỐN
   // =====================================================
   const newTotal = books.reduce(
      (sum, item) => sum + item.quantity,
      0
   );

   if (currentTotal + newTotal > MAX_BOOKS) {
      throw new Error(
         `Bạn chỉ được đặt tối đa ${MAX_BOOKS} cuốn. Hiện tại đã đặt ${currentTotal}, không thể đặt thêm ${newTotal}`
      );
   }

   // =====================================================
   // 🔥 5. CHECK TỒN KHO
   // =====================================================
   for (let item of books) {
      const book = await Book.findById(item.book_id);

      if (!book) throw new Error('Sách không tồn tại');

      if (book.available_quantity < item.quantity) {
         throw new Error(`Sách ${book.name} không đủ số lượng`);
      }
   }

   // =====================================================
   // 🟢 6. TẠO RESERVATION
   // =====================================================

   const code = await generateReservationCode();

   const reservation = await Reservation.create({
      user_id,
      code: code,
      // expire_at: new Date(Date.now() + 2 * 60 * 60 * 1000)
      expire_at: new Date(Date.now() + 60 * 1000)
   });

   // =====================================================
   // 🔵 7. TẠO RESERVATION DETAILS
   // =====================================================
   const details = books.map(item => ({
      reservation_id: reservation._id,
      book_id: item.book_id,
      quantity: item.quantity
   }));

   await ReservationDetail.insertMany(details);

   // =====================================================
   // 🟡 8. LOCK SÁCH
   // =====================================================
   for (let item of books) {
      await Book.findByIdAndUpdate(item.book_id, {
         $inc: {
            available_quantity: -item.quantity,
            reserved_quantity: +item.quantity
         }
      });
   }

   return reservation;
};

// 2. GET RESERVATIONS (ADMIN)
exports.getReservations = async (filter = {}) => {

   const reservations = await Reservation.find(filter)
      .populate('user_id', 'name email phone')
      .lean();

   // attach details
   for (let r of reservations) {
      r.details = await ReservationDetail.find({
         reservation_id: r._id
      }).populate('book_id', 'name');
   }

   return reservations;
};

// 3. CONFIRM RESERVATION (ADMIN)
exports.confirmReservation = async (reservation_id) => {

   const reservation = await Reservation.findById(reservation_id);

   if (!reservation) throw new Error('Reservation không tồn tại');

   if (reservation.status !== 'pending') {
      throw new Error('Reservation không hợp lệ');
   }

   // Check hết hạn
   if (reservation.expire_at < new Date()) {
      reservation.status = 'expired';
      await reservation.save();
      throw new Error('Reservation đã hết hạn');
   }

   // 1. Lấy details TRƯỚC
   const details = await ReservationDetail.find({
      reservation_id
   });

   if (!details.length) {
      throw new Error('Reservation không có sách');
   }

   // 2. TÍNH quantity & total_quantity
   const quantity = details.reduce((sum, item) => sum + item.quantity, 0);

   const total_quantity = quantity;

   // 3. Tạo borrow record (đã có quantity)
   const borrowCode = reservation.code.replace(/^RS/, 'BR');

   const borrowRecord = await BorrowRecord.create({
      user_id: reservation.user_id,
      code: borrowCode,
      borrow_date: new Date(),
      due_date: new Date(Date.now() + BORROW_DAYS * 24 * 60 * 60 * 1000),
      quantity,
      total_quantity,
      status: 'Borrowing',
   });

   // 4. Copy sang borrow details
   const borrowDetails = details.map(item => ({
      borrow_id: borrowRecord._id,
      book_id: item.book_id,
      quantity: item.quantity
   }));

   await BorrowDetail.insertMany(borrowDetails);

   // 5. Update reservation
   reservation.status = 'confirmed';
   await reservation.save();

   return borrowRecord;
};

// 4. EXPIRE RESERVATIONS (CRON)
exports.expireReservations = async () => {

   const now = new Date();

   // 1. Lấy danh sách hết hạn
   const expiredReservations = await Reservation.find({
      status: 'pending',
      expire_at: { $lt: now }
   });

   for (let reservation of expiredReservations) {

      if (reservation.status !== 'pending') continue;

      // 2. Lấy details
      const details = await ReservationDetail.find({
         reservation_id: reservation._id
      });

      // 3. Trả lại sách
      for (let item of details) {
         await Book.findByIdAndUpdate(item.book_id, {
            $inc: {
               available_quantity: +item.quantity,
            }
         });
      }

      // 4. Update status
      reservation.status = 'expired';
      await reservation.save();
   }

   return expiredReservations.length;
};

// 5. CANCEL RESERVATION (USER)
exports.cancelReservation = async (reservation_id) => {

   const reservation = await Reservation.findById(reservation_id);

   if (!reservation) throw new Error('Không tồn tại');

   if (reservation.status !== 'pending') {
      throw new Error('Không thể hủy');
   }

   const details = await ReservationDetail.find({
      reservation_id
   });

   // trả lại sách
   for (let item of details) {
      await Book.findByIdAndUpdate(item.book_id, {
         $inc: {
            available_quantity: +item.quantity,
            // reserved_quantity: -item.quantity
         }
      });
   }

   reservation.status = 'cancelled';
   await reservation.save();

   return reservation;
};

// GET READERS RESERVATIONS
exports.getMyReservations = async (user_id) => {

   const reservations = await Reservation.find({
      user_id
   })
   .sort({ createdAt: -1 })
   .lean();

   for (let r of reservations) {

      const details = await ReservationDetail.find({
         reservation_id: r._id
      }).lean();

      // 👉 attach book info
      for (let d of details) {
         const book = await Book.findById(d.book_id)
            .select('title image_url')
            .lean();

         d.book = book;
      }

      r.details = details;
   }

   return reservations;
};