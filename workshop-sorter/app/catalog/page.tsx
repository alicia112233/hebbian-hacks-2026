"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ago, formatDate, imageUrl, isDue, readLocal, useWorkshop, writeLocal } from "../../lib/client";
import { CATEGORIES, type Item } from "../../lib/types";
import { ChevronIcon, ClockIcon, GridIcon, ListIcon, PlusIcon, SearchIcon } from "../icons";
import TopBar from "../top-bar";

type SortKey = "due" | "recent" | "name" | "category" | "count";
type View = "grid" | "list";

const VIEW_PREF = "sorter.catalog-view";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "due", label: "Oldest check first" },
  { key: "recent", label: "Newest check first" },
  { key: "name", label: "Name" },
  { key: "category", label: "Category" },
  { key: "count", label: "Count" },
];

const SortMark = () => (
  <span className="sort-mark" aria-hidden="true">
    <ChevronIcon size={14} />
  </span>
);

function compare(a: Item, b: Item, key: SortKey) {
  switch (key) {
    case "due":
      return (a.lastCheckedAt ?? 0) - (b.lastCheckedAt ?? 0);
    case "recent":
      return (b.lastCheckedAt ?? 0) - (a.lastCheckedAt ?? 0);
    case "name":
      return a.name.localeCompare(b.name);
    case "category":
      return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
    case "count":
      return b.count - a.count;
  }
}

export default function CatalogPage() {
  const router = useRouter();
  const { data } = useWorkshop();
  const [view, setView] = useState<View>("grid");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("due");

  useEffect(() => {
    if (readLocal(VIEW_PREF) === "list") setView("list");
  }, []);

  function chooseView(next: View) {
    setView(next);
    writeLocal(VIEW_PREF, next);
  }

  const items = data?.items ?? [];
  const due = items.filter((i) => isDue(i.lastCheckedAt)).length;
  const units = items.reduce((n, i) => n + i.count, 0);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => !category || i.category === category)
      .filter((i) => !dueOnly || isDue(i.lastCheckedAt))
      .filter(
        (i) =>
          !q ||
          i.name.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q) ||
          i.details.some((d) => d.toLowerCase().includes(q)),
      )
      .sort((a, b) => compare(a, b, sort));
  }, [items, query, category, dueOnly, sort]);

  const ariaSort = (keys: SortKey[]) =>
    keys.includes(sort) ? (sort === "count" || sort === "recent" ? "descending" : "ascending") : undefined;

  return (
    <div className="app">
      <TopBar data={data} />

      <main className="catalog-page">
        <div className="catalog-top">
          <h1>Catalog</h1>
          <p className="stamp-muted">
            {items.length} items · {units} units
            {due > 0 && (
              <>
                {" · "}
                <span className="due-text">{due} due</span>
              </>
            )}
          </p>
          <Link className="pill dark add" href="/">
            <PlusIcon size={18} />
            Register item
          </Link>
        </div>

        <div className="toolbar">
          <label className="search">
            <SearchIcon size={18} />
            <span className="sr-only">Search</span>
            <input type="search" placeholder="Search name, category, detail" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label className="select">
            <span className="sr-only">Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <ChevronIcon size={16} />
          </label>
          <button className="toggle-chip" aria-pressed={dueOnly} onClick={() => setDueOnly((v) => !v)}>
            <ClockIcon size={16} />
            Due{due > 0 ? ` · ${due}` : ""}
          </button>
          <label className="select">
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              {SORTS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
            <ChevronIcon size={16} />
          </label>
          <div className="view-toggle" role="group" aria-label="View">
            <button aria-pressed={view === "grid"} onClick={() => chooseView("grid")}>
              <GridIcon size={17} />
              Grid
            </button>
            <button aria-pressed={view === "list"} onClick={() => chooseView("list")}>
              <ListIcon size={17} />
              List
            </button>
          </div>
        </div>

        {!data ? null : items.length === 0 ? (
          <div className="empty-block">
            <p>No items yet.</p>
            <Link className="pill dark" href="/">
              <PlusIcon size={18} />
              Register the first item
            </Link>
          </div>
        ) : shown.length === 0 ? (
          <div className="empty-block">
            <p>No items match.</p>
            <button
              className="link-btn"
              onClick={() => {
                setQuery("");
                setCategory("");
                setDueOnly(false);
              }}
            >
              Clear filters
            </button>
          </div>
        ) : view === "grid" ? (
          <ul className="grid">
            {shown.map((item) => {
              const itemDue = isDue(item.lastCheckedAt);
              return (
                <li key={item.id}>
                  <Link href={`/items/${item.id}`} className="print" data-due={itemDue || undefined}>
                    <img className="print-photo" src={imageUrl(item.photos[0])} alt="" />
                    <span className="print-cat">{item.category}</span>
                    <span className="print-name">{item.name}</span>
                    <span className="print-meta">
                      <span className="print-count">{item.count}</span>
                      <span className="print-date">
                        {itemDue && <ClockIcon size={14} />}
                        {item.lastCheckedAt ? formatDate(item.lastCheckedAt) : "Never"}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col" className="col-photo">
                    <span className="sr-only">Photo</span>
                  </th>
                  <th scope="col" aria-sort={ariaSort(["name"])}>
                    <button onClick={() => setSort("name")}>
                      Name
                      {ariaSort(["name"]) && <SortMark />}
                    </button>
                  </th>
                  <th scope="col" className="col-cat" aria-sort={ariaSort(["category"])}>
                    <button onClick={() => setSort("category")}>
                      Category
                      {ariaSort(["category"]) && <SortMark />}
                    </button>
                  </th>
                  <th scope="col" className="num" aria-sort={ariaSort(["count"])}>
                    <button onClick={() => setSort("count")}>
                      Count
                      {ariaSort(["count"]) && <SortMark />}
                    </button>
                  </th>
                  <th scope="col" aria-sort={ariaSort(["due", "recent"])}>
                    <button onClick={() => setSort(sort === "due" ? "recent" : "due")}>
                      Last checked
                      {ariaSort(["due", "recent"]) && <SortMark />}
                    </button>
                  </th>
                  <th scope="col" className="col-status">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((item) => {
                  const itemDue = isDue(item.lastCheckedAt);
                  return (
                    <tr key={item.id} data-due={itemDue || undefined} onClick={() => router.push(`/items/${item.id}`)}>
                      <td className="col-photo">
                        <img src={imageUrl(item.photos[0])} alt="" />
                      </td>
                      <td className="col-name">
                        <Link href={`/items/${item.id}`} onClick={(e) => e.stopPropagation()}>
                          {item.name}
                        </Link>
                        <span className="cat-inline">{item.category}</span>
                      </td>
                      <td className="col-cat">{item.category}</td>
                      <td className="num count-cell">{item.count}</td>
                      <td className="date-cell">
                        {item.lastCheckedAt ? formatDate(item.lastCheckedAt) : "Never"}
                        <small>{item.lastCheckedAt ? ago(item.lastCheckedAt) : "not scanned"}</small>
                      </td>
                      <td className="col-status">
                        {itemDue ? (
                          <span className="status due">
                            <ClockIcon size={14} />
                            Due
                          </span>
                        ) : (
                          <span className="status">OK</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
