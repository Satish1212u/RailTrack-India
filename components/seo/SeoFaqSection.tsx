import React from "react";
import { HelpCircle } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { FaqItem } from "@/lib/seo/schema";

interface SeoFaqSectionProps {
  title: string;
  subtitle?: string;
  faqs: FaqItem[];
}

export function SeoFaqSection({ title, subtitle, faqs }: SeoFaqSectionProps) {
  if (!faqs.length) return null;

  return (
    <section
      aria-labelledby="faq-section-heading"
      className="space-y-4 w-full"
    >
      <div className="space-y-1">
        <h2
          id="faq-section-heading"
          className="text-xl sm:text-2xl font-black text-[var(--text-primary)] tracking-tight flex items-center gap-2"
        >
          <HelpCircle className="w-5 h-5 text-coral shrink-0" />
          <span>{title}</span>
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {subtitle}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {faqs.map((faq, idx) => (
          <GlassCard
            key={idx}
            className="p-5 border border-[var(--border-glass)] space-y-2"
          >
            <h3 className="font-bold text-sm text-[var(--text-primary)]">
              {faq.question}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {faq.answer}
            </p>
          </GlassCard>
        ))}
      </div>
    </section>
  );
}
