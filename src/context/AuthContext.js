"use client";

import { createContext, useState, useEffect, useCallback, useContext } from "react";
import api from "@/lib/api";

const AuthContext = createContext(null);

function lerSessaoGuardada() {
  if (typeof window === "undefined") return { utilizador: null, autenticado: false };
  try {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("utilizador");
    if (token && savedUser) {
      return { utilizador: JSON.parse(savedUser), autenticado: true };
    }
  } catch (e) {
    localStorage.removeItem("token");
    localStorage.removeItem("utilizador");
  }
  return { utilizador: null, autenticado: false };
}

export function AuthProvider({ children }) {
  const [sessaoInicial] = useState(lerSessaoGuardada);
  const [utilizador, setUtilizador] = useState(sessaoInicial.utilizador);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(sessaoInicial.autenticado);
  // So verdadeiro depois de o perfil ser confirmado pela API. Evita que um
  // localStorage alterado (ou uma conta desactivada) liberte interfaces
  // protegidas apenas com base no que o browser guardou.
  const [sessaoValida, setSessaoValida] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setSessaoValida(false);
      setLoading(false);
      return;
    }

    var ativo = true;
    api.get("/auth/profile")
      .then(function (response) {
        if (!ativo) return;
        var user = response && response.utilizador ? response.utilizador : null;
        if (!user) {
          localStorage.removeItem("token");
          localStorage.removeItem("utilizador");
          setUtilizador(null);
          setIsAuthenticated(false);
          setSessaoValida(false);
          return;
        }
        setUtilizador(user);
        localStorage.setItem("utilizador", JSON.stringify(user));
        setSessaoValida(true);
      })
      .catch(function () {
        if (!ativo) return;
        // 401 ja e tratado em api.js (limpa a sessao e redireciona).
        setSessaoValida(false);
      })
      .finally(function () {
        if (ativo) setLoading(false);
      });

    return function () { ativo = false; };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const intervalo = setInterval(async () => {
      try {
        const response = await api.get("/auth/profile");
        const user = response && response.utilizador ? response.utilizador : null;
        if (user) {
          setUtilizador(user);
          localStorage.setItem("utilizador", JSON.stringify(user));
        }
      } catch (e) {
        // 401 é tratado no api.js (remove token e redireciona)
      }
    }, 60000);
    return () => clearInterval(intervalo);
  }, [isAuthenticated]);

  const login = useCallback(async (email, password) => {
    const response = await api.post("/auth/login", { email, password });
    localStorage.setItem("token", response.token);
    localStorage.setItem("utilizador", JSON.stringify(response.utilizador));
    setUtilizador(response.utilizador);
    setIsAuthenticated(true);
    setSessaoValida(true);
    return response;
  }, []);

  // Acesso exclusivo do painel da plataforma. Usa o endpoint proprio, que so
  // aceita contas super_admin; um administrador de organizacao nunca entra aqui.
  const loginPlataforma = useCallback(async (email, password) => {
    const response = await api.post("/api/plataforma/login", { email, password });
    localStorage.setItem("token", response.token);
    localStorage.setItem("utilizador", JSON.stringify(response.utilizador));
    setUtilizador(response.utilizador);
    setIsAuthenticated(true);
    setSessaoValida(true);
    return response;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("utilizador");
    setUtilizador(null);
    setIsAuthenticated(false);
    setSessaoValida(false);
  }, []);

  const updateUser = useCallback((user) => {
    setUtilizador(user);
    localStorage.setItem("utilizador", JSON.stringify(user));
  }, []);

  const refreshUtilizador = useCallback(async () => {
    try {
      const response = await api.get("/auth/profile");
      const user = response && response.utilizador ? response.utilizador : null;
      if (user) {
        setUtilizador(user);
        localStorage.setItem("utilizador", JSON.stringify(user));
      }
      return user;
    } catch (e) {
      return null;
    }
  }, []);

  const hasPermission = useCallback((modulo, operacao) => {
    if (!utilizador) return false;
    const perfis = Array.isArray(utilizador.perfis) && utilizador.perfis.length > 0
      ? utilizador.perfis
      : (utilizador.perfil ? [utilizador.perfil] : []);

    for (const perfil of perfis) {
      if (!perfil) continue;
      if (perfil.nivel >= 4) return true;
      let permissoes = perfil.permissoes || {};
      if (typeof permissoes === "string") {
        try { permissoes = JSON.parse(permissoes); } catch (e) { permissoes = {}; }
      }
      if (permissoes[modulo] && permissoes[modulo].indexOf(operacao) !== -1) return true;
    }
    return false;
  }, [utilizador]);

  const isAdmin = useCallback(() => {
    if (!utilizador) return false;
    const perfis = Array.isArray(utilizador.perfis) && utilizador.perfis.length > 0
      ? utilizador.perfis
      : (utilizador.perfil ? [utilizador.perfil] : []);
    return perfis.some((p) => p && p.nivel >= 4);
  }, [utilizador]);

  const value = {
    utilizador,
    loading,
    isAuthenticated,
    sessaoValida,
    login,
    loginPlataforma,
    logout,
    updateUser,
    refreshUtilizador,
    hasPermission,
    isAdmin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  }
  return context;
}
