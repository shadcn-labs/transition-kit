"use client";

import {
  BrushIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderClosedIcon,
  LanguagesIcon,
  ListChecksIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  ChatGptIcon,
  ClaudeIcon,
  GeminiIcon,
  GrokIcon,
} from "@/components/icons";
import {
  PromptComposer,
  PromptComposerAttach,
  PromptComposerFile,
  PromptComposerImage,
  PromptComposerMentions,
  PromptComposerTray,
  PromptComposerUsage,
} from "@/registry/motion/prompt-composer";
import type { PromptComposerOption } from "@/registry/motion/prompt-composer";
import {
  PromptInputBody,
  PromptInputModelSelect,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTool,
  PromptInputToolbar,
  PromptInputTools,
} from "@/registry/motion/prompt-input";

type Kind = "pdf" | "folder" | "sheet" | "doc";

type Item =
  | {
      id: string;
      kind: Kind;
      name: string;
      tokens: number;
      progress?: number;
    }
  | {
      id: string;
      kind: "image";
      name: string;
      src: string;
      tokens: number;
      progress?: number;
    };

const TYPES: Record<Kind, { label: string; icon: ReactNode }> = {
  doc: {
    icon: <FileTextIcon className="text-sky-600 dark:text-sky-400" />,
    label: "Document",
  },
  folder: {
    icon: (
      <FolderClosedIcon className="fill-amber-400/40 text-amber-500 dark:text-amber-400" />
    ),
    label: "Folder",
  },
  pdf: {
    icon: <FileTextIcon className="text-red-500 dark:text-red-400" />,
    label: "PDF",
  },
  sheet: {
    icon: (
      <FileSpreadsheetIcon className="text-emerald-600 dark:text-emerald-400" />
    ),
    label: "Spreadsheet",
  },
};

const initial: Item[] = [
  {
    id: "brief",
    kind: "pdf",
    name: "Spring campaign brief.pdf",
    tokens: 9400,
  },
  {
    id: "sunset",
    kind: "image",
    name: "sunset-cover.jpg",
    src: "/images/motion/coast-sunset.webp",
    tokens: 1600,
  },
  {
    id: "interviews",
    kind: "folder",
    name: "Customer interviews",
    tokens: 96_000,
  },
  {
    id: "budget",
    kind: "sheet",
    name: "Media budget Q2",
    tokens: 38_000,
  },
];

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
    limit: 200_000,
    tags: ["Reasoning", "Vision"],
    value: "claude-opus",
  },
  {
    context: "1M",
    description: "Balanced speed and smarts for everyday tasks",
    group: "Anthropic",
    icon: claude,
    label: "Claude Sonnet 5.5",
    limit: 1_000_000,
    tags: ["Reasoning", "Vision"],
    value: "claude-sonnet",
  },
  {
    context: "200K",
    description: "Fastest Claude for quick edits",
    group: "Anthropic",
    icon: claude,
    label: "Claude Haiku 5.5",
    limit: 200_000,
    tags: ["Vision"],
    value: "claude-haiku",
  },
  {
    context: "400K",
    description: "Reasoning model for deep analysis",
    group: "OpenAI",
    icon: openai,
    label: "GPT-5",
    limit: 400_000,
    tags: ["Reasoning", "Vision"],
    value: "gpt-5",
  },
  {
    context: "400K",
    description: "Smaller, faster GPT-5",
    group: "OpenAI",
    icon: openai,
    label: "GPT-5 mini",
    limit: 400_000,
    tags: ["Vision"],
    value: "gpt-5-mini",
  },
  {
    context: "1M",
    description: "Long context and strong multimodal input",
    group: "Google",
    icon: gemini,
    label: "Gemini 2.5 Pro",
    limit: 1_000_000,
    tags: ["Reasoning", "Vision"],
    value: "gemini-pro",
  },
  {
    context: "1M",
    description: "Fast multimodal model",
    group: "Google",
    icon: gemini,
    label: "Gemini 2.5 Flash",
    limit: 1_000_000,
    tags: ["Vision"],
    value: "gemini-flash",
  },
  {
    context: "256K",
    description: "Reasoning model with live search",
    group: "xAI",
    icon: grok,
    label: "Grok 4",
    limit: 256_000,
    tags: ["Reasoning", "Search"],
    value: "grok-4",
  },
];

const kindOf = (file: File): Kind => {
  if (/\.(?:csv|xlsx?|numbers)$/iu.test(file.name)) {
    return "sheet";
  }
  if (file.type === "application/pdf") {
    return "pdf";
  }
  return "doc";
};

const useUploads = () => {
  const timers = useRef(new Set<ReturnType<typeof setInterval>>());
  useEffect(() => {
    const active = timers.current;
    return () => {
      for (const timer of active) {
        clearInterval(timer);
      }
    };
  }, []);
  return useCallback((onProgress: (progress: number) => void) => {
    let progress = 0;
    const timer = setInterval(() => {
      progress = Math.min(100, progress + 5 + Math.random() * 14);
      onProgress(progress);
      if (progress >= 100) {
        clearInterval(timer);
        timers.current.delete(timer);
      }
    }, 220);
    timers.current.add(timer);
  }, []);
};

const COMMANDS: PromptComposerOption[] = [
  {
    description: "Key points",
    icon: <ListChecksIcon />,
    label: "Summarize",
    value: "summarize",
  },
  {
    description: "Tone and clarity",
    icon: <BrushIcon />,
    label: "Rewrite",
    value: "rewrite",
  },
  {
    description: "Any language",
    icon: <LanguagesIcon />,
    label: "Translate",
    value: "translate",
  },
];

const thumb = (src: string) => <img src={src} alt="" draggable={false} />;

export const PromptComposerDemo = () => {
  const [items, setItems] = useState(initial);
  const [prompt, setPrompt] = useState("");
  const [tool, setTool] = useState("summarize");
  const [model, setModel] = useState("claude-opus");
  const [loading, setLoading] = useState(false);
  const [rejected, setRejected] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const urls = useRef(new Map<string, string>());
  const reply = useRef(0);
  const upload = useUploads();

  useEffect(() => {
    const created = urls.current;
    return () => {
      clearTimeout(reply.current);
      for (const url of created.values()) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  useEffect(() => {
    if (!rejected) {
      return;
    }
    const timer = setTimeout(() => setRejected(null), 2600);
    return () => clearTimeout(timer);
  }, [rejected]);

  const addFiles = (files: File[]) => {
    for (const file of files) {
      const id = crypto.randomUUID();
      const tokens = Math.min(
        60_000,
        Math.max(800, Math.round(file.size / 140))
      );
      let item: Item;
      if (file.type.startsWith("image/")) {
        const src = URL.createObjectURL(file);
        urls.current.set(id, src);
        item = { id, kind: "image", name: file.name, progress: 0, src, tokens };
      } else {
        item = {
          id,
          kind: kindOf(file),
          name: file.name,
          progress: 0,
          tokens,
        };
      }
      setItems((current) => [...current, item]);
      upload((progress) =>
        setItems((current) =>
          current.map((entry) =>
            entry.id === id ? { ...entry, progress } : entry
          )
        )
      );
    }
  };

  const remove = (id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
    const url = urls.current.get(id);
    if (url) {
      setTimeout(() => URL.revokeObjectURL(url), 600);
      urls.current.delete(id);
    }
  };

  const uploading = items.some(
    (item) => item.progress !== undefined && item.progress < 100
  );

  const mentions = useMemo<PromptComposerOption[]>(
    () =>
      items.map((item) =>
        item.kind === "image"
          ? {
              description: "Image",
              icon: thumb(item.src),
              label: item.name,
              value: item.id,
            }
          : {
              description: TYPES[item.kind].label,
              icon: TYPES[item.kind].icon,
              label: item.name,
              value: item.id,
            }
      ),
    [items]
  );

  const limit = models.find((option) => option.value === model)?.limit ?? 0;
  const used =
    items.reduce(
      (total, item) => total + (item.tokens * (item.progress ?? 100)) / 100,
      0
    ) + Math.ceil(prompt.length / 4);

  return (
    <div ref={root} className="flex w-full max-w-xl flex-col gap-2 pt-24">
      <PromptComposer
        value={prompt}
        onValueChange={setPrompt}
        loading={loading}
        allowEmpty={items.length > 0 && !uploading}
        maxSize={25 * 1024 * 1024}
        onFiles={addFiles}
        onReject={(files) =>
          setRejected(
            `${files[0]?.name ?? "That file"} is over 25 MB, so it wasn't attached.`
          )
        }
        onSubmit={() => {
          setPrompt("");
          setLoading(true);
          reply.current = window.setTimeout(() => setLoading(false), 2400);
        }}
        onStop={() => {
          clearTimeout(reply.current);
          setLoading(false);
        }}
      >
        <PromptComposerTray>
          {items.map((item) =>
            item.kind === "image" ? (
              <PromptComposerImage
                key={item.id}
                name={item.name}
                src={item.src}
                alt={item.name}
                progress={item.progress}
                onRemove={() => remove(item.id)}
              />
            ) : (
              <PromptComposerFile
                key={item.id}
                name={item.name}
                icon={TYPES[item.kind].icon}
                progress={item.progress}
                onRemove={() => remove(item.id)}
              />
            )
          )}
        </PromptComposerTray>
        <PromptInputBody>
          <PromptInputTextarea
            aria-label="Prompt"
            placeholder="Ask anything, @ to mention a file, / for commands"
          />
          <PromptComposerMentions
            mentions={mentions}
            mentionsLabel="Attached files"
            commands={COMMANDS}
            onCommand={setTool}
          />
          <PromptInputToolbar>
            <PromptComposerAttach />
            <PromptInputTools
              aria-label="Task"
              value={tool}
              onValueChange={setTool}
            >
              {COMMANDS.map((command) => (
                <PromptInputTool
                  key={command.value}
                  value={command.value}
                  label={command.label}
                >
                  {command.icon}
                </PromptInputTool>
              ))}
            </PromptInputTools>
            <PromptInputModelSelect
              models={models}
              value={model}
              onValueChange={setModel}
            />
            <PromptComposerUsage used={used} limit={limit} />
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInputBody>
      </PromptComposer>
      <p
        aria-live="polite"
        className="text-muted-foreground min-h-5 px-3 text-center text-xs"
      >
        {rejected ?? "Drop or paste files onto the box to attach them."}
      </p>
    </div>
  );
};
