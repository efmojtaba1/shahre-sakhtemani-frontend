"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import { useAuth } from "@/components/providers/AuthProvider";

interface ReviewEligibilityResponse {
  data: { canReview: boolean; productId: number };
}

/**
 * آیا کاربر لاگین‌شده مجاز به ثبت نظر برای این محصول است؟
 */
export function useReviewEligibility(productSlug: string) {
  const { user, loading: authLoading } = useAuth();

  return useQuery({
    queryKey: queryKeys.shop.reviewEligibility(productSlug),
    queryFn: async () => {
      const res = await queryFetch<ReviewEligibilityResponse>(
        `/api/products/${encodeURIComponent(productSlug)}/review-eligibility`
      );
      return res.data.canReview;
    },
    enabled: !!user && !!productSlug,
    staleTime: 60_000,
  });
}
