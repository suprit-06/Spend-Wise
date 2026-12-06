import React from "react";
import { NavLink } from "react-router-dom";

import {
  House,
  List,
  ChartNoAxesCombined,
  Wallet,
  Target,
  MessageCircle,
  UserRound,
} from "lucide-react";

import "./Navbar.css";

const Navbar = () => {

  const navItems = [
    {
      name: "Dashboard",
      path: "/home",
      icon: House,
    },
    {
      name: "Transactions",
      path: "/transactions",
      icon: List,
    },
    {
      name: "Analytics",
      path: "/analytics",
      icon: ChartNoAxesCombined,
    },
    {
      name: "Budget",
      path: "/budget",
      icon: Wallet,
    },
    {
      name: "Goals",
      path: "/goals",
      icon: Target,
    },
    {
      name: "Assistant",
      path: "/assistant",
      icon: MessageCircle,
    },
    {
      name: "Profile",
      path: "/profile",
      icon: UserRound,
    },
  ];

  return (
    <nav className="navbar">

      <div className="nav-container">

        {navItems.map(({ name, path, icon: Icon }) => (

          <NavLink
            key={name}
            to={path}
            end
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
            aria-label={name}
          >

            <Icon size={21} strokeWidth={1.7} />

            <span className="nav-tooltip">
              {name}
            </span>

          </NavLink>

        ))}

      </div>

    </nav>
  );
};

export default Navbar;