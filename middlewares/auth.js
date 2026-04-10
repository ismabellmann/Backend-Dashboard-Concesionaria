const jwt = require("jsonwebtoken");

function authMiddleware(req, res, next) {
  console.log("cookies:", req.cookies);

  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ error: "No autorizado - token faltante" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Token inválido" });
  }
}

module.exports = authMiddleware;