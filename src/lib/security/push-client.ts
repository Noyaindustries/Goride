function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    return null;
  }
}

export async function subscribeToPushNotifications(): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (!("Notification" in window) || !("PushManager" in window)) {
    return { ok: false, error: "Navigateur non compatible." };
  }

  const perm = await Notification.requestPermission();
  if (perm !== "granted") {
    return { ok: false, error: "Permission refusée." };
  }

  const keyRes = await fetch("/api/push/vapid-public-key");
  const keyData = (await keyRes.json()) as { configured?: boolean; publicKey?: string };
  if (!keyData.configured || !keyData.publicKey) {
    return { ok: false, error: "Push non configuré sur le serveur (clés VAPID)." };
  }

  const reg = await registerServiceWorker();
  if (!reg) return { ok: false, error: "Service worker indisponible." };

  await navigator.serviceWorker.ready;
  const applicationServerKey = urlBase64ToUint8Array(keyData.publicKey) as BufferSource;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  });

  const json = sub.toJSON();
  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(json),
  });

  if (!res.ok) {
    const data = (await res.json()) as { error?: string };
    return { ok: false, error: data.error ?? "Enregistrement impossible." };
  }

  return { ok: true };
}

export async function showLocalSecurityNotification(title: string, body: string) {
  if (typeof window === "undefined" || Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, {
      body,
      icon: "/file.svg",
      tag: "goride-geofence-local",
      data: { url: "/compte/securite" },
    });
  } catch {
    new Notification(title, { body });
  }
}
