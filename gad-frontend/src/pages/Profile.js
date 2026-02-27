import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
  const [profileData, setProfileData] = useState({
    username: '',
    email: '',
    full_name: '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const navigate = useNavigate();

  // Fetch profile data on component mount
  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('access_token');
      if (!token) {
        // If no token, redirect to login
        navigate('/login');
        return;
      }

      try {
        const response = await fetch('http://localhost:8000/profile', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          // If token is invalid or expired, redirect to login
          localStorage.removeItem('access_token'); // Clear invalid token
          navigate('/login');
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Failed to fetch profile');
        }

        const data = await response.json();
        setProfileData(data);

      } catch (err) {
        setError(err.message);
        console.error('Fetch Profile Error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]); // Dependency array includes navigate to avoid lint warnings

  const handleChange = (e) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    const token = localStorage.getItem('access_token');
    if (!token) {
      // Should not happen if useEffect works, but good safety check
      navigate('/login');
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
           username: profileData.username, // Include username, though backend may not update it
           email: profileData.email,
           full_name: profileData.full_name
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to update profile');
      }

      const data = await response.json();
      setProfileData(data); // Update state with potentially updated data from backend
      setSuccessMessage('Profile updated successfully!');
      console.log('Profile updated:', data);

    } catch (err) {
      setError(err.message);
      console.error('Update Profile Error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <motion.div 
        className="page-container profile-page"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <h2>Loading Profile...</h2>
        {/* Add a spinner or loading indicator here */}
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="page-container profile-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <h2>User Profile</h2>
      <div className="form-card">
        {error && <div className="error-message">{error}</div>}
        {successMessage && <div className="success-message">{successMessage}</div>}
        <form onSubmit={handleSubmit} className="profile-form">
          <div className="form-group">
            <label htmlFor="username">Username:</label>
            {/* Username is read-only */}
            <input 
              type="text" 
              id="username" 
              name="username" 
              value={profileData.username} 
              className="form-input"
              disabled // Make username field read-only
            />
          </div>
          <div className="form-group">
            <label htmlFor="full_name">Full Name:</label>
            <input 
              type="text" 
              id="full_name" 
              name="full_name" 
              value={profileData.full_name || ''} // Use empty string for null/undefined
              onChange={handleChange} 
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email:</label>
            <input 
              type="email" 
              id="email" 
              name="email" 
              value={profileData.email || ''} // Use empty string for null/undefined
              onChange={handleChange} 
              className="form-input"
            />
          </div>
          <button type="submit" className="form-button" disabled={submitting}>
            {submitting ? 'Updating...' : 'Update Profile'}
          </button>
        </form>
      </div>
    </motion.div>
  );
};

export default Profile; 