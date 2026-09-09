"use client";

import { queryFetch } from "@/lib/query/fetcher";
import {
  isProfileIncomplete,
  resolvePostLoginPath,
} from "@/lib/auth/post-login-redirect";
import type { ProfileDto } from "@/lib/server/profile";

async function fetchProfileDto(): Promise<ProfileDto> {
  const res = await queryFetch<{ data?: ProfileDto }>("/api/user/profile");
  if (!res.data) {
    return {
      name: "",
      last_name: "",
      national_id: "",
      email: "",
      mobile: "",
      province: "",
      city: "",
      street_address: "",
      postal_code: "",
    };
  }
  return res.data;
}

/** تعیین مسیر پس از ورود موفق در کلاینت */
export async function resolveClientPostLoginPath(
  requestedRedirect?: string | null,
  isNewRegistration?: boolean
): Promise<string> {
  const profile = await fetchProfileDto();
  return resolvePostLoginPath(profile, {
    requestedRedirect,
    isNewRegistration,
  });
}

export { isProfileIncomplete };
