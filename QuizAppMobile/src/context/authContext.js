// src/context/AuthContext.js
import React, { createContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import quizApi from "../api/quizApi";
import * as Application from "expo-application"; // <--- НОВЫЙ ИМПОРТ

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [userToken, setUserToken] = useState(null); // Это будет наш Access Token
  const [isLoading, setIsLoading] = useState(true);
  const [username, setUsername] = useState(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [deviceUid, setDeviceUid] = useState(null); // <--- НОВОЕ СОСТОЯНИЕ ДЛЯ DEVICE UID

  // Обновлённая функция signIn для отправки deviceUid и сохранения refreshToken
  const signIn = async (usernameInput, password) => {
    console.log("AuthContext: signIn вызван");
    setIsAuthenticating(true);
    console.log("AuthContext: setIsAuthenticating(true)");
    try {
      // Убедимся, что deviceUid уже получен. Если нет, это может быть проблемой.
      if (!deviceUid) {
        console.error("AuthContext: deviceUid не доступен для входа.");
        setIsAuthenticating(false);
        return {
          success: false,
          message:
            "Ошибка: ID устройства не определен. Пожалуйста, перезапустите приложение.",
        };
      }

      const response = await quizApi.post("/auth/login", {
        username: usernameInput,
        password,
        deviceUid: deviceUid, // <--- ОТПРАВЛЯЕМ deviceUid НА СЕРВЕР
      });

      // Сервер теперь должен возвращать accessToken И refreshToken
      const { accessToken, refreshToken, user } = response.data;

      console.log("AuthContext: Ответ API при логине:", response.data);
      console.log(
        "AuthContext: Полученный Access Token:",
        accessToken ? "есть" : "нет"
      );
      console.log(
        "AuthContext: Полученный Refresh Token:",
        refreshToken ? "есть" : "нет"
      );

      await AsyncStorage.setItem("userToken", accessToken); // Сохраняем Access Token
      await AsyncStorage.setItem("refreshToken", refreshToken); // <--- СОХРАНЯЕМ REFRESH TOKEN
      await AsyncStorage.setItem("username", user.username);

      setUserToken(accessToken);
      setUsername(user.username);
      quizApi.setAuthToken(accessToken); // Устанавливаем Access Token для Axios

      console.log(
        "AuthContext: Токены и имя пользователя успешно установлены."
      );

      return { success: true };
    } catch (error) {
      console.error(
        "AuthContext: Ошибка входа:",
        error.response ? error.response.data : error.message
      );
      // Добавим более специфичную обработку ошибок с бэкенда
      let errorMessage =
        error.response?.data?.message || "Неизвестная ошибка при входе.";
      if (
        error.response?.status === 403 &&
        errorMessage.includes("другом устройстве")
      ) {
        errorMessage = "Этот аккаунт уже используется на другом устройстве.";
      } else if (error.response?.status === 401) {
        errorMessage = "Неверное имя пользователя или пароль.";
      }
      return {
        success: false,
        message: errorMessage,
      };
    } finally {
      setIsAuthenticating(false);
      console.log("AuthContext: setIsAuthenticating(false)");
    }
  };

  // Обновлённая функция signOut для удаления обоих токенов
  const signOut = async () => {
    console.log("AuthContext: signOut вызван");
    setIsAuthenticating(true);
    console.log("AuthContext: setIsAuthenticating(true)");
    try {
      await AsyncStorage.removeItem("userToken"); // Удаляем Access Token
      await AsyncStorage.removeItem("refreshToken"); // <--- УДАЛЯЕМ REFRESH TOKEN
      await AsyncStorage.removeItem("username");
      setUserToken(null);
      setUsername(null);
      quizApi.setAuthToken(null); // Очищаем токен в Axios
      console.log("AuthContext: Токены и имя пользователя удалены.");
    } catch (error) {
      console.error("AuthContext: Ошибка выхода:", error);
    } finally {
      setIsAuthenticating(false);
      console.log("AuthContext: setIsAuthenticating(false)");
    }
  };

  // Обновлённый useEffect для инициализации deviceUid и загрузки токенов
  useEffect(() => {
    const initAuth = async () => {
      // Переименовали для ясности
      console.log("AuthContext: initAuth вызван");
      try {
        // 1. Получаем или генерируем deviceUid
        let currentDeviceUid = await AsyncStorage.getItem("deviceUid");
        if (!currentDeviceUid) {
          currentDeviceUid = Application.installationId; // Получаем уникальный ID установки
          if (currentDeviceUid) {
            await AsyncStorage.setItem("deviceUid", currentDeviceUid);
            console.log(
              "AuthContext: Новый deviceUid сгенерирован и сохранен:",
              currentDeviceUid
            );
          } else {
            console.warn(
              "AuthContext: Не удалось получить installationId. Возможно, приложение запущено в неподдерживаемой среде."
            );
          }
        } else {
          console.log(
            "AuthContext: Найден существующий deviceUid:",
            currentDeviceUid
          );
        }
        setDeviceUid(currentDeviceUid); // Устанавливаем в состояние

        // 2. Загружаем токены (только Access Token на старте)
        const token = await AsyncStorage.getItem("userToken");
        const storedUsername = await AsyncStorage.getItem("username");
        const storedRefreshToken = await AsyncStorage.getItem("refreshToken"); // <--- Загружаем Refresh Token

        if (token && storedRefreshToken) {
          // Проверяем наличие обоих токенов для валидного состояния
          setUserToken(token);
          setUsername(storedUsername || "Загруженный пользователь");
          quizApi.setAuthToken(token); // Устанавливаем Access Token для Axios
          console.log("AuthContext: Токены найдены при запуске.");
        } else {
          console.log(
            "AuthContext: Токены не найдены или неполны при запуске. Очистка."
          );
          // Если токены отсутствуют или неполны, считаем пользователя неавторизованным
          await AsyncStorage.removeItem("userToken");
          await AsyncStorage.removeItem("username");
          await AsyncStorage.removeItem("refreshToken"); // Гарантируем очистку
          setUserToken(null);
          setUsername(null);
        }
      } catch (error) {
        console.error(
          "AuthContext: Ошибка при инициализации аутентификации:",
          error
        );
        // В случае ошибки, очищаем все токены
        await AsyncStorage.removeItem("userToken");
        await AsyncStorage.removeItem("username");
        await AsyncStorage.removeItem("refreshToken");
        setUserToken(null);
        setUsername(null);
      } finally {
        setIsLoading(false);
        console.log("AuthContext: setIsLoading(false)");
      }
    };

    initAuth();
  }, []);

  useEffect(() => {
    console.log(
      `AuthContext State Update: userToken: ${
        userToken ? "есть" : "нет"
      }, isLoading: ${isLoading}, isAuthenticating: ${isAuthenticating}, deviceUid: ${
        deviceUid ? "есть" : "нет"
      }` // Добавили deviceUid в лог
    );
  }, [userToken, isLoading, isAuthenticating, deviceUid]); // Добавили deviceUid в зависимости

  const authContextValue = {
    userToken,
    username,
    isLoading,
    isAuthenticating,
    signIn,
    signOut,
    deviceUid, // <--- ДОБАВЛЯЕМ deviceUid В КОНТЕКСТ
  };

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
};
