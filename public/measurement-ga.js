/* This document lives on a separate origin. The vendor cannot read the application DOM, URL or storage. */
(() => {
  const { app, ga } = document.documentElement.dataset;
  if (!app || !ga || parent === window || app === location.origin) return;
  let active = false;
  window.dataLayer = [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  const denied = {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  };
  gtag("consent", "default", denied);
  window.addEventListener("message", ({ origin, source, data }) => {
    if (origin !== app || source !== parent || !data) return;
    if (data.type === "revoke") {
      window["ga-disable-" + ga] = true;
      gtag("consent", "update", denied);
      active = false;
      for (const pair of document.cookie.split(";")) {
        const name = pair.split("=")[0].trim();
        if (/^_ga(?:_|$)/.test(name)) {
          document.cookie = name + "=; Path=/; Max-Age=0; Secure; SameSite=Lax";
          document.cookie =
            name +
            "=; Domain=" +
            location.hostname +
            "; Path=/; Max-Age=0; Secure; SameSite=Lax";
        }
      }
      parent.postMessage({ type: "revoked" }, app);
      return;
    }
    if (data.type === "grant" && !active) {
      active = true;
      window["ga-disable-" + ga] = false;
      gtag("consent", "update", { ...denied, analytics_storage: "granted" });
      gtag("js", new Date());
      gtag("config", ga, {
        send_page_view: false,
        cookie_domain: location.hostname,
        cookie_expires: 15552000,
        cookie_update: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: app + data.page,
        page_title: data.page,
        page_referrer: "",
      });
      const script = document.createElement("script");
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + ga;
      document.head.append(script);
    }
    if (active && data.type === "event") {
      gtag("event", data.name, {
        ...data.params,
        send_to: ga,
        page_location: app + data.page,
        page_referrer: data.referrer || "",
        page_title: data.page,
      });
    }
  });
  parent.postMessage({ type: "ready" }, app);
})();
