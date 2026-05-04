const express = require('express');
const router = express.Router();
const reservationService = require('../services/reservation');
const { authUser } = require('../middlewares/auth');

// 1. USER - CREATE RESERVATION
router.post('/create', async (req, res) => {
   try {
      const { user_id, books } = req.body;

      const result = await reservationService.createReservation({
         user_id,
         books
      });

      res.status(201).json({
         message: 'Đặt sách thành công',
         data: result
      });
   } catch (err) {
      res.status(400).json({ message: err.message });
   }
});

// 2. ADMIN - GET RESERVATIONS
router.get('/', async (req, res) => {
   try {
      const { status } = req.query;

      const filter = {};
      if (status) filter.status = status;

      const result = await reservationService.getReservations(filter);

      res.json({
         message: 'Lấy danh sách reservation thành công',
         data: result
      });
   } catch (err) {
      res.status(500).json({ message: err.message });
   }
});

// 3. ADMIN - CONFIRM RESERVATION
router.post('/:id/confirm', async (req, res) => {
   try {
      const { id } = req.params;

      const result = await reservationService.confirmReservation(id);

      res.json({
         message: 'Xác nhận mượn sách thành công',
         data: result
      });
   } catch (err) {
      res.status(400).json({ message: err.message });
   }
});

// 4. USER - CANCEL RESERVATION
router.post('/:id/cancel', async (req, res) => {
   try {
      const { id } = req.params;

      const result = await reservationService.cancelReservation(id);

      res.json({
         message: 'Huỷ đặt sách thành công',
         data: result
      });
   } catch (err) {
      res.status(400).json({ message: err.message });
   }
});

// 5. GET READERS RESERVATIONS
router.get('/my', authUser, async (req, res) => {
   try {
      const user_id = req.user._id;
      console.log("USER:", req.user);

      const result = await reservationService.getMyReservations(user_id);

      res.json({
         message: 'Lấy reservation thành công',
         data: result
      });
   } catch (err) {
      res.status(500).json({ message: err.message });
   }
});

module.exports = router;