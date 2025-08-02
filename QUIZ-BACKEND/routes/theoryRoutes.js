const express = require("express");
const router = express.Router();
const pool = require("../config/db"); // Импортируем пул базы данных

// Маршрут для получения всех тем
router.get("/topics", async (req, res) => {
  try {
    const result = await pool.query(`
            SELECT
                id,
                name_it,
                name_ru
            FROM topics
            ORDER BY name_it;
        `);
    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Ошибка при получении тем:", error);
    res.status(500).json({
      message: "Ошибка сервера при получении тем.",
      error: error.message,
    });
  }
});

// Маршрут для получения всех теоретических материалов (с опциональной фильтрацией по теме)
router.get("/", async (req, res) => {
  const { topic_id } = req.query; // Можно добавить фильтрацию по ID темы

  let queryText = `
        SELECT
            tm.id,
            tm.title_it,
            tm.title_ru,
            tm.content_it,
            tm.content_ru,
            t.name_it AS topic_name_it,
            t.name_ru AS topic_name_ru
        FROM theoretical_materials tm
        JOIN topics t ON tm.topic_id = t.id
    `;
  const queryParams = [];

  if (topic_id) {
    queryText += ` WHERE tm.topic_id = $1`;
    queryParams.push(topic_id);
  }
  queryText += ` ORDER BY tm.title_it;`;

  try {
    const result = await pool.query(queryText, queryParams);
    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Ошибка при получении теоретических материалов:", error);
    res.status(500).json({
      message: "Ошибка сервера при получении теоретических материалов.",
      error: error.message,
    });
  }
});

// Маршрут для получения конкретного теоретического материала по ID
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `
            SELECT
                tm.id,
                tm.title_it,
                tm.title_ru,
                tm.content_it,
                tm.content_ru,
                t.name_it AS topic_name_it,
                t.name_ru AS topic_name_ru
            FROM theoretical_materials tm
            JOIN topics t ON tm.topic_id = t.id
            WHERE tm.id = $1;
        `,
      [id]
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json({ message: "Теоретический материал не найден." });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error(
      "Ошибка при получении теоретического материала по ID:",
      error
    );
    res.status(500).json({
      message: "Ошибка сервера при получении теоретического материала.",
      error: error.message,
    });
  }
});

module.exports = router; // Экспортируем роутер
