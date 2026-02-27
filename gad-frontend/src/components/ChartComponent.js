import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar, Doughnut, Pie } from 'react-chartjs-2';
import { motion } from 'framer-motion';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const ChartComponent = () => {
  // Sample data - replace with real data from your API
  const lineData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Anxiety Cases',
        data: [65, 59, 80, 81, 56, 55],
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Non-Anxiety Cases',
        data: [28, 48, 40, 19, 86, 27],
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.4,
      },
    ],
  };

  const barData = {
    labels: ['High', 'Medium', 'Low'],
    datasets: [
      {
        label: 'Anxiety Levels',
        data: [12, 19, 3],
        backgroundColor: [
          'rgba(239, 68, 68, 0.8)',
          'rgba(245, 158, 11, 0.8)',
          'rgba(34, 197, 94, 0.8)',
        ],
      },
    ],
  };

  const doughnutData = {
    labels: ['Anxiety', 'Non-Anxiety'],
    datasets: [
      {
        data: [65, 35],
        backgroundColor: [
          'rgba(239, 68, 68, 0.8)',
          'rgba(34, 197, 94, 0.8)',
        ],
        borderWidth: 0,
      },
    ],
  };

  const distributionData = {
    labels: ['High Anxiety', 'Moderate Anxiety', 'Low Anxiety', 'No Anxiety'],
    datasets: [
      {
        data: [30, 25, 25, 20],
        backgroundColor: [
          '#ef4444',
          '#f59e0b',
          '#22c55e',
          '#4f46e5',
        ],
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Anxiety Analysis Trends',
      },
    },
    animation: {
      duration: 2000,
      easing: 'easeInOutQuart',
    },
  };

  return (
    <div className="charts-container">
      <div className="charts-grid">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="chart-card" data-chart-type="trend-line"
        >
          <h3>Trend Analysis</h3>
          <Line data={lineData} options={options} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="chart-card" data-chart-type="anxiety-levels-bar"
        >
          <h3>Anxiety Levels Distribution</h3>
          <Bar data={barData} options={options} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="chart-card" data-chart-type="overall-doughnut"
        >
          <h3>Overall Distribution</h3>
          <Doughnut data={doughnutData} options={options} />
        </motion.div>
      </div>
    </div>
  );
};

export default ChartComponent;
