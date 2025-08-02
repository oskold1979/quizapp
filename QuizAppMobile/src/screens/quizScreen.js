// src/screens/QuizScreen.js
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Button,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from "react-native";
import quizApi from "../api/quizApi";
import styles from "./quiz.Screen.styles";

// Регулярное выражение для поиска шаблона {слово:перевод}
const HINT_REGEX = /\{([^}]+?):([^}]+?)\}/g;

const QuizScreen = ({ navigation }) => {
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [showCorrectAnswer, setShowCorrectAnswer] = useState(false);

  const [showRussianHint, setShowRussianHint] = useState(false);
  const [showBriefHint, setShowBriefHint] = useState(false);

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const response = await quizApi.get("/questions/quiz-ticket");
        const formattedQuestions = response.data.map((q) => ({
          id: q.id,
          questionTextIt: q.question_text_it,
          questionTextRu: q.question_text_ru,
          answers: ["V", "F"],
          correctAnswer: q.is_correct_answer_true ? "V" : "F",
          explanationIt: q.explanation_text_it,
          explanationRu: q.explanation_text_ru,
          imageUrl: q.image_url,
        }));
        setQuestions(formattedQuestions);
        setLoading(false);
      } catch (err) {
        console.error(
          "Ошибка загрузки вопросов:",
          err.response ? err.response.data : err.message
        );
        setError("Не удалось загрузить вопросы. Пожалуйста, попробуйте позже.");
        setLoading(false);
      }
    };

    fetchQuestions();
  }, []);

  const handleAnswer = (answerText) => {
    if (selectedAnswer !== null) return;

    setShowRussianHint(false);
    setShowBriefHint(false);

    setSelectedAnswer(answerText);
    setShowCorrectAnswer(true);

    const currentQuestion = questions[currentQuestionIndex];
    if (currentQuestion && answerText === currentQuestion.correctAnswer) {
      setScore((prevScore) => prevScore + 1);
    }

    setTimeout(() => {
      setSelectedAnswer(null);
      setShowCorrectAnswer(false);
      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex((prevIndex) => prevIndex + 1);
      } else {
        setQuizFinished(true);
      }
    }, 2000);
  };

  const restartQuiz = () => {
    navigation.replace("Home");
  };

  // <-- ИЗМЕНЕННАЯ ФУНКЦИЯ: Рендеринг текста вопроса с учетом подсказок
  const renderQuestionText = useCallback(
    (questionObj) => {
      // Если активирована полная русская подсказка, показываем только русский текст
      if (showRussianHint) {
        // <-- ИЗМЕНЕНО: Применяем styles.questionTextFullHint к русскому тексту
        return (
          <Text style={styles.questionTextFullHint}>
            {questionObj.questionTextRu}
          </Text>
        );
      }

      let parts = [];
      let lastIndex = 0;
      let match;

      const italianText = questionObj.questionTextIt;
      HINT_REGEX.lastIndex = 0; // Сбрасываем lastIndex перед использованием regex в цикле

      while ((match = HINT_REGEX.exec(italianText)) !== null) {
        const originalWord = match[1];
        const translation = match[2];
        const startIndex = match.index;
        const endIndex = HINT_REGEX.lastIndex;

        if (startIndex > lastIndex) {
          parts.push(
            <Text key={`text-${lastIndex}`} style={styles.questionTextNormal}>
              {italianText.substring(lastIndex, startIndex)}
            </Text>
          );
        }

        if (showBriefHint) {
          parts.push(
            <Text key={`hint-${startIndex}`} style={styles.questionTextNormal}>
              <Text style={styles.boldText}>{originalWord}</Text>
              <Text> ({translation})</Text>
            </Text>
          );
        } else {
          parts.push(
            <Text key={`plain-${startIndex}`} style={styles.questionTextNormal}>
              {originalWord}
            </Text>
          );
        }
        lastIndex = endIndex;
      }

      if (lastIndex < italianText.length) {
        parts.push(
          <Text key={`text-${lastIndex}`} style={styles.questionTextNormal}>
            {italianText.substring(lastIndex)}
          </Text>
        );
      }

      // Корневой контейнер для частей итальянского текста с подсказками
      return <Text style={styles.questionTextContainer}>{parts}</Text>;
    },
    [showRussianHint, showBriefHint]
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text style={styles.loadingText}>Загрузка вопросов...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={[styles.loadingText, { color: "red" }]}>{error}</Text>
        <Button
          title="Вернуться на главный экран"
          onPress={() => navigation.replace("Home")}
        />
      </View>
    );
  }

  if (quizFinished) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Викторина завершена!</Text>
        <Text style={styles.scoreText}>
          Ваш результат: {score} из {questions.length}
        </Text>
        <Button
          title="Вернуться на главный экран"
          onPress={() => navigation.replace("Home")}
          style={styles.button}
        />
        <Button
          title="Пройти еще раз"
          onPress={restartQuiz}
          style={styles.button}
        />
      </View>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  if (!currentQuestion) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Нет вопросов для отображения.</Text>
        <Button
          title="Вернуться на главный экран"
          onPress={() => navigation.replace("Home")}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 3. Счетчик правильных ответов в верхний правый угол */}
      <View style={styles.headerContainer}>
        <Text style={styles.title}>
          Вопрос {currentQuestionIndex + 1} из {questions.length}
        </Text>
        <Text style={styles.scoreCounter}>Счет: {score}</Text>
        {/*" "*/}
        {/* <-- ИЗМЕНЕНИЕ: Новый стиль для счетчика */}
      </View>

      <View style={styles.questionBox}>
        {renderQuestionText(currentQuestion)}
      </View>

      {/* 1. Кнопки ответа: круглые, рядом, с V/F */}
      <View style={styles.answerButtonsContainer}>
        {currentQuestion.answers.map((answer, index) => {
          const isCorrect = currentQuestion.correctAnswer === answer;
          const isSelected = selectedAnswer === answer;
          const showFeedback = selectedAnswer !== null;

          // Определяем базовый стиль кнопки
          let buttonStyle = [styles.answerCircleButton];
          let textStyle = [styles.answerCircleButtonText];

          if (answer === "V") {
            buttonStyle.push(styles.trueButton); // Зеленый контур, белый фон
            textStyle.push(styles.trueButtonText); // Зеленый текст
          } else {
            // answer === "F"
            buttonStyle.push(styles.falseButton); // Красный контур, белый фон
            textStyle.push(styles.falseButtonText); // Красный текст
          }

          // Обработка состояния выбранного и правильного/неправильного ответа
          if (showFeedback) {
            if (isCorrect && isSelected) {
              buttonStyle.push(styles.correctAnswerFeedback); // Зеленый фон, если правильно и выбрано
              textStyle.push(styles.correctAnswerFeedbackText); // Белый текст
            } else if (!isCorrect && isSelected) {
              buttonStyle.push(styles.wrongAnswerFeedback); // Красный фон, если неправильно и выбрано
              textStyle.push(styles.wrongAnswerFeedbackText); // Белый текст
            } else if (isCorrect && !isSelected) {
              // Если показан фидбек, и это правильный ответ, но не был выбран, подсвечиваем его
              buttonStyle.push(styles.correctAnswerFeedbackOutline); // Зеленый контур
              textStyle.push(
                isCorrect ? styles.trueButtonText : styles.falseButtonText
              ); // Оригинальный цвет текста
            }
          }

          return (
            <TouchableOpacity
              key={index}
              style={buttonStyle}
              onPress={() => handleAnswer(answer)}
              disabled={selectedAnswer !== null}
            >
              <Text style={textStyle}>{answer}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 2. Кнопки подсказок перенесены вниз */}
      <View style={styles.hintButtonsContainer}>
        <TouchableOpacity
          onPressIn={() => {
            setShowRussianHint(true);
            setShowBriefHint(false);
          }}
          onPressOut={() => setShowRussianHint(false)}
          style={styles.fullHintButton}
        >
          <Text style={styles.fullHintButtonText}>Полная подсказка</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPressIn={() => {
            setShowBriefHint(true);
            setShowRussianHint(false);
          }}
          onPressOut={() => setShowBriefHint(false)}
          style={styles.briefHintButton}
        >
          <Text style={styles.briefHintButtonText}>Краткая подсказка</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default QuizScreen;
