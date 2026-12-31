window.SmartInventoryAPI = {
  baseUrl: (window.__ENV__ && window.__ENV__.API_BASE_URL) || '',
  token: null,
  async request(path, options = {}) {
    if (!this.baseUrl) return null;
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    const res = await fetch(`${this.baseUrl}${path}`, Object.assign({}, options, { headers }));
    const data = res.status === 204 ? null : await res.json();
    if (!res.ok) throw new Error((data && data.message) || `HTTP ${res.status}`);
    return data;
  }
};
