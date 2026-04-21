const express = require('express');
const router = express.Router();
const returnService = require('../services/return');

router.post('/return-books', async (req, res) => {
   try {
      const result = await returnService.returnBooks(req.body);

      res.json(result);
   } catch (err) {
      res.status(400).json({
         message: err.message
      });
   }
});

module.exports = router;