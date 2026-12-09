// Centralized boundary for the existing Django REST Framework API.
// No endpoints, authentication flow, or response shapes are assumed until documented by the backend owner.
export type ApiConfiguration = { baseUrl: string; getAccessToken?: () => string | null };

export function createApiClient(configuration: ApiConfiguration) {
  return {
    get baseUrl() {
      return configuration.baseUrl;
    },
    getAccessToken() {
      return configuration.getAccessToken?.() ?? null;
    },
  };
}

// The current screens intentionally use src/data/mockData.ts, not this API boundary.
