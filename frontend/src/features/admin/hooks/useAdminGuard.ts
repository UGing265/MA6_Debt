"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getProfile } from "@/features/user/api/userApi";

export function useAdminGuard(): boolean {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    getProfile()
      .then((profile) => {
        if (!active) return;
        if (profile.isAdmin) {
          setIsAdmin(true);
        } else {
          router.replace("/dashboard");
        }
      })
      .catch(() => {
        if (active) router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [router]);

  return isAdmin;
}
