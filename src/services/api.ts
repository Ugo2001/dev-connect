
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

export interface BackendComment {
  id: number;
  post: number;
  author: {
    id: number;
    username: string;
    avatar: string | null;
  };
  parent: number | null;
  content: string;
  content_html: string;
  likes_count: number;
  is_edited: boolean;
  created_at: string;
  updated_at: string;
  replies: BackendComment[];
  is_liked: boolean;
}

export interface CreateCommentInput {
  post: number;
  content: string;
  parent?: number | null;
}

export interface NotificationSender {
  id: number;
  username: string;
  avatar: string | null;
}

export interface BackendNotification {
  id: number;
  sender: NotificationSender | null;
  notification_type: string;
  title: string;
  message: string;
  link: string | null;
  data: Record<string, unknown> | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  time_ago: string;
}

export interface NotificationUnreadResponse {
  count: number;
  results: BackendNotification[];
}

export interface NotificationActionResponse {
  message: string;
}

export interface MessageUser {
  id: number;
  username: string;
  avatar: string | null;
  is_online: boolean;
  last_seen: string | null;
}

export interface BackendMessage {
  id: number;
  conversation: number;
  sender: MessageUser;
  content: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BackendConversation {
  id: number;
  participant_one: MessageUser;
  participant_two: MessageUser;
  latest_message: BackendMessage | null;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

export interface MarkMessagesReadResponse {
  message: string;
  updated_count: number;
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

// ============================================================================
// SNIPPETS TYPES
// ============================================================================

export interface SnippetLanguage {
  id: number;
  name: string;
  slug: string;
  extension: string;
  color: string;
  snippets_count: number;
}

export interface SnippetAuthor {
  id: number;
  username: string;
  avatar: string | null;
}

export type SnippetVisibility = "public" | "unlisted" | "private";

export interface BackendSnippetComment {
  id: number;
  snippet: number;
  author: SnippetAuthor;
  content: string;
  line_number: number | null;
  likes_count: number;
  created_at: string;
  updated_at: string;
}

export interface BackendSnippet {
  id: number;
  title: string;
  slug: string;
  description: string;
  code_preview: string;
  author: SnippetAuthor;
  language: SnippetLanguage | null;
  visibility: SnippetVisibility;
  tags: string[];
  views_count: number;
  likes_count: number;
  forks_count: number;
  created_at: string;
  updated_at: string;
  is_liked: boolean;
}

export interface BackendSnippetDetail extends BackendSnippet {
  code: string;
  comments: BackendSnippetComment[];
  forked_from_snippet: {
    id: number;
    title: string;
    slug: string;
    author: string;
  } | null;
}

export interface CreateSnippetInput {
  title: string;
  description: string;
  code: string;
  language_id: number;
  visibility: SnippetVisibility;
  tags: string[];
}

export interface CreateSnippetCommentInput {
  snippet: number;
  content: string;
  line_number?: number | null;
}

export interface SnippetActionResponse {
  message?: string;
  error?: string;
  likes_count?: number;
}

export interface SnippetListParams {
  search?: string;
  author?: string;
  language?: string;
  tag?: string;
  min_likes?: number;
  visibility?: SnippetVisibility;
  ordering?: "created_at" | "views_count" | "likes_count" | "forks_count"
    | "-created_at" | "-views_count" | "-likes_count" | "-forks_count";
  page?: number;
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

function buildQueryString(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  const result = query.toString();
  return result ? `?${result}` : "";
}

export const api = {
  configured: true,

  request,

  async getSession(): Promise<SessionResponse> {
    return fetchSessionStatus();
  },

  // ========================================================================
  // USERS AND PROFILES
  // ========================================================================

  async getMyProfile(): Promise<UserProfile> {
    return request<UserProfile>("/users/me/");
  },

  async getUserProfile(userId: number): Promise<UserProfile> {
    return request<UserProfile>(`/users/${userId}/`);
  },

  async getUsers(): Promise<PaginatedResponse<UserProfile>> {
    return request<PaginatedResponse<UserProfile>>("/users/");
  },

  async getFollowing(userId: number): Promise<UserProfile[]> {
    return request<UserProfile[]>(`/users/${userId}/following/`);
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

  async followUser(id: number): Promise<{ detail: string }> {
    return request<{ detail: string }>(`/users/${id}/follow/`, {
      method: "POST",
    });
  },

  async unfollowUser(id: number): Promise<{ detail: string }> {
    return request<{ detail: string }>(`/users/${id}/unfollow/`, {
      method: "POST",
    });
  },

  // ========================================================================
  // POSTS AND POST COMMENTS
  // ========================================================================

  async getPosts(): Promise<PaginatedResponse<BackendPost>> {
    return request<PaginatedResponse<BackendPost>>("/posts/");
  },

  async getComments(postId: number): Promise<BackendComment[]> {
    const response = await request<PaginatedResponse<BackendComment>>(
      `/posts/comments/?post=${postId}`,
    );

    return response.results;
  },

  async createComment(comment: CreateCommentInput): Promise<BackendComment> {
    return request<BackendComment>("/posts/comments/", {
      method: "POST",
      body: JSON.stringify(comment),
    });
  },

  async deleteComment(id: number): Promise<void> {
    return request<void>(`/posts/comments/${id}/`, {
      method: "DELETE",
    });
  },

  async likeComment(id: number): Promise<{
    message: string;
    likes_count: number;
  }> {
    return request<{
      message: string;
      likes_count: number;
    }>(`/posts/comments/${id}/like/`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },

  async unlikeComment(id: number): Promise<{
    message: string;
    likes_count: number;
  }> {
    return request<{
      message: string;
      likes_count: number;
    }>(`/posts/comments/${id}/unlike/`, {
      method: "POST",
      body: JSON.stringify({}),
    });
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

  // ========================================================================
  // NOTIFICATIONS
  // ========================================================================

  async getNotifications(): Promise<PaginatedResponse<BackendNotification>> {
    return request<PaginatedResponse<BackendNotification>>("/notifications/");
  },

  async getUnreadNotifications(): Promise<NotificationUnreadResponse> {
    return request<NotificationUnreadResponse>("/notifications/unread/");
  },

  async markNotificationRead(
    id: number,
  ): Promise<NotificationActionResponse> {
    return request<NotificationActionResponse>(
      `/notifications/${id}/mark_read/`,
      { method: "POST" },
    );
  },

  async markAllNotificationsRead(): Promise<NotificationActionResponse> {
    return request<NotificationActionResponse>(
      "/notifications/mark_all_read/",
      { method: "POST" },
    );
  },

  async deleteNotification(id: number): Promise<void> {
    await request<void>(`/notifications/${id}/delete_notification/`, {
      method: "DELETE",
    });
  },

  async clearAllNotifications(): Promise<NotificationActionResponse> {
    return request<NotificationActionResponse>(
      "/notifications/clear_all/",
      { method: "DELETE" },
    );
  },

  // ========================================================================
  // PRIVATE MESSAGING
  // ========================================================================

  async getConversations(): Promise<PaginatedResponse<BackendConversation>> {
    return request<PaginatedResponse<BackendConversation>>(
      "/messaging/conversations/",
    );
  },

  async createConversation(
    recipientId: number,
  ): Promise<BackendConversation> {
    return request<BackendConversation>("/messaging/conversations/", {
      method: "POST",
      body: JSON.stringify({ recipient_id: recipientId }),
    });
  },

  async getConversationMessages(
    conversationId: number,
  ): Promise<BackendMessage[]> {
    return request<BackendMessage[]>(
      `/messaging/conversations/${conversationId}/messages/`,
    );
  },

  async sendMessage(
    conversationId: number,
    content: string,
  ): Promise<BackendMessage> {
    return request<BackendMessage>(
      `/messaging/conversations/${conversationId}/messages/`,
      {
        method: "POST",
        body: JSON.stringify({ content }),
      },
    );
  },

  async markMessagesRead(
    conversationId: number,
  ): Promise<MarkMessagesReadResponse> {
    return request<MarkMessagesReadResponse>(
      `/messaging/conversations/${conversationId}/mark_read/`,
      {
        method: "POST",
      },
    );
  },

  // ========================================================================
  // SNIPPETS
  // ========================================================================

  async getSnippets(
    params: SnippetListParams = {},
  ): Promise<PaginatedResponse<BackendSnippet>> {
    const query = buildQueryString({
      search: params.search,
      author: params.author,
      language: params.language,
      tag: params.tag,
      min_likes: params.min_likes,
      visibility: params.visibility,
      ordering: params.ordering,
      page: params.page,
    });

    return request<PaginatedResponse<BackendSnippet>>(
      `/snippets/${query}`,
    );
  },

  async getSnippet(id: number): Promise<BackendSnippetDetail> {
    return request<BackendSnippetDetail>(`/snippets/${id}/`);
  },

  async createSnippet(
    snippet: CreateSnippetInput,
  ): Promise<BackendSnippet> {
    return request<BackendSnippet>("/snippets/", {
      method: "POST",
      body: JSON.stringify(snippet),
    });
  },

  async updateSnippet(
    id: number,
    updates: Partial<CreateSnippetInput>,
  ): Promise<BackendSnippet> {
    return request<BackendSnippet>(`/snippets/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  },

  async deleteSnippet(id: number): Promise<void> {
    return request<void>(`/snippets/${id}/`, {
      method: "DELETE",
    });
  },

  async likeSnippet(id: number): Promise<SnippetActionResponse> {
    return request<SnippetActionResponse>(`/snippets/${id}/like/`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },

  async unlikeSnippet(id: number): Promise<SnippetActionResponse> {
    return request<SnippetActionResponse>(`/snippets/${id}/unlike/`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },

  async forkSnippet(id: number): Promise<BackendSnippetDetail> {
    return request<BackendSnippetDetail>(`/snippets/${id}/fork/`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },

  async getMySnippets(): Promise<PaginatedResponse<BackendSnippet>> {
    return request<PaginatedResponse<BackendSnippet>>(
      "/snippets/my_snippets/",
    );
  },

  async getTrendingSnippets(): Promise<BackendSnippet[]> {
    return request<BackendSnippet[]>("/snippets/trending/");
  },

  async getLanguages(): Promise<SnippetLanguage[]> {
    const allLanguages: SnippetLanguage[] = [];
    let page = 1;
    let hasNextPage = true;

    while (hasNextPage) {
      const response = await request<PaginatedResponse<SnippetLanguage>>(
        `/snippets/languages/${buildQueryString({ page })}`,
      );

      allLanguages.push(...response.results);
      hasNextPage = response.next !== null;
      page += 1;
    }

    return allLanguages;
  },

  async getLanguageSnippets(
    languageId: number,
    page = 1,
  ): Promise<PaginatedResponse<BackendSnippet>> {
    return request<PaginatedResponse<BackendSnippet>>(
      `/snippets/languages/${languageId}/snippets/${buildQueryString({ page })}`,
    );
  },

  async getSnippetComments(
    snippetId: number,
  ): Promise<BackendSnippetComment[]> {
    const response = await request<PaginatedResponse<BackendSnippetComment>>(
      `/snippets/comments/${buildQueryString({ snippet: snippetId })}`,
    );

    return response.results;
  },

  async createSnippetComment(
    comment: CreateSnippetCommentInput,
  ): Promise<BackendSnippetComment> {
    return request<BackendSnippetComment>("/snippets/comments/", {
      method: "POST",
      body: JSON.stringify(comment),
    });
  },

  // ========================================================================
  // AUTHENTICATION
  // ========================================================================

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
