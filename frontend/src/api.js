export const rs = n => '₹' + Number(n).toLocaleString('en-IN');
export const label = s => s?.replaceAll('_', ' ');

export async function api(url, { method = 'GET', body, headers } = {}) {
  const jwt = localStorage.getItem('jwt');
  const isFile = body instanceof FormData;
  const res = await fetch('/api' + url, {
    method,
    headers: { ...(!isFile && { 'Content-Type': 'application/json' }), ...(jwt && { Authorization: `Bearer ${jwt}` }), ...headers },
    body: isFile ? body : body && JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status}) at ${url}`);
  return data;
}