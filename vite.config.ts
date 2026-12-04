import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/GTV6-Browser-Game/",
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react-vendor",
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 30,
              minSize: 10_000
            },
            {
              name: "three-vendor",
              test: /node_modules[\\/](three|@react-three)[\\/]/,
              priority: 20,
              minSize: 10_000,
              maxSize: 250_000
            },
            {
              name: "vendor",
              test: /node_modules[\\/]/,
              priority: 10,
              minSize: 20_000,
              maxSize: 250_000
            }
          ]
        }
      }
    }
  }
});
