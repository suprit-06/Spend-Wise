import React from "react";
import ClerkAuthPage from "../Components/Pages/ClerkAuthPage";
import { useClerkAccount } from "../clerkAccount";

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

function useSignedIn() {
  const account = useClerkAccount();
  return account ? Boolean(account.profile) : isAuthenticated();
}

function AuthPage({ register = false }) {
  const account = useClerkAccount();
  if (!account) return register ? <Register /> : <Login />;
  return <ClerkAuthPage key={register ? "register" : "login"} register={register} />;
}

// Protected pages

const ProtectedRoute = () => {
  return useSignedIn()
    ? <Outlet />
    : <Navigate to="/login" replace />;
};

// Public authentication pages

const PublicRoute = () => {
  return useSignedIn()
    ? <Navigate to="/home" replace />
    : <Outlet />;
};

const AppRoutes = () => {
  const signedIn = useSignedIn();
  return (
    <Routes>

      {/* Default entry point */}

      <Route
        path="/"
        element={
          <Navigate
            to={signedIn ? "/home" : "/login"}
            replace
          />
        }
      />

      {/* Public routes */}

      <Route element={<PublicRoute />}>

        <Route path="/login" element={<AuthPage />} />

        <Route path="/register" element={<AuthPage register />} />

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