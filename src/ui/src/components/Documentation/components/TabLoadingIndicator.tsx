import React from "react";

export function TabLoadingIndicator({ label }: { label: string }) {
  return <div className="docs-tab-loading" role="status" aria-label={label} />;
}
