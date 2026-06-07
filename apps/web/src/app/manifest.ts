import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "منصة بنك الأسئلة",
    short_name: "بنك الأسئلة",
    description: "تدريب واختبارات وتحديات طلابية آمنة.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#f8fbff",
    theme_color: "#1565d8",
    dir: "rtl",
    lang: "ar",
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/maskable-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
