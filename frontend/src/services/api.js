import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000, // 60 second timeout for LLM requests
});

// API functions
export const healthCheck = async () => {
  const response = await api.get('/health');
  return response.data;
};

export const getSchema = async () => {
  const response = await api.get('/schema');
  return response.data;
};

export const submitQuery = async (query, history = [], activeTable = null) => {
  const response = await api.post('/query', {
    query,
    history,
    active_table: activeTable,
  });
  return response.data;
};

export const uploadCsv = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post('/upload-csv', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getTables = async () => {
  const response = await api.get('/tables');
  return response.data;
};

export const getAutoAnalysis = async (tableName) => {
  const response = await api.get(`/auto-analyze/${encodeURIComponent(tableName)}`);
  return response.data;
};

export default api;
