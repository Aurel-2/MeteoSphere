const resolveApiUrl = (): string => {
  if (typeof window === 'undefined') {
    return 'http://localhost:8080/api';
  }

  const { origin, hostname, port } = window.location;
  const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
  const isAngularDevServer = isLocalhost && port !== '8080';

  return isAngularDevServer ? 'http://localhost:8080/api' : `${origin}/api`;
};

export const CONFIG = {
  API_URL: resolveApiUrl()
};
