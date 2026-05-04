const express = require("express");
const router = express.Router();
const returnService = require("../services/return");

router.get("/borrow-records/search", async (req, res) => {
   try {
      const { keyword } = req.query;

      const result = await returnService.searchBorrowRecords(keyword);

      res.json({
         message: "Tìm thành công",
         data: result
      });
   } catch (error) {
      res.status(400).json({
         message: error.message
      });
   }
});

router.get("/borrow-records/details/:borrow_id", async (req, res) => {
  try {
    const { borrow_id } = req.params;

    const data = await returnService.getBorrowDetailsByBorrowId(borrow_id);

    res.json({
      message: "Lấy danh sách sách thành công",
      data
    });
  } catch (err) {
    res.status(400).json({
      message: err.message
    });
  }
});

router.post("/borrow-records/return-books", async (req, res) => {
   try {
      const result = await returnService.returnBooks(req.body);
      res.json(result);
   } catch (error) {
      res.status(400).json({
         message: error.message
      });
   }
});



module.exports = router;