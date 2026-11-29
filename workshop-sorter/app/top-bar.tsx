"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isDue } from "../lib/client";
import type { Snapshot } from "../lib/types";
import { ClockIcon, GridIcon, HistoryIcon, PhoneIcon, ScanIcon } from "./icons";

export default function TopBar({ data, children }: { data: Snapshot | null; children?: React.ReactNode }) {
  const path = usePathname();
  const due = data?.items.filter((i) => isDue(i.lastCheckedAt)).length ?? 0;
  const alerts = data?.alerts.length ?? 0;
  const inCatalog = path === "/catalog" || path.startsWith("/items/");

  return (
    <header className="bar">
      <Link href="/" className="brand">
        Workshop
      </Link>
      <nav className="nav" aria-label="Main">
        <Link href="/" aria-current={path === "/" ? "page" : undefined}>
          <ScanIcon size={17} />
          Station
        </Link>
        <Link href="/catalog" aria-current={inCatalog ? "page" : undefined}>
          <GridIcon size={17} />
          Catalog
          {due > 0 && (
            <span className="count-badge" title={`${due} due for a check`}>
              <ClockIcon size={12} />
              {due}
              <span className="sr-only"> due</span>
            </span>
          )}
        </Link>
        <Link href="/logs" aria-current={path === "/logs" ? "page" : undefined}>
          <HistoryIcon size={17} />
          Logs
        </Link>
        <Link href="/phone" aria-current={path === "/phone" ? "page" : undefined}>
          <PhoneIcon size={17} />
          Manager
          {alerts > 0 && (
            <span className="count-badge">
              {alerts}
              <span className="sr-only"> alerts</span>
            </span>
          )}
        </Link>
      </nav>
      {children && <div className="bar-tools">{children}</div>}
    </header>
  );
}
