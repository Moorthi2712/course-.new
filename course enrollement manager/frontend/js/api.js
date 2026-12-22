/* LearnSpace — API Client (Supports same-origin local & separate cloud backend URL) */

window.LearnSpaceAPI = (function () {
  const BASE = (window.LEARNSPACE_API_BASE || '').replace(/\/+$/, '');

  async function request(method, url, body) {
    const fullUrl = /^https?:\/\//i.test(url) ? url : `${BASE}${url}`;
    const opts = {
      method,
      credentials: BASE ? 'include' : 'same-origin',
      headers: {}
    };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(fullUrl, opts);
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = {};
    }
    if (!res.ok) {
      const err = new Error((data && data.error) || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  return {
    get: (url) => request('GET', url),
    post: (url, body) => request('POST', url, body),
    put: (url, body) => request('PUT', url, body),
    del: (url) => request('DELETE', url)
  };
})();
