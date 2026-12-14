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
      "transition-kit is an open-source shadcn registry of animated React components in two libraries. View Transition components, theme transitions and page transitions are built on React's <ViewTransition>; the Motion library is a second set of components built with Motion (formerly Framer Motion), with Pro components and blocks on the way. The shadcn CLI copies each one into your project, so you own the code.",
    question: "What is transition-kit?",
  },
  {
    answer:
      "The View Transition components and the theme and page transitions need React 19.3 or newer: they are built on React's <ViewTransition>, startTransition and addTransitionType, so React decides what to snapshot and when. Motion components work on React 19.",
    question: "Which React version do I need?",
  },
  {
    answer:
      "Not for the View Transition components: they run on the browser's View Transitions API, coordinated by React, with no runtime beyond React itself. Motion components use the motion package, which the shadcn CLI installs for you.",
    question: "Do I need an animation library?",
  },
  {
    answer:
      "Pick the one that fits your stack. View Transition components need React 19.3 and add no animation library. Motion components are built with motion/react, so they suit projects that already use Motion or want springs, gestures and layout animation. Both install the same way and mix freely.",
    question: "View Transitions or Motion: which should I use?",
  },
  {
    answer:
      "Add the @transition-kit registry to components.json, then run npx shadcn@latest add @transition-kit/<name>. View Transition cores and components install to components/transitions/, Motion components to components/motion/, and each style's CSS is merged into your global stylesheet.",
    question: "How do I install a transition?",
  },
  {
    answer:
      "In browsers without the View Transitions API, React applies every update instantly with no errors. With prefers-reduced-motion, nothing travels: the core CSS handles it, so individual styles never have to.",
    question: "What happens in unsupported browsers or with reduced motion?",
  },
  {
    answer:
      "Yes. Every free component, theme and page transition is MIT licensed and maintained by Shadcn Labs. transition-kit Pro adds premium components under a license that also covers commercial and client work.",
    question: "Is it free to use in commercial projects?",
  },
  {
    answer:
      "Pro is a set of premium components built on the same cores. Each one has a free live preview in the docs; a Pro, Lifetime or Team license gives you the source, installed with the shadcn CLI using your API key.",
    question: "What is transition-kit Pro?",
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
