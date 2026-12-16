"use client";

import {
  BrushIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderClosedIcon,
  LanguagesIcon,
  ListChecksIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  ChatGptIcon,
  ClaudeIcon,
  GeminiIcon,
  GrokIcon,
} from "@/components/icons";
import {
  PromptInput,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputFileButton,
  PromptInputModelSelect,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTool,
  PromptInputToolbar,
  PromptInputTools,
} from "@/registry/motion/prompt-input";

interface Attachment {
  id: string;
  name: string;
  icon: ReactNode;
}

const tile = (className: string, icon: ReactNode) => (
  <span className={`grid size-5 place-items-center rounded-[5px] ${className}`}>
    {icon}
  </span>
);

const doc = tile(
  "bg-sky-500/12 text-sky-600 dark:text-sky-400",
  <FileTextIcon className="size-3.5!" />
);
const folder = tile(
  "bg-amber-400/20 text-amber-600 dark:text-amber-400",
  <FolderClosedIcon className="size-3.5! fill-current/30" />
);
const sheet = tile(
  "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  <FileSpreadsheetIcon className="size-3.5!" />
);
const photo = (src: string) => (
  <img src={src} alt="" draggable={false} loading="lazy" />
);

const initial: Attachment[] = [
  {
    icon: photo("/images/motion/coast-harbour.webp"),
    id: "harbour",
    name: "harbour-hero.jpg",
  },
  { icon: doc, id: "notes", name: "launch-notes.docx" },
  { icon: folder, id: "research", name: "Q3 research" },
  { icon: sheet, id: "pricing", name: "pricing-tiers.csv" },
];

const iconFor = (file: File) => {
  if (file.type.startsWith("image/")) {
    return photo(URL.createObjectURL(file));
  }
  if (/\.(?:csv|xlsx?|numbers)$/iu.test(file.name)) {
    return sheet;
  }
  return doc;
};

const claude = <ClaudeIcon className="text-[#D97757]" />;
const openai = <ChatGptIcon />;
const gemini = <GeminiIcon className="text-[#3186FF]" />;
const grok = <GrokIcon />;

const models = [
  {
    context: "200K",
    description: "Flagship model for complex, multi-step work",
    group: "Anthropic",
    icon: claude,
    label: "Claude Opus 5.5",
    tags: ["Reasoning", "Vision"],
    value: "claude-opus",
  },
  {
    context: "1M",
    description: "Balanced speed and smarts for everyday tasks",
    group: "Anthropic",
    icon: claude,
    label: "Claude Sonnet 5.5",
    tags: ["Reasoning", "Vision"],
    value: "claude-sonnet",
  },
  {
    context: "200K",
    description: "Fastest Claude for quick edits",
    group: "Anthropic",
    icon: claude,
    label: "Claude Haiku 5.5",
    tags: ["Vision"],
    value: "claude-haiku",
  },
  {
    context: "400K",
    description: "Reasoning model for deep analysis",
    group: "OpenAI",
    icon: openai,
    label: "GPT-5",
    tags: ["Reasoning", "Vision"],
    value: "gpt-5",
  },
  {
    context: "400K",
    description: "Smaller, faster GPT-5",
    group: "OpenAI",
    icon: openai,
    label: "GPT-5 mini",
    tags: ["Vision"],
    value: "gpt-5-mini",
  },
  {
    context: "1M",
    description: "Long context and strong multimodal input",
    group: "Google",
    icon: gemini,
    label: "Gemini 2.5 Pro",
    tags: ["Reasoning", "Vision"],
    value: "gemini-pro",
  },
  {
    context: "1M",
    description: "Fast multimodal model",
    group: "Google",
    icon: gemini,
    label: "Gemini 2.5 Flash",
    tags: ["Vision"],
    value: "gemini-flash",
  },
  {
    context: "256K",
    description: "Reasoning model with live search",
    group: "xAI",
    icon: grok,
    label: "Grok 4",
    tags: ["Reasoning", "Search"],
    value: "grok-4",
  },
];

export const PromptInputDemo = () => {
  const [attachments, setAttachments] = useState(initial);
  const [prompt, setPrompt] = useState("");
  const [tool, setTool] = useState("rewrite");
  const [model, setModel] = useState("claude-sonnet");
  const [loading, setLoading] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const remove = (id: string) =>
    setAttachments((current) => current.filter((item) => item.id !== id));

  return (
    <div className="@container flex w-full max-w-xl flex-col pt-24">
      <PromptInput
        value={prompt}
        onValueChange={setPrompt}
        loading={loading}
        allowEmpty={attachments.length > 0}
        onSubmit={() => {
          setPrompt("");
          setLoading(true);
          timer.current = window.setTimeout(() => setLoading(false), 2400);
        }}
        onStop={() => {
          clearTimeout(timer.current);
          setLoading(false);
        }}
      >
        <PromptInputAttachments>
          {attachments.map((item) => (
            <PromptInputAttachment
              key={item.id}
              name={item.name}
              icon={item.icon}
              onRemove={() => remove(item.id)}
            />
          ))}
        </PromptInputAttachments>
        <PromptInputBody>
          <PromptInputTextarea
            aria-label="Prompt"
            placeholder="Describe what you'd like to change..."
          />
          <PromptInputToolbar>
            <PromptInputFileButton
              onFiles={(files) =>
                setAttachments((current) => [
                  ...current,
                  ...files.map((file) => ({
                    icon: iconFor(file),
                    id: crypto.randomUUID(),
                    name: file.name,
                  })),
                ])
              }
            />
            <PromptInputTools
              aria-label="Task"
              value={tool}
              onValueChange={setTool}
            >
              <PromptInputTool value="rewrite" label="Rewrite">
                <BrushIcon />
              </PromptInputTool>
              <PromptInputTool value="summarize" label="Summarize">
                <ListChecksIcon />
              </PromptInputTool>
              <PromptInputTool value="translate" label="Translate">
                <LanguagesIcon />
              </PromptInputTool>
            </PromptInputTools>
            <PromptInputModelSelect
              models={models}
              value={model}
              onValueChange={setModel}
              className="@max-[26rem]:hidden"
            />
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInputBody>
      </PromptInput>
    </div>
  );
};
