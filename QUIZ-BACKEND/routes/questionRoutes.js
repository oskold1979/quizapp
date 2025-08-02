const express = require("express");
const router = express.Router();
const pool = require("../config/db"); // Импортируем пул базы данных
// authenticateToken будет импортирован в server.js и применен к роутеру

// Маршрут для получения случайных 30 вопросов для билета
router.get("/quiz-ticket", async (req, res) => {
  try {
    // Мы хотим 30 случайных вопросов
    const result = await pool.query(`
            SELECT
                q.id,
                q.question_text_it,
                q.question_text_ru,
                q.image_url,
                q.is_correct_answer_true,
                t.name_it AS topic_name_it,
                t.name_ru AS topic_name_ru,
                qe.explanation_text_it,
                qe.explanation_text_ru
            FROM questions q
            JOIN topics t ON q.topic_id = t.id
            LEFT JOIN question_explanations qe ON q.question_explanation_id = qe.id
            ORDER BY RANDOM()
            LIMIT 30;
        `);

    // Если вопросов меньше 30, возвращаем сколько есть
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Вопросы не найдены." });
    }

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Ошибка при получении вопросов для билета:", error);
    res.status(500).json({
      message: "Ошибка сервера при получении вопросов.",
      error: error.message,
    });
  }
});

// Маршрут для получения всех вопросов (или по ID темы)
router.get("/", async (req, res) => {
  const { topic_id } = req.query; // Можно добавить фильтрацию по ID темы

  let queryText = `
        SELECT
            q.id,
            q.question_text_it,
            q.question_text_ru,
            q.image_url,
            q.is_correct_answer_true,
            t.name_it AS topic_name_it,
            t.name_ru AS topic_name_ru,
            qe.explanation_text_it,
            qe.explanation_text_ru
        FROM questions q
        JOIN topics t ON q.topic_id = t.id
        LEFT JOIN question_explanations qe ON q.question_explanation_id = qe.id
    `;
  const queryParams = [];

  if (topic_id) {
    queryText += ` WHERE q.topic_id = $1`;
    queryParams.push(topic_id);
  }

  try {
    const result = await pool.query(queryText, queryParams);
    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Ошибка при получении вопросов:", error);
    res.status(500).json({
      message: "Ошибка сервера при получении вопросов.",
      error: error.message,
    });
  }
});

// Маршрут для получения конкретного вопроса по ID
router.get("/:id", async (req, res) => {
  const { id } = req.params; // ID вопроса из URL

  try {
    const result = await pool.query(
      `
            SELECT
                q.id,
                q.question_text_it,
                q.question_text_ru,
                q.image_url,
                q.is_correct_answer_true,
                t.name_it AS topic_name_it,
                t.name_ru AS topic_name_ru,
                qe.explanation_text_it,
                qe.explanation_text_ru
            FROM questions q
            JOIN topics t ON q.topic_id = t.id
            LEFT JOIN question_explanations qe ON q.question_explanation_id = qe.id
            WHERE q.id = $1;
        `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Вопрос не найден." });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error("Ошибка при получении вопроса по ID:", error);
    res.status(500).json({
      message: "Ошибка сервера при получении вопроса.",
      error: error.message,
    });
  }
});

module.exports = router; // Экспортируем роутер
