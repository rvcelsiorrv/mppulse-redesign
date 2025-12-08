import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import { Home } from "./pages/Home/Home";
import Login from "./pages/Home/Admin/Login";
import React, { useState, useEffect } from "react";
import { ContentProvider } from "./context/ContentContext";
import "./index.css";

function AppLanding() {
  const [isAdmin, setIsAdmin] = useState(null);

  useEffect(() => {
    const storedAdmin = localStorage.getItem("isAdmin");
    setIsAdmin(storedAdmin === "true");
  }, []);

  if (isAdmin === null) return null;

  return (
    <div className="landing-root">
    <ContentProvider isAdmin={isAdmin}>
        <Routes>
          <Route path="/" element={<Layout isAdmin={isAdmin} />}>
            <Route index element={<Home isAdmin={isAdmin} />} />
          </Route>
          <Route path="gfgfgfgfgfgffgfgfg" element={<Login />} />
        </Routes>
    </ContentProvider>
    </div>
  );
}

export default AppLanding;
