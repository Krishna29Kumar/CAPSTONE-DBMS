import axios from 'axios';
export const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:4000/api'});
api.interceptors.request.use(c=>{const token=localStorage.getItem('vh_token');if(token)c.headers.Authorization=`Bearer ${token}`;return c});
api.interceptors.response.use(r=>r.data, e=>{if(e.response?.status===401){localStorage.removeItem('vh_token');localStorage.removeItem('vh_user')}return Promise.reject(e.response?.data||e)});
