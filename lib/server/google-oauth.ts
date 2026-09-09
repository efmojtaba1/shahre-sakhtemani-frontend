/**
 * Google OAuth 2.0 — ورود با حساب Google
 */

export interface GoogleProfile {
  email: string;
  name: string;
  picture?: string | null;
}

export function isGoogleOAuthEnabled(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

function appBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    "http://localhost:3000"
  );
}

export function getGoogleRedirectUri(): string {
  return `${appBaseUrl()}/api/auth/google/callback`;
}

/**
 * آدرس شروع OAuth — redirect کاربر به Google
 */
export function buildGoogleAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: getGoogleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * تبدیل authorization code به پروفایل کاربر
 */
export async function fetchGoogleProfile(
  code: string
): Promise<GoogleProfile | null> {
  if (!isGoogleOAuthEnabled()) return null;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirect_uri: getGoogleRedirectUri(),
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    console.warn("[google-oauth] token exchange failed:", await tokenRes.text());
    return null;
  }

  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) return null;

  const profileRes = await fetch(
    "https://www.googleapis.com/oauth2/v2/userinfo",
    {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    }
  );

  if (!profileRes.ok) return null;

  const profile = (await profileRes.json()) as {
    email?: string;
    name?: string;
    picture?: string;
  };

  const email = profile.email?.trim().toLowerCase();
  if (!email) return null;

  return {
    email,
    name: profile.name?.trim() || email.split("@")[0],
    picture: profile.picture ?? null,
  };
}
