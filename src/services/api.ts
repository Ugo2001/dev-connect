
const API_ROOT = "/api";

export interface SessionUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  avatar: string | null;
  bio: string;
  location: string;
  website: string;
  github_username: string;
  twitter_handle: string;
  profile: {
    job_title?: string;
    company?: string;
    skills?: string[];
    languages?: string[];
    experience_years?: number;
    linkedin_url?: string;
    portfolio_url?: string;
  } | null;
}

export interface SessionResponse {
  authenticated: boolean;
  user?: SessionUser;
  csrf_token: string;
  detail?: string;
}

export interface PostAuthor {
  id: number;
  username: string;
  full_name: string;
  avatar: string | null;
}

export interface PostTag {
  id: number;
  name: string;
  slug: string;
  description: string;
  posts_count: number;
}

export interface BackendPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  cover_image: string | null;
  author: PostAuthor;
  tags: PostTag[];
  status: "draft" | "published" | "archived";
  views_count: number;
  likes_count: number;
  comments_count: number;
  bookmarks_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  is_liked: boolean;
  is_bookmarked: boolean;
  reading_time: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface CreatePostInput {
  title: string;
  content: string;
  excerpt?: string;
  cover_image?: File;
  status?: "draft" | "published";
  tags?: string[];
  meta_description?: string;
}

export interface CreatePostResponse {
  title: string;
  content: string;
  excerpt: string;
  status: "draft" | "published" | "archived";
}

export interface PostActionResponse {
  message?: string;
  error?: string;
  likes_count?: number;
  bookmarks_count?: number;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

let csrfToken: string | null = null;

function getErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === "string") return data;

  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;

    if (typeof record.detail === "string") return record.detail;
    if (typeof record.message === "string") return record.message;

    const firstValue = Object.values(record)[0];

    if (Array.isArray(firstValue) && typeof firstValue[0] === "string") {
      return firstValue[0];
    }

    if (typeof firstValue === "string") return firstValue;
  }

  return fallback;
}

async function readResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") || "";

  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(data, `Request failed (${response.status})`),
      response.status,
      data,
    );
  }

  return data as T;
}

async function fetchSessionStatus(): Promise<SessionResponse> {
  const response = await fetch(`${API_ROOT}/auth/session/status/`, {
    method: "GET",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
    },
  });

  const result = await readResponse<SessionResponse>(response);
  csrfToken = result.csrf_token;

  return result;
}

async function ensureCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;

  const session = await fetchSessionStatus();
  return session.csrf_token;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const isWriteRequest = !["GET", "HEAD", "OPTIONS", "TRACE"].includes(method);

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (isWriteRequest) {
    headers.set("X-CSRFToken", await ensureCsrfToken());
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = normalizedPath.startsWith("/api/")
    ? normalizedPath
    : `${API_ROOT}${normalizedPath}`;

  const response = await fetch(url, {
    ...options,
    method,
    headers,
    credentials: "same-origin",
  });

  return readResponse<T>(response);
}

export const api = {
  configured: true,

  request,

  async getSession(): Promise<SessionResponse> {
    return fetchSessionStatus();
  },

  async getMyProfile(): Promise<UserProfile> {
    return request<UserProfile>("/users/me/");
  },

  async updateMyProfile(
    userId: number,
    updates: {
      first_name?: string;
      last_name?: string;
      bio?: string;
      avatar?: null;
      profile?: {
        skills?: string[];
      };
    },
  ): Promise<UserProfile> {
    return request<UserProfile>(`/users/${userId}/`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  },

  async updateMyAvatar(
    userId: number,
    avatar: File,
  ): Promise<UserProfile> {
    const formData = new FormData();
    formData.append("avatar", avatar);

    return request<UserProfile>(`/users/${userId}/`, {
      method: "PATCH",
      body: formData,
    });
  },

  async getPosts(): Promise<PaginatedResponse<BackendPost>> {
    return request<PaginatedResponse<BackendPost>>("/posts/");
  },

  async createPost(
    post: CreatePostInput,
  ): Promise<CreatePostResponse> {
    if (post.cover_image) {
      const formData = new FormData();

      formData.append("title", post.title);
      formData.append("content", post.content);
      formData.append("status", post.status || "published");

      if (post.excerpt) formData.append("excerpt", post.excerpt);
      if (post.meta_description) {
        formData.append("meta_description", post.meta_description);
      }

      post.tags?.forEach((tag) => formData.append("tags", tag));

      formData.append("cover_image", post.cover_image);

      return request<CreatePostResponse>("/posts/", {
        method: "POST",
        body: formData,
      });
    }

    const { cover_image, ...payload } = post;

    return request<CreatePostResponse>("/posts/", {
      method: "POST",
      body: JSON.stringify({
        ...payload,
        status: post.status || "published",
      }),
    });
  },

  async likePost(id: number): Promise<PostActionResponse> {
    return request<PostActionResponse>(`/posts/${id}/like/`, {
      method: "POST",
    });
  },

  async unlikePost(id: number): Promise<PostActionResponse> {
    return request<PostActionResponse>(`/posts/${id}/unlike/`, {
      method: "POST",
    });
  },

  async bookmarkPost(id: number): Promise<PostActionResponse> {
    return request<PostActionResponse>(`/posts/${id}/bookmark/`, {
      method: "POST",
    });
  },

  async unbookmarkPost(id: number): Promise<PostActionResponse> {
    return request<PostActionResponse>(`/posts/${id}/unbookmark/`, {
      method: "POST",
    });
  },

  async login(username: string, password: string): Promise<SessionResponse> {
    await ensureCsrfToken();

    const result = await request<SessionResponse>(
      "/auth/session/login/",
      {
        method: "POST",
        body: JSON.stringify({ username, password }),
      },
    );

    csrfToken = result.csrf_token;
    return result;
  },

  async logout(): Promise<{ authenticated: boolean; detail: string }> {
    const result = await request<{
      authenticated: boolean;
      detail: string;
    }>("/auth/session/logout/", {
      method: "POST",
    });

    csrfToken = null;
    return result;
  },
};
