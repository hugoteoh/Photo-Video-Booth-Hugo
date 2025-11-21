import { Session } from '../types';

// TODO: REPLACE THIS with your actual deployed Cloudflare Worker URL
// Example: https://my-photo-booth.my-username.workers.dev
const API_BASE_URL = "https://your-worker-url.workers.dev";

/**
 * Sends the full session (including base64 images) to the Worker.
 * The Worker should:
 * 1. Parse the JSON.
 * 2. Save the base64 images to R2 (Cloud Storage).
 * 3. Save the session metadata to KV or D1 (Database).
 * 4. Return the Session object with 'imageUrl' fields updated to public R2 URLs.
 */
export const saveSessionToCloud = async (session: Session): Promise<Session> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session)
    });

    if (!response.ok) {
      throw new Error(`Worker Error: ${response.statusText}`);
    }

    // The worker should return the updated session with remote URLs
    return await response.json();
  } catch (error) {
    console.error("Failed to save session to Cloudflare:", error);
    throw error;
  }
};

export const getSessionFromCloud = async (id: string): Promise<Session | undefined> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/session/${id}`);
    if (!response.ok) return undefined;
    return await response.json();
  } catch (error) {
    console.error("Failed to fetch session:", error);
    return undefined;
  }
};

export const getRecentSessionsFromCloud = async (): Promise<Session[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/sessions/recent`);
    if (!response.ok) return [];
    return await response.json();
  } catch (error) {
    console.error("Failed to fetch history:", error);
    return [];
  }
};
