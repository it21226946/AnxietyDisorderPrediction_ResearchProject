import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // The backend expects form-urlencoded data for OAuth2PasswordRequestForm
    const formDataBody = new URLSearchParams();
    formDataBody.append('username', formData.username);
    formDataBody.append('password', formData.password);

    try {
      const response = await fetch('http://localhost:8000/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formDataBody,
      });

      if (!response.ok) {
        const errorData = await response.json(); // Assuming backend sends JSON on error
        throw new Error(errorData.detail || 'Login failed');
      }

      const data = await response.json();
      const token = data.access_token;

      // Store the token (e.g., in local storage)
      localStorage.setItem('access_token', token);

      console.log('Login successful, token stored!', token);
      navigate('/profile'); // Redirect to profile page or home page

    } catch (err) {
      setError(err.message);
      console.error('Login Error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      className="page-container login-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <h2>Login</h2>
      <div className="form-card">
         {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="username">Username:</label>
            <input 
              type="text" 
              id="username" 
              name="username" 
              value={formData.username} 
              onChange={handleChange} 
              required 
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password:</label>
            <input 
              type="password" 
              id="password" 
              name="password" 
              value={formData.password} 
              onChange={handleChange} 
              required 
              className="form-input"
            />
          </div>
          <button type="submit" className="form-button" disabled={loading}>
             {loading ? 'Logging In...' : 'Login'}
          </button>
        </form>
      </div>
    </motion.div>
  );
};

export default Login; 