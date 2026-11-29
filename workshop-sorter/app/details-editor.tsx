"use client";

import { useState } from "react";
import { XIcon } from "./icons";

const MAX_DETAILS = 6;

/** Editable list of short item details: chips with remove, Enter or comma adds. */
export default function DetailsEditor({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [text, setText] = useState("");

  function add() {
    const t = text.trim().replace(/,$/, "");
    if (t && !value.includes(t)) onChange([...value, t].slice(0, MAX_DETAILS));
    setText("");
  }

  return (
    <div className="chips-edit">
      {value.length > 0 && (
        <ul>
          {value.map((d, i) => (
            <li key={d}>
              <span>{d}</span>
              <button type="button" aria-label={`Remove ${d}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <XIcon size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {value.length < MAX_DETAILS && (
        <input
          id={id}
          value={text}
          maxLength={40}
          placeholder={value.length ? "Add detail, press Enter" : "Brand, size, material… press Enter"}
          onChange={(e) => setText(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            } else if (e.key === "Backspace" && !text && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
        />
      )}
    </div>
  );
}
