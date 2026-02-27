import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FaChartLine, 
  FaCommentDots, 
  FaBrain, 
  FaSpinner, 
  FaCheckCircle, 
  FaExclamationTriangle,
  FaInfoCircle,
  FaHeartbeat,
  FaUserMd,
  FaClipboardList,
  FaSignInAlt, FaUserPlus, FaUser
} from "react-icons/fa";
import "../styles/Home.css";
import ChartComponent from "../components/ChartComponent";
import mentalHealthImage from "../assets/mental-health-2019924_1280.jpg";
import { useNavigate, useLocation } from "react-router-dom";

const Home = () => {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();

  const handleAnalyze = async () => {
    if (!text.trim()) {
      setError("Please enter some text for analysis.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("http://localhost:8000/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch prediction. Please check your API.");
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderPredictionResult = () => {
    if (!result) return null;

    return (
      <motion.div 
        className="result-box"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <h3>
          <FaCheckCircle style={{ color: result.result === "Anxiety" ? "#ef4444" : "#22c55e" }} />
          {" "}Analysis Result
        </h3>
        <div className="result-content">
          <p><strong>Input Text:</strong> {text}</p>
          <p><strong>Processed Text:</strong> {result.processed_text || "N/A"}</p>
          <p><strong>Prediction:</strong> 
            <span style={{ 
              color: result.result === "Anxiety" ? "#ef4444" : "#22c55e",
              fontWeight: "600",
              marginLeft: "0.5rem"
            }}>
              {result.result}
            </span>
          </p>
          <p><strong>Confidence:</strong> 
            <span style={{ 
              color: result.confidence > 0.7 ? "#22c55e" : result.confidence > 0.4 ? "#f59e0b" : "#ef4444",
              fontWeight: "600",
              marginLeft: "0.5rem"
            }}>
              {(result.confidence * 100).toFixed(2)}%
            </span>
          </p>
          {result.result === "Anxiety" && (
            <div className="recommendation-box">
              <h4><FaInfoCircle /> Recommendations</h4>
              <ul>
                <li>Consider consulting with a mental health professional</li>
                <li>Practice stress-reduction techniques</li>
                <li>Maintain a regular sleep schedule</li>
                <li>Engage in regular physical activity</li>
              </ul>
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  const renderContent = () => {
    switch (location.pathname) {
      case '/':
      case '/analysis':
        return (
          <motion.div 
            className="prediction"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="section-header">
              <h2><FaBrain /> Text Analysis for GAD</h2>
              <p className="section-description">
                Enter your text below to analyze potential anxiety indicators. Our AI model will process your text and provide insights.
              </p>
            </div>

            <div className="input-group">
              <textarea 
                placeholder="Enter your text here for anxiety analysis..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button 
                onClick={handleAnalyze} 
                disabled={loading}
                className={loading ? "loading" : ""}
              >
                {loading ? (
                  <>
                    <FaSpinner className="spinner" /> Analyzing...
                  </>
                ) : (
                  "Analyze Text"
                )}
              </button>
            </div>

            {error && (
              <motion.div 
                className="error"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <FaExclamationTriangle /> {error}
              </motion.div>
            )}

            {renderPredictionResult()}

            <div className="info-box">
              <h3><FaInfoCircle /> About GAD Analysis</h3>
              <p>
                Our AI model analyzes text for potential indicators of Generalized Anxiety Disorder (GAD).
                The analysis considers various linguistic patterns and emotional markers to provide insights
                into potential anxiety-related content.
              </p>
              <div className="info-grid">
                <div className="info-item">
                  <FaHeartbeat />
                  <h4>Early Detection</h4>
                  <p>Identify potential anxiety indicators early</p>
                </div>
                <div className="info-item">
                  <FaUserMd />
                  <h4>Professional Support</h4>
                  <p>Get recommendations for professional help</p>
                </div>
                <div className="info-item">
                  <FaClipboardList />
                  <h4>Self-Assessment</h4>
                  <p>Track your mental health patterns</p>
                </div>
              </div>
            </div>
          </motion.div>
        );
      case '/analytics':
        return (
          <motion.div 
            className="dashboard"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="section-header">
              <h2><FaChartLine /> Analytics Dashboard</h2>
              <p className="section-description">
                View trends and patterns in anxiety analysis results over time.
              </p>
            </div>
            <ChartComponent />
          </motion.div>
        );
      case '/resources':
        return (
          <motion.div 
            className="insights"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="section-header">
              <h2><FaCommentDots /> Mental Health Resources</h2>
              <p className="section-description">
                Learn more about anxiety disorders and find helpful resources.
              </p>
            </div>
            <div className="insights-content">
              <img src={mentalHealthImage} alt="Mental Health Awareness" className="image-box" />
              <div className="insights-text">
                <h3>Understanding Anxiety Disorders</h3>
                <div className="resource-section">
                  <h4>Key Facts</h4>
                  <ul>
                    <li>Over 284 million people suffer from anxiety disorders worldwide</li>
                    <li>Anxiety disorders are the most common mental health condition</li>
                    <li>Early detection and intervention can significantly improve outcomes</li>
                    <li>Regular mental health check-ups are as important as physical health check-ups</li>
                  </ul>
                </div>
                <div className="resource-section">
                  <h4>Common Symptoms</h4>
                  <ul>
                    <li>Excessive worry and fear</li>
                    <li>Restlessness and difficulty concentrating</li>
                    <li>Sleep problems and fatigue</li>
                    <li>Physical symptoms like rapid heartbeat</li>
                  </ul>
                </div>
                <div className="resource-section">
                  <h4>Treatment Options</h4>
                  <ul>
                    <li>Professional therapy and counseling</li>
                    <li>Medication (when prescribed by a doctor)</li>
                    <li>Lifestyle changes and stress management</li>
                    <li>Support groups and community resources</li>
                  </ul>
                </div>
                <p className="disclaimer">
                  Our AI-powered analysis tool helps identify potential anxiety indicators in text, 
                  providing an early warning system for mental health concerns. Remember, this tool 
                  is not a replacement for professional medical advice.
                </p>
              </div>
            </div>
          </motion.div>
        );
      default:
        return null; // Or a 404 component
    }
  };

  return (
    <div className="container">
      {/* Sidebar Navigation */}
      <motion.div 
        className="sidebar"
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <h2>GAD Predictor</h2>
        <button 
          className={location.pathname === '/' || location.pathname === '/analysis' ? "active" : ""}
          onClick={() => navigate('/')}
        >
          <FaBrain className="icon" /> Analysis
        </button>
        <button 
          className={location.pathname === '/analytics' ? "active" : ""}
          onClick={() => navigate('/analytics')}
        >
          <FaChartLine className="icon" /> Analytics
        </button>
        <button 
          className={location.pathname === '/resources' ? "active" : ""}
          onClick={() => navigate('/resources')}
        >
          <FaCommentDots className="icon" /> Resources
        </button>

        {/* New Navigation Links */}
        <div className="sidebar-bottom">
            <button 
                className={location.pathname === '/login' ? "active" : ""}
                onClick={() => navigate('/login')}
            >
                <FaSignInAlt className="icon" /> Login
            </button>
            <button 
                className={location.pathname === '/signup' ? "active" : ""}
                onClick={() => navigate('/signup')}
            >
                <FaUserPlus className="icon" /> Sign Up
            </button>
             <button 
                className={location.pathname === '/profile' ? "active" : ""}
                onClick={() => navigate('/profile')}
            >
                <FaUser className="icon" /> Profile
            </button>
        </div>

      </motion.div>

      {/* Main Content */}
      <motion.div 
        className="main-content"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <header>
          <h1>Generalized Anxiety Disorder Analysis</h1>
        </header>

        <AnimatePresence mode="wait">
          {renderContent()}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default Home;
