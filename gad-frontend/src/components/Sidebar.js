import React, { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import "./Sidebar.css";

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <motion.div
      className="sidebar"
      animate={{ width: isOpen ? "250px" : "80px" }}
      transition={{ duration: 0.3 }}
    >
      <button className="toggle-btn" onClick={() => setIsOpen(!isOpen)}>
        ☰
      </button>
      <nav>
        <Link to="/prediction">Prediction</Link>
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/resources">Resources</Link>
      </nav>
    </motion.div>
  );
};

export default Sidebar;
