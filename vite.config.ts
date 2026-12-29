import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

function injectPlatformScripts(): Plugin {
  return {
    name: "inject-platform-scripts",
    transformIndexHtml(html) {
      const platform = process.env.VITE_PLATFORM;

      if (platform === "y8") {
        return html.replace(
          "</head>",
          `    <script src="https://cdn.y8.com/minimal-sdk/2-0/y8.min.js" async></script>\n  </head>`
        );
      }

      if (platform === "crazygames") {
        return html.replace(
          "</head>",
          `    <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n  </head>`
        );
      }

      return html;
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), injectPlatformScripts()],
  server: {
    proxy: {
      "/api": {
        target: "https://crillion.pages.dev",
        changeOrigin: true,
      },
    },
  },
});