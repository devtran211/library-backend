const express = require("express");
const router = express.Router();
const userService = require("../services/user");

const { verifyToken } = require("../middlewares/auth");
const { checkRole } = require("../middlewares/role");

// 👉 ADMIN tạo librarian
router.post(
   "/create-librarian",
   verifyToken,
   checkRole(["admin"]),
   async (req, res) => {
      try {
         const result = await userService.createLibrarian(req.body);

         res.status(201).json({
            message: "Tạo librarian thành công",
            data: result
         });
      } catch (err) {
         res.status(400).json({ message: err.message });
      }
   }
);

router.get(
   "/librarians",
   verifyToken,
   checkRole(["admin"]),
   async (req, res) => {
      try {
         const data = await userService.getLibrarians();
         res.json({ data });
      } catch (err) {
         res.status(500).json({ message: err.message });
      }
   }
);

// UPDATE
router.put(
   "/edit-librarian/:id",
   verifyToken,
   checkRole(["admin"]),
   async (req, res) => {
      try {
         const data = await userService.updateUser(req.params.id, req.body);
         res.json({ message: "Cập nhật thành công", data });
      } catch (err) {
         res.status(400).json({ message: err.message });
      }
   }
);

// DELETE
router.delete(
   "/delete-librarian/:id",
   verifyToken,
   checkRole(["admin"]),
   async (req, res) => {
      try {
         await userService.deleteUser(req.params.id);
         res.json({ message: "Xoá thành công" });
      } catch (err) {
         res.status(400).json({ message: err.message });
      }
   }
);

// GET READERS
router.get(
   "/readers",
   verifyToken,
   checkRole(["admin", "librarian"]),
   async (req, res) => {
      try {
         const data = await userService.getReaders();
         res.json({ data });
      } catch (err) {
         res.status(500).json({ message: err.message });
      }
   }
);

router.put(
   "/edit-reader/:id",
   verifyToken,
   checkRole(["admin", "librarian"]),
   async (req, res) => {
      try {
         const data = await userService.updateUser(req.params.id, req.body);
         res.json({ data });
      } catch (err) {
         res.status(400).json({ message: err.message });
      }
   }
);

router.delete(
   "/delete-reader/:id",
   verifyToken,
   checkRole(["admin", "librarian"]),
   async (req, res) => {
      try {
         await userService.deleteUser(req.params.id);
         res.json({ message: "Xoá thành công" });
      } catch (err) {
         res.status(400).json({ message: err.message });
      }
   }
);

module.exports = router;