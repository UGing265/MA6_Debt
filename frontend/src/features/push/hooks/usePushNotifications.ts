"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getPushPublicKey, sendTestPush, subscribeToPush, unsubscribeFromPush } from "../api/pushApi";
import { useLanguage } from "@/context/LanguageContext";
import { isLocale, localeStorageKey } from "@/lib/i18n";

const serviceWorkerPath = "/sw.js";
const pushLanguageStorageKey = "ma6-debt.push-language";

const urlBase64ToUint8Array = (base64String: string) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let index = 0; index < rawData.length; index += 1) {
    outputArray[index] = rawData.charCodeAt(index);
  }

  return outputArray;
};

export const usePushNotifications = () => {
  const { locale } = useLanguage();
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const localeReadyRef = useRef(false);

  useEffect(() => {
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setIsSupported(supported);

    if (!supported) {
      return;
    }

    setPermission(Notification.permission);

    navigator.serviceWorker.register(serviceWorkerPath).then(async (registration) => {
      const existingSubscription = await registration.pushManager.getSubscription();
      setIsSubscribed(Boolean(existingSubscription));
    });
  }, []);

  useEffect(() => {
    if (!isSupported || typeof window === "undefined") {
      return;
    }

    if (!localeReadyRef.current) {
      const storedLocale = window.localStorage.getItem(localeStorageKey);
      if (isLocale(storedLocale) && storedLocale !== locale) {
        return;
      }
      localeReadyRef.current = true;
    }

    if (window.localStorage.getItem(pushLanguageStorageKey) === locale) {
      return;
    }

    let cancelled = false;
    const syncLanguage = async () => {
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (
          !subscription ||
          cancelled ||
          window.localStorage.getItem(pushLanguageStorageKey) === locale
        ) {
          return;
        }
        await subscribeToPush(subscription, locale);
        window.localStorage.setItem(pushLanguageStorageKey, locale);
      } catch {
        // Language sync is silent; the existing subscription stays usable.
      }
    };

    void syncLanguage();
    return () => {
      cancelled = true;
    };
  }, [isSupported, locale]);

  const enable = useCallback(async () => {
    setIsBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const nextPermission = await Notification.requestPermission();
      setPermission(nextPermission);

      if (nextPermission !== "granted") {
        return false;
      }

      const publicKey = await getPushPublicKey();
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      await subscribeToPush(subscription, locale);
      window.localStorage.setItem(pushLanguageStorageKey, locale);
      setIsSubscribed(true);
      return true;
    } finally {
      setIsBusy(false);
    }
  }, [locale]);

  const disable = useCallback(async () => {
    setIsBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        setIsSubscribed(false);
        return;
      }

      await unsubscribeFromPush(subscription.endpoint);
      await subscription.unsubscribe();
      setIsSubscribed(false);
    } finally {
      setIsBusy(false);
    }
  }, []);

  const sendTest = useCallback(async () => {
    setIsBusy(true);
    try {
      await sendTestPush();
    } finally {
      setIsBusy(false);
    }
  }, []);

  return {
    disable,
    enable,
    isBusy,
    isSubscribed,
    isSupported,
    permission,
    sendTest,
  };
};
