//routes/adminRoutes.js

const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const adminAuth = require("../middlewares/adminAuth"); // Импортируем наш middleware для админа

// Маршрут для активации/деактивации пользователя
// Доступен только администраторам
router.put("/users/:userId/toggle-active", adminAuth, async (req, res) => {
  const { userId } = req.params; // ID пользователя, которого нужно изменить
  const { isActive } = req.body; // Новое состояние (true/false)

  // Проверка входных данных
  if (typeof isActive !== "boolean") {
    return res.status(400).json({
      message: "Неверные данные: isActive должен быть булевым значением.",
    });
  }

  try {
    const result = await pool.query(
      "UPDATE users SET is_active = $1 WHERE id = $2 RETURNING id, username, is_active, role", // <--- ИЗМЕНЕНО: Возвращаем также role
      [isActive, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Пользователь не найден." });
    }

    res.status(200).json({
      message: `Статус пользователя ${result.rows[0].username} изменен на ${
        result.rows[0].is_active ? "активен" : "неактивен"
      }.`,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Ошибка при изменении статуса пользователя:", error);
    res.status(500).json({
      message: "Ошибка сервера при изменении статуса пользователя.",
      error: error.message,
    });
  }
});

// <--- ДОБАВЛЕНО: Маршрут для изменения роли пользователя (если ты добавил колонку 'role')
router.put("/users/:userId/role", adminAuth, async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;

  // Определи допустимые роли в твоей системе
  const allowedRoles = ["user", "admin"];
  if (!role || !allowedRoles.includes(role)) {
    return res.status(400).json({
      message: `Неверные данные: role должна быть одной из следующих: ${allowedRoles.join(
        ", "
      )}.`,
    });
  }

  try {
    const result = await pool.query(
      "UPDATE users SET role = $1 WHERE id = $2 RETURNING id, username, role, is_active", // <--- ИЗМЕНЕНО: Возвращаем также is_active
      [role, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Пользователь не найден." });
    }

    res.status(200).json({
      message: `Роль пользователя ${result.rows[0].username} изменена на '${result.rows[0].role}'.`,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Ошибка при изменении роли пользователя:", error);
    res.status(500).json({
      message: "Ошибка сервера при изменении роли пользователя.",
      error: error.message,
    });
  }
});

// Маршрут для получения списка всех пользователей (для админ-панели)
router.get("/users", adminAuth, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, username, is_active, role FROM users ORDER BY id;" // <--- ИЗМЕНЕНО: Выбираем также role
    );
    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Ошибка при получении списка пользователей:", error);
    res.status(500).json({
      message: "Ошибка сервера при получении списка пользователей.",
      error: error.message,
    });
  }
});

router.put("/users/:userId/reset-device", adminAuth, async (req, res) => {
  const { userId } = req.params;

  try {
    const result = await pool.query(
      "UPDATE users SET refresh_token = NULL, device_uid = NULL, refresh_token_expires_at = NULL WHERE id = $1 RETURNING id, username, device_uid",
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Пользователь не найден." });
    }

    res.status(200).json({
      message: `Привязка устройства и токены пользователя ${result.rows[0].username} успешно сброшены.`,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Ошибка при сбросе привязки устройства:", error);
    res.status(500).json({
      message: "Ошибка сервера при сбросе привязки устройства.",
      error: error.message,
    });
  }
});

module.exports = router;
