const jwt = require("jsonwebtoken");

const JWT_SECRET = "your_secret_key";

exports.verifyToken = (req, res, next) => {
   const token = req.headers.authorization?.split(" ")[1];

   if (!token) {
      return res.status(401).json({ message: "Không có token" });
   }

   try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded; // { id, role }
      next();
   } catch (err) {
      return res.status(401).json({ message: "Token không hợp lệ" });
   }
};