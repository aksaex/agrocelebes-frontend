import axios from 'axios';

const apiUrl = import.meta.env.VITE_API_URL || '/api';

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const token = localStorage.getItem('token') || localStorage.getItem('token_agrocelebes');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await axios.post(`${apiUrl}/upload/bukti`, formData, {
    withCredentials: true,
    headers
  });
  return response.data.url;
}
