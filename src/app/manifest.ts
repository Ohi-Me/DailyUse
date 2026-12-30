import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

/**
 * Lets people put DailyUse on their home screen. Android opens it like an app. iPhones don't know "minimal-ui" and
 * open it in Safari, where saving a file works as usual.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "minimal-ui",
    display_override: ["standalone", "minimal-ui"],
    background_color: "#ffc02e",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-mask.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My space", url: "/my-space" },
      { name: "All tools", url: "/tools" },
    ],
  };
}
