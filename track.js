/* Arab Business — ad pixels + conversion events.
   Fill in the IDs below; a platform whose ID is empty is never loaded.
   Events sent:
     lead        → the booking form was submitted («تم إرسال الطلب»)
     book_click  → a "book a free visit" button was pressed
     contact     → a WhatsApp link was pressed                                   */
window.AB_PIXELS = {
  meta: "",        // Meta (Facebook/Instagram) Pixel ID, e.g. "1234567890123456"
  tiktok: "",      // TikTok Pixel ID, e.g. "C123ABC456DEF789GHI0"
  snap: "",        // Snapchat Pixel ID, e.g. "a1b2c3d4-...."
  ga4: "",         // Google Analytics 4 Measurement ID, e.g. "G-XXXXXXXXXX"
  gads: "",        // Google Ads tag ID, e.g. "AW-123456789"
  gadsLead: ""     // Google Ads conversion label for the lead, e.g. "AbCdEfGhIj"
};

(function () {
  "use strict";
  var P = window.AB_PIXELS, w = window, d = document;
  function js(src) { var s = d.createElement("script"); s.async = true; s.src = src; d.head.appendChild(s); }

  if (P.meta) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; }(w, d);
    js("https://connect.facebook.net/en_US/fbevents.js");
    w.fbq("init", P.meta); w.fbq("track", "PageView");
  }
  if (P.tiktok) {
    !function (w, t) { w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || []; ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"]; ttq.setAndDefer = function (o, m) { o[m] = function () { o.push([m].concat(Array.prototype.slice.call(arguments, 0))); }; }; for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]); ttq.instance = function (id) { var e = ttq._i[id] || []; for (var n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e; }; ttq.load = function (e) { ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._t = ttq._t || {}; ttq._t[e] = +new Date(); ttq._o = ttq._o || {}; js("https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=" + e + "&lib=" + t); }; }(w, "ttq");
    w.ttq.load(P.tiktok); w.ttq.page();
  }
  if (P.snap) {
    (function (e) { if (e.snaptr) return; var a = e.snaptr = function () { a.handleRequest ? a.handleRequest.apply(a, arguments) : a.queue.push(arguments); }; a.queue = []; })(w);
    js("https://sc-static.net/scevent.min.js");
    w.snaptr("init", P.snap); w.snaptr("track", "PAGE_VIEW");
  }
  if (P.ga4 || P.gads) {
    w.dataLayer = w.dataLayer || []; w.gtag = function () { w.dataLayer.push(arguments); };
    js("https://www.googletagmanager.com/gtag/js?id=" + (P.ga4 || P.gads));
    w.gtag("js", new Date());
    if (P.ga4) w.gtag("config", P.ga4);
    if (P.gads) w.gtag("config", P.gads);
  }

  w.AB_track = function (name, data) {
    data = data || {};
    try {
      if (name === "lead") {
        if (w.fbq) w.fbq("track", "Lead", { content_name: data.service || "" });
        if (w.ttq) w.ttq.track("SubmitForm", { content_name: data.service || "" });
        if (w.snaptr) w.snaptr("track", "SIGN_UP");
        if (w.gtag) {
          w.gtag("event", "generate_lead", { service: data.service || "" });
          if (P.gads && P.gadsLead) w.gtag("event", "conversion", { send_to: P.gads + "/" + P.gadsLead });
        }
      } else if (name === "contact") {
        if (w.fbq) w.fbq("track", "Contact");
        if (w.ttq) w.ttq.track("Contact");
        if (w.gtag) w.gtag("event", "contact");
      } else if (name === "book_click") {
        if (w.fbq) w.fbq("trackCustom", "BookClick");
        if (w.ttq) w.ttq.track("ClickButton", { content_name: "book_visit" });
        if (w.gtag) w.gtag("event", "book_click");
      }
    } catch (e) { /* a blocked pixel must never break the form */ }
    (w.AB_EVENTS = w.AB_EVENTS || []).push(name);
  };
})();
