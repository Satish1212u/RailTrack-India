import React from "react";
import type { Metadata } from "next";
import { AgentPageClient } from "@/components/features/pages/AgentPageClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildWebApplicationSchema,
} from "@/lib/seo/schema";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Railway AI Assistant — Live Hinglish Train Enquiry | RailTrack India",
  description:
    "Ask Indian Railway questions in English or Hinglish such as '12566 abhi kaha hai?', 'Kanpur kab pahuchegi?', or 'Delhi se Darbhanga jane wali train batao' backed by live railway APIs.",
  keywords: [
    "Railway AI Assistant",
    "Hinglish Train Enquiry",
    "Indian Railway Chatbot",
    "Where Is My Train AI",
  ],
  alternates: {
    canonical: absoluteUrl("/agent"),
  },
  openGraph: {
    title: "Railway AI Assistant | RailTrack India",
    description:
      "Verified live train tracking assistant supporting natural-language English and Hinglish railway queries.",
    url: absoluteUrl("/agent"),
    type: "website",
  },
};

export default function AIAgentPage() {
  return (
    <>
      <JsonLd
        data={buildWebApplicationSchema({
          name: "RailTrack India Railway AI Assistant",
          description:
            "Bilingual Hinglish and English railway enquiry assistant backed by verified live train APIs and static timetables.",
          path: "/agent",
        })}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Railway AI Assistant", path: "/agent" },
        ])}
      />
      <AgentPageClient />
    </>
  );
}
