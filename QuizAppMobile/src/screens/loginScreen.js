// src/screens/LoginScreen.js
import React, { useState, useContext } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import styles from "./login.Screen.styles";
import { AuthContext } from "../context/authContext";

const LoginScreen = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const navigation = useNavigation();
  const { signIn, isAuthenticating } = useContext(AuthContext); // <-- ИСПОЛЬЗУЕМ isAuthenticating

  const handleLogin = async () => {
    setErrorMessage("");

    if (!username || !password) {
      setErrorMessage("Пожалуйста, введите имя пользователя и пароль.");
      return;
    }

    const result = await signIn(username, password); // signIn сам управляет isAuthenticating

    if (result.success) {
      Alert.alert("Успех", "Вход успешно выполнен!");
      // Навигация произойдет автоматически через AuthNavigator
    } else {
      setErrorMessage(result.message || "Произошла ошибка при входе.");
    }
  };

  const handleRegisterPress = () => {
    navigation.navigate("Register");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Вход</Text>
      <TextInput
        style={styles.input}
        placeholder="Username"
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
      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}
      <Button
        title={isAuthenticating ? <ActivityIndicator color="#fff" /> : "Войти"} // <-- ИСПОЛЬЗУЕМ isAuthenticating ЗДЕСЬ
        onPress={handleLogin}
        disabled={isAuthenticating} // <-- ИСПОЛЬЗУЕМ isAuthenticating ЗДЕСЬ
        color="#007bff"
      />
      <Text style={styles.registerText}>
        У вас нет аккаунта?{" "}
        <TouchableOpacity onPress={handleRegisterPress}>
          <Text style={styles.registerLink}>Зарегистрироваться</Text>
        </TouchableOpacity>
      </Text>
    </View>
  );
};

export default LoginScreen;
