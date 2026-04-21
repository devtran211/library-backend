const express = require('express');
const router = express.Router();
const authService = require('../services/auth');

// REGISTER
router.post('/register', async (req, res) => {
   try {
      const result = await authService.register(req.body);

      res.status(201).json({
         message: "Đăng ký thành công",
         data: result
      });
   } catch (err) {
      res.status(400).json({
         message: err.message
      });
   }
});

// LOGIN
router.post('/login', async (req, res) => {
   try {
      const result = await authService.login(req.body);

      res.status(200).json({
         message: "Đăng nhập thành công",
         data: result
      });
   } catch (err) {
      res.status(400).json({
         message: err.message
      });
   }
});

module.exports = router;