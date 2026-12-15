const fallbackNotification = {
  body: "You have a new notification.",
  tag: "ma6-debt",
  title: "MA6 Debt",
  type: "default",
  url: "/dashboard",
};

const toAppUrl = (url) => {
  try {
    const nextUrl = new URL(url || fallbackNotification.url, self.location.origin);

    if (nextUrl.origin !== self.location.origin) {
      return new URL(fallbackNotification.url, self.location.origin).href;
    }

    return nextUrl.href;
  } catch {
    return new URL(fallbackNotification.url, self.location.origin).href;
  }
};

const normalizeActionData = (actions) => {
  if (!Array.isArray(actions)) {
    return [];
  }

  return actions
    .filter((action) => action?.action && action?.title)
    .map((action) => ({
      action: action.action,
      title: action.title,
      url: action.url || fallbackNotification.url,
    }));
};

const normalizeActions = (actions) => {
  const actionData = normalizeActionData(actions);
  const maxActions = self.Notification?.maxActions ?? 2;

  return actionData
    .slice(0, maxActions)
    .map((action) => ({
      action: action.action,
      title: action.title,
    }));
};

self.addEventListener("push", (event) => {
  let payload = fallbackNotification;
  let hasPayload = false;

  if (event.data) {
    try {
      const data = event.data.json();
      payload = { ...fallbackNotification, ...data, tag: data?.tag };
      hasPayload = Boolean(data && typeof data === "object");
    } catch {
      payload = { ...fallbackNotification, body: event.data.text() };
    }
  }

  const actions = normalizeActions(payload.actions);
  const actionData = normalizeActionData(payload.actions);
  const title = payload.title || fallbackNotification.title;
  const options = {
    actions,
    body: payload.body || fallbackNotification.body,
    icon: "/MA6.png",
    badge: "/MA6.png",
    tag: payload.tag || (hasPayload
      ? `${payload.group || "ma6"}-${payload.type || fallbackNotification.type}`
      : fallbackNotification.tag),
    data: {
      actions: actionData,
      group: payload.group || "default",
      type: payload.type || fallbackNotification.type,
      url: payload.url || fallbackNotification.url,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const notificationData = event.notification.data || {};
  const actionTarget = event.action
    ? notificationData.actions?.find((action) => action.action === event.action)?.url
    : undefined;
  const targetUrl = toAppUrl(actionTarget || notificationData.url);

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url === targetUrl && "focus" in client) {
          return client.focus();
        }
      }

      return self.clients.openWindow(targetUrl);
    }),
  );
});
