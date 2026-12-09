/** Centralized Django API integration boundary. No endpoints or response formats are assumed. */
export const api = {
  configured: false,
  async request<T>(_path: string, _options?: RequestInit): Promise<T> {
    throw new Error("The Django API is not connected. This prototype uses local mock data.");
  },
};
