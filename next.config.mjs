/** @type {import('next').NextConfig} */
// the dev indicator goes bottom-right, clear of the light / dark toggle.
// allowedDevOrigins: lets a phone on the same Wi-Fi open the dev server by this computer's local address
// output "export": `next build` writes plain static files to out/, for GitHub Pages (alanna.co);
// trailingSlash makes /work/videa a folder with index.html, which Pages serves as is
export default {
  reactStrictMode: true,
  devIndicators: { position: "bottom-right" },
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  output: "export",
  trailingSlash: true,
};
