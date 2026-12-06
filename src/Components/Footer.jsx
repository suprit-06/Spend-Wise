import React from "react";

const Footer = () => {
  return (
    <footer className="sw-footer">
      <span>SPENDWISE · YOUR FINANCES, IN FOCUS</span>

      <span>
        © {new Date().getFullYear()} SpendWise
      </span>

      <span>Private by design · Local storage</span>
    </footer>
  );
};

export default Footer;