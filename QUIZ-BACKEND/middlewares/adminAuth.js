//middlewares/adminAuth.js

const pool = require("../config/db");

// Функция, которая проверяет, является ли пользователь администратором
// Использует поле 'role' из БД (предполагаем, что оно добавлено)
const isAdmin = async (userId) => {
  try {
    // <--- ИЗМЕНЕНО: Запрашиваем колонку 'role'
    const userResult = await pool.query(
      "SELECT role FROM users WHERE id = $1",
      [userId]
    );
    // Проверяем, существует ли пользователь и его роль 'admin'
    return userResult.rows[0] && userResult.rows[0].role === "admin";
  } catch (error) {
    console.error("Ошибка при проверке прав администратора:", error);
    return false;
  }
};

const adminAuth = async (req, res, next) => {
  // req.user.id доступен из authenticateToken middleware
  if (!req.user || !req.user.id) {
    return res
      .status(403)
      .json({ message: "Доступ запрещен. Требуется аутентификация." });
  }

  const userId = req.user.id;

  const isUserAdmin = await isAdmin(userId);

  if (isUserAdmin) {
    next(); // Пользователь администратор, продолжаем
  } else {
    res.status(403).json({
      message:
        "Доступ запрещен. Только администраторы могут выполнять это действие.",
    });
  }
};

module.exports = adminAuth;
