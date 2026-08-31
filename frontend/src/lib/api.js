export const apiUrl = (path = '') => {
  const configured = import.meta.env.VITE_API_URL;
  const base = configured || (window.location.hostname === 'localhost'
    ? 'http://127.0.0.1:8000'
    : '');

  if (!path) return base;
  if (base) return `${base}${path}`;
  return path;
};
