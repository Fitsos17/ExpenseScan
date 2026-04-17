import { request } from "./request";

export const apiAuthenticationFunctions = {
  signup: (data) =>
    request("/auth/signup", { method: "POST", body: JSON.stringify(data) }),
  confirmEmail: (data) =>
    request("/auth/confirmUserEmail", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  signin: (data) =>
    request("/auth/signin", { method: "POST", body: JSON.stringify(data) }),
};
