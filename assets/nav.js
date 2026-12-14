/* Tombol "Beranda" mengambang untuk semua halaman SD Mutu.
   Cukup dimuat dengan <script src="assets/nav.js" defer></script>.
   Untuk menambah/ubah tujuan, edit array `pages` di bawah saja. */
(function () {
  var base = document.currentScript ? document.currentScript.src : "";
  var root = base.replace(/assets\/nav\.js(\?.*)?$/, "");
  var pages = [
    { href: "index.html", label: "Beranda" }
  ];

  var css = document.createElement("style");
  css.textContent =
    ".sd-home-pill{position:fixed;left:12px;bottom:12px;z-index:9999;" +
    "display:inline-flex;align-items:center;gap:6px;padding:7px 12px;" +
    "border-radius:999px;background:rgba(15,23,42,.78);color:#fff;" +
    "font:600 12px/1 system-ui,-apple-system,'Segoe UI',sans-serif;" +
    "text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.25);opacity:.85;}" +
    ".sd-home-pill:hover,.sd-home-pill:focus-visible{opacity:1;}";
  document.head.appendChild(css);

  var a = document.createElement("a");
  a.className = "sd-home-pill";
  a.href = root + pages[0].href;
  a.setAttribute("aria-label", "Kembali ke beranda SD Mutu");
  a.textContent = "← " + pages[0].label;
  /* Halaman dengan tab bar tetap di bawah: tombol pindah ke kanan atas */
  if (document.querySelector(".tabs")) {
    a.style.left = "auto";
    a.style.right = "12px";
    a.style.top = "12px";
    a.style.bottom = "auto";
  }
  document.body.appendChild(a);
})();
