import React from "react";

import {
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import Shared from "../Components/Shared";

import Home from "../Components/Pages/Home";
import Analytics from "../Components/Pages/Analytics";
import Assistant from "../Components/Pages/Assistant";
import Budget from "../Components/Pages/Budget";
import Goals from "../Components/Pages/Goals";
import Login from "../Components/Pages/Login";
import Profile from "../Components/Pages/Profile";
import Register from "../Components/Pages/Register";
import Transaction from "../Components/Pages/Transaction";

import { isAuthenticated } from "../finance";

// Protected pages

const ProtectedRoute = () => {
  return isAuthenticated()
    ? <Outlet />
    : <Navigate to="/login" replace />;
};

// Public authentication pages

const PublicRoute = () => {
  return isAuthenticated()
    ? <Navigate to="/home" replace />
    : <Outlet />;
};

const AppRoutes = () => {
  return (
    <Routes>

      {/* Default entry point */}

      <Route
        path="/"
        element={
          <Navigate
            to={isAuthenticated() ? "/home" : "/login"}
            replace
          />
        }
      />

      {/* Public routes */}

      <Route element={<PublicRoute />}>

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

      </Route>

      {/* Protected routes */}

      <Route element={<ProtectedRoute />}>

        <Route element={<Shared />}>

          <Route path="/home" element={<Home />} />

          <Route
            path="/transactions"
            element={<Transaction />}
          />

          <Route
            path="/analytics"
            element={<Analytics />}
          />

          <Route path="/budget" element={<Budget />} />

          <Route path="/goals" element={<Goals />} />

          <Route
            path="/assistant"
            element={<Assistant />}
          />

          <Route path="/profile" element={<Profile />} />

          <Route
            path="/settings"
            element={<Navigate to="/profile?tab=settings" replace />}
          />

        </Route>

      </Route>

      {/* Invalid routes */}

      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
  );
};

export default AppRoutes;