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

exports.authUser = (req, res, next) => {
  const authHeader = req.headers.authorization;

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    console.log("DECODED:", decoded);

    req.user = {
      _id: decoded.id,   // ⚠️ đảm bảo map về _id
      role: decoded.role
    };

    next();
  } catch (err) {
    console.log("JWT ERROR:", err.message);
    return res.status(401).json({ message: "Unauthorized", error: err.message });
  }
};