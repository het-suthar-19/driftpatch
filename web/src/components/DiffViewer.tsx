"use client";

import { ChevronDown } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { Fix } from "@/lib/api/types";

function detectLanguage(file: string): string {
  const ext = file.split(".").pop()?.toLowerCase();
  if (ext === "py") return "python";
  if (ext === "ts" || ext === "tsx") return "typescript";
  if (ext === "js" || ext === "jsx") return "javascript";
  return "text";
}

const codeStyle = {
  margin: 0,
  borderRadius: 0,
  fontSize: "13px",
  lineHeight: "1.5",
};

export function DiffViewer({ fixes }: { fixes: Fix[] }) {
  if (fixes.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold text-foreground">Code Changes</h3>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {fixes.length} file{fixes.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {fixes.map((fix, index) => {
          const language = detectLanguage(fix.file);

          return (
            <Collapsible
              key={fix.file}
              defaultOpen={index === 0}
              className="overflow-hidden rounded-md border border-border"
            >
              <CollapsibleTrigger className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60">
                <div className="min-w-0">
                  <div className="truncate font-mono text-xs font-medium text-foreground">
                    {fix.file}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {fix.changes_made}
                  </div>
                </div>
                <ChevronDown
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[panel-open]:rotate-180"
                  strokeWidth={1.75}
                />
              </CollapsibleTrigger>

              <CollapsibleContent className="border-t border-border">
                <div className="grid grid-cols-1 md:grid-cols-2">
                  <div className="min-w-0 overflow-x-auto border-b border-border md:border-b-0 md:border-r">
                    <div className="bg-muted px-4 py-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Before
                    </div>
                    <SyntaxHighlighter language={language} style={vscDarkPlus} customStyle={codeStyle}>
                      {fix.original_content}
                    </SyntaxHighlighter>
                  </div>
                  <div className="min-w-0 overflow-x-auto">
                    <div className="bg-muted px-4 py-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      After
                    </div>
                    <SyntaxHighlighter language={language} style={vscDarkPlus} customStyle={codeStyle}>
                      {fix.updated_content}
                    </SyntaxHighlighter>
                  </div>
                </div>
                <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
                  {fix.changes_made}
                </p>
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </div>
    </div>
  );
}
