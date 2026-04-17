export const request = async (endpoint, options = {}, token) => {
  const headers = { ...options.headers };
  // only set Content-Type to application/json if we aren't sending File (image)
  if (!(options.body instanceof File) && options.body) {
    headers["Content-Type"] = "application/json";
  }

  let url = `${import.meta.env.VITE_API_URL}${endpoint}`;
  if (options.queryParams) {
    const queryString = new URLSearchParams(options.queryParams).toString();
    url += `?${queryString}`;
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json();

    throw new Error(error.errorCode);
  }

  return response.json();
};
