import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/registry/motion/accordion";

const faqs = [
  {
    answer:
      "Yes. Cancel from Billing and keep access until the end of the period you paid for.",
    question: "Can I cancel anytime?",
    value: "cancel",
  },
  {
    answer:
      "All major cards, Apple Pay and Google Pay. Annual plans can pay by invoice.",
    question: "Which payments do you accept?",
    value: "payment",
  },
  {
    answer: "As many as you like. Viewers are free; you only pay for editors.",
    question: "How many seats can I add?",
    value: "seats",
  },
  {
    answer: "Export every project as JSON or CSV from Settings, then Export.",
    question: "How do I export my data?",
    value: "export",
  },
];

export const AccordionDemo = () => (
  // Fixed height with the list at the top, so opening an answer never
  // re-centres the preview.
  <div className="h-72 w-full max-w-md">
    <Accordion type="single" collapsible defaultValue="cancel">
      {faqs.map((faq) => (
        <AccordionItem key={faq.value} value={faq.value}>
          <AccordionTrigger>{faq.question}</AccordionTrigger>
          <AccordionContent className="text-muted-foreground leading-relaxed">
            {faq.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </div>
);
