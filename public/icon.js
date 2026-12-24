// Uses the icon this person picked, before the browser reads the manifest.
try {
  const icon = JSON.parse(localStorage.getItem("capestreet-v1")).state.settings.icon;
  if (/^[a-z]+$/.test(icon) && icon !== "classic") {
    document.querySelector("link[rel=icon]").href = `/icons/${icon}.svg`;
    document.querySelector("link[rel=apple-touch-icon]").href = `/icons/${icon}-180.png`;
    document.querySelector("link[rel=manifest]").href = `/icons/${icon}.webmanifest`;
  }
} catch {}
