// src/screens/RegisterScreen.js
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  Alert,
  ActivityIndicator,
} from "react-native";
import quizApi from "../api/quizApi"; // Импортируем наш API-клиент
import styles from "./register.Screen.styles";

const RegisterScreen = ({ navigation }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!username || !password) {
      Alert.alert("Ошибка", "Пожалуйста, введите имя пользователя и пароль.");
      return;
    }

    setLoading(true);
    try {
      const response = await quizApi.post("/auth/register", {
        username,
        password,
      });
      Alert.alert("Успех", response.data.message + "\nТеперь вы можете войти.");
      // После успешной регистрации, перенаправляем на экран входа
      navigation.navigate("Login");
    } catch (error) {
      console.error(
        "Ошибка регистрации:",
        error.response ? error.response.data : error.message
      );
      const errorMessage =
        error.response && error.response.data && error.response.data.message
          ? error.response.data.message
          : "Не удалось зарегистрироваться. Пожалуйста, попробуйте еще раз.";
      Alert.alert("Ошибка", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Регистрация</Text>
      <TextInput
        style={styles.input}
        placeholder="Имя пользователя"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Пароль"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <Button
        title={loading ? "Регистрация..." : "Зарегистрироваться"}
        onPress={handleRegister}
        disabled={loading}
      />
      {loading && (
        <ActivityIndicator
          style={styles.spinner}
          size="small"
          color="#0000ff"
        />
      )}
      <Button
        title="Уже есть аккаунт? Войти"
        onPress={() => navigation.navigate("Login")}
        color="gray"
      />
    </View>
  );
};

export default RegisterScreen;
