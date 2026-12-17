export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://railtrackindia.vercel.app"
)
  .trim()
  .replace(/\/$/, "");

export const BRAND_NAME = "RailTrack India";
export const BRAND_TAGLINE = "Track your train. Know your journey.";
export const DEVELOPER_NAME = "Satish Gupta";
export const DEVELOPER_ROLE = "Developer & Automation Engineer";
export const OFFICIAL_NTES_URL = "https://enquiry.indianrail.gov.in/mntes/";
export const OFFICIAL_IRCTC_PNR_URL =
  "https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html?locale=en";

export function absoluteUrl(path: string): string {
  if (!path || path === "/") return SITE_URL;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

export function buildLanguageAlternates(enPath: string, hiPath: string) {
  return {
    canonical: absoluteUrl(enPath),
    languages: {
      "en-IN": absoluteUrl(enPath),
      "hi-IN": absoluteUrl(hiPath),
      "x-default": absoluteUrl(enPath),
    },
  };
}

export function getSearchConsoleVerification(): string | undefined {
  const val = (process.env.NEXT_PUBLIC_GSC_VERIFICATION || "").trim();
  return val || undefined;
}

export function getBingVerification(): string | undefined {
  const val = (process.env.NEXT_PUBLIC_BING_VERIFICATION || "").trim();
  return val || undefined;
}

export function getGaMeasurementId(): string | undefined {
  const val = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "").trim();
  return /^G-[A-Z0-9]+$/i.test(val) ? val : undefined;
}
