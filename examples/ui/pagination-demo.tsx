"use client";

import * as React from "react";

import { Pagination } from "@/registry/ui/pagination";

const TOTAL = 12;

export const PaginationDemo = () => {
  const [page, setPage] = React.useState(1);
  const [narrow, setNarrow] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      setNarrow((entry?.contentRect.width ?? 0) < 340);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="flex w-full justify-center">
      <Pagination
        total={TOTAL}
        page={page}
        onPageChange={setPage}
        size={narrow ? "sm" : "md"}
        siblings={narrow ? 0 : 1}
      />
    </div>
  );
};
