import React from "react";

export const ELEMENT_TABLE_PAGE_SIZE = 40;

export function ElementTablePagination({
  shown,
  total,
  onMore,
}: {
  shown: number;
  total: number;
  onMore: (focusNext: boolean) => void;
}) {
  const moreButtonRef = React.useRef<HTMLButtonElement>(null);
  const hasMore = shown < total;

  React.useEffect(() => {
    const target = moreButtonRef.current;
    if (!target || !hasMore || typeof IntersectionObserver === "undefined")
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        // Keep a keyboard user's focused button in place until activation.
        if (
          document.activeElement !== target &&
          entries.some((entry) => entry.isIntersecting)
        ) {
          onMore(false);
        }
      },
      { root: target.closest(".docs-main-content"), rootMargin: "160px 0px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, onMore]);

  if (total <= ELEMENT_TABLE_PAGE_SIZE) return null;

  return (
    <div className="element-table__pagination">
      <span role="status">
        Showing {shown} of {total} matching rows
      </span>
      {hasMore && (
        <button type="button" ref={moreButtonRef} onClick={() => onMore(true)}>
          Show more rows
        </button>
      )}
    </div>
  );
}
