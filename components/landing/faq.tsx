import { DiscordIcon, GithubIcon } from "@/components/icons";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { LINK } from "@/constants/links";
import { FaqJsonLd } from "@/seo/json-ld";

const FAQS = [
  {
    answer:
      "transition-kit is an open-source shadcn registry of animated React components built with Motion (formerly Framer Motion), plus theme and page transitions built on React's <ViewTransition>. The shadcn CLI copies each one into your project, so you own the code.",
    question: "What is transition-kit?",
  },
  {
    answer:
      "The components work on React 19. The theme and page transitions need React 19.3 or newer, because they are built on React's <ViewTransition>, startTransition and addTransitionType.",
    question: "Which React version do I need?",
  },
  {
    answer:
      "Only for the components: they use motion/react, which the shadcn CLI installs for you. The theme and page transitions run on the browser's View Transitions API with no animation library.",
    question: "Do I need an animation library?",
  },
  {
    answer:
      "Every component respects prefers-reduced-motion: things fade instead of travelling. In browsers without the View Transitions API, theme and page changes apply instantly with no errors.",
    question: "What happens in unsupported browsers or with reduced motion?",
  },
  {
    answer:
      "Yes. Every component, theme and page transition is MIT licensed and maintained by Shadcn Labs, free for personal, commercial and client work.",
    question: "Is it free to use in commercial projects?",
  },
] as const;

export const Faq = () => (
  <section className="rail">
    <FaqJsonLd faqs={FAQS} />
    <div className="grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:divide-x">
      <div className="border-b px-4 py-12 md:border-b-0 md:px-8 md:py-14">
        <div className="flex flex-col gap-4 md:sticky md:top-[calc(var(--header-height)+3.5rem)]">
          <h2 className="text-2xl font-normal tracking-tight text-balance sm:text-3xl lg:text-4xl">
            Before you install.
          </h2>
          <p className="text-muted-foreground text-sm leading-relaxed sm:text-base">
            Answers to common questions about transition-kit, React view
            transitions and Motion.
          </p>
        </div>
      </div>
      <div>
        <Accordion type="single" collapsible>
          {FAQS.map((faq) => (
            <AccordionItem key={faq.question} value={faq.question}>
              <AccordionTrigger
                sound="click"
                className="rounded-none px-4 py-5 text-[15px] font-medium hover:no-underline sm:text-base md:px-8"
              >
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground px-4 text-sm leading-relaxed sm:text-base md:px-8">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <div className="flex flex-col items-start justify-between gap-3 border-t px-4 py-5 sm:flex-row sm:items-center md:px-8">
          <p className="text-muted-foreground text-sm">
            Something else? Open an issue or come say hi.
          </p>
          <div className="flex gap-2">
            <a
              href={`${LINK.GITHUB}/issues/new`}
              target="_blank"
              rel="noreferrer"
              className="bg-muted/40 hover:bg-muted focus-visible:ring-ring/50 inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors outline-none focus-visible:ring-[3px]"
            >
              <GithubIcon className="size-3.5" />
              New issue
            </a>
            <a
              href={LINK.DISCORD}
              target="_blank"
              rel="noreferrer"
              className="bg-muted/40 hover:bg-muted focus-visible:ring-ring/50 inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors outline-none focus-visible:ring-[3px]"
            >
              <DiscordIcon className="size-3.5" />
              Discord
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>
);
