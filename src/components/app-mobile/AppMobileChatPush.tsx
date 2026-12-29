"use client";

import { useEffect, useState } from "react";
import { saveChatFcmTokenAction } from "@/app/actions/chat-fcm";
import {
  savePushSubscriptionAction,
  vapidPublicKeyAction,
} from "@/app/actions/notifiche";

type NativeBridge = {
  getFcmToken?: () => string;
  requestChatPush?: () => void;
};

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

async function registerNativeToken(): Promise<boolean> {
  const native = (window as unknown as { OpuntiaNative?: NativeBridge }).OpuntiaNative;
  native?.requestChatPush?.();
  const token = native?.getFcmToken?.()?.trim();
  if (!token) return false;
  const res = await saveChatFcmTokenAction({ token, platform: "android" });
  return res.success;
}

async function registerWebPush(): Promise<boolean> {
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return false;
  }
  const perm =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
  if (perm !== "granted") return false;
  const publicKey =
    (await vapidPublicKeyAction()) ||
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ||
    "";
  if (!publicKey) return false;
  const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
    });
  }
  const json = sub.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) return false;
  const res = await savePushSubscriptionAction({
    endpoint: json.endpoint,
    keys: json.keys,
    userAgent: navigator.userAgent,
  });
  return res.success;
}

export function AppMobileChatPush() {
  const [needsTap, setNeedsTap] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (await registerNativeToken()) return;
      if (typeof Notification !== "undefined" && Notification.permission === "default") {
        if (!cancelled) setNeedsTap(true);
        return;
      }
      await registerWebPush();
    };
    void run();
    const poll = window.setInterval(() => {
      void registerNativeToken();
    }, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, []);

  if (!needsTap) return null;
  return (
    <div className="mx-auto max-w-lg px-4 pt-2">
      <button
        type="button"
        className="w-full rounded-2xl bg-[#1b4332] px-4 py-3 text-sm font-bold text-white"
        onClick={() => {
          setNeedsTap(false);
          void registerWebPush();
        }}
      >
        Attiva notifiche Chat
      </button>
    </div>
  );
}
