import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Auth } from "./auth";

export default function Login() {
  const [isAdmin, setIsAdmin] = useState(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async () => {
    const success = await Auth.login(password);
    if (success) {
      navigate("/");
      setTimeout(() => window.location.reload(), 100);
    } else {
      setError("Неверный пароль");
    }
  };
  const handleLogout = () => {
    // Сохраняем completedSteps перед очисткой
    const completedSteps = localStorage.getItem("completedSteps");

    // Очищаем весь localStorage
    localStorage.clear();

    // Восстанавливаем только completedSteps
    if (completedSteps) {
      localStorage.setItem("completedSteps", completedSteps);
    }

    setIsAdmin(false);
    navigate("/");
    setTimeout(() => {
      window.location.reload();
    }, 100);
  };

  useEffect(() => {
    const storedAdmin = localStorage.getItem("isAdmin");
    setIsAdmin(storedAdmin === "true");
  }, []);

  if (isAdmin === null) return null;

  return (
    <div className="flex flex-col items-center justify-center h-screen">
      <h1 className="text-2xl font-bold mb-4">
        {" "}
        {isAdmin === true ? "Админ выход" : "Админ вход"}
      </h1>
      {isAdmin === true ? (
        ""
      ) : (
        <input
          type="password"
          className="border p-2 rounded mb-3"
          placeholder="Введите пароль"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      )}
      {error && <p className="text-red-500 mb-2">{error}</p>}
      {isAdmin === false ? (
        <button
          onClick={handleLogin}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Войти
        </button>
      ) : (
        <button
          onClick={handleLogout}
          className="bg-red-600 text-white px-4 py-2 rounded"
        >
          Выйти
        </button>
      )}
    </div>
  );
}
