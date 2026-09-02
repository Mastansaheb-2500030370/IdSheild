export const apiUrl = (path = '') => {
  const configured = import.meta.env.VITE_API_URL;
  let base;
  if (configured) {
    base = configured.startsWith('http') ? configured : `https://${configured}`;
  } else {
    base = window.location.hostname === 'localhost'
      ? 'http://127.0.0.1:8000'
      : '';
  }

  if (!path) return base;
  if (base) return `${base}${path}`;
  return path;
};
