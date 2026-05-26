const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  role_type: "student" | "tutor" | "parent" | "admin";
  jwt: string;
}

export async function login(identifier: string, password: string): Promise<AuthUser> {
  const res = await fetch(`${API_BASE}/api/auth/local`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });

  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error?.message || "ログインに失敗しました");
  }

  const data = await res.json();
  const jwt = data.jwt;

  // Fetch user details
  const userRes = await fetch(`${API_BASE}/api/users/me`, {
    headers: { Authorization: `Bearer ${jwt}` },
  });

  if (!userRes.ok) {
    throw new Error("ユーザー情報の取得に失敗しました");
  }

  const user = await userRes.json();

  const authUser: AuthUser = {
    id: user.id,
    email: user.email,
    username: user.username,
    role_type: user.role_type || "student",
    jwt,
  };

  if (typeof window !== "undefined") {
    localStorage.setItem("auth_user", JSON.stringify(authUser));
  }

  return authUser;
}

export function logout(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("auth_user");
  }
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const stored = localStorage.getItem("auth_user");
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function authFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const user = getAuthUser();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (user?.jwt) {
    headers["Authorization"] = `Bearer ${user.jwt}`;
  }
  return fetch(`${API_BASE}/api${path}`, { ...options, headers });
}
