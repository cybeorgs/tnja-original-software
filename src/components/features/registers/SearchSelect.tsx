"use client";

import React, { useEffect, useId, useRef, useState } from 'react';
import { Asterisk, Check, ChevronDown, Search } from 'lucide-react';

export interface SearchOption {
  value: string;
  label: string;
  /** Second line, e.g. the ID and district */
  detail?: string;
  /** Also searched but never shown, e.g. a mobile number */
  keywords?: string;
  /** Shown before the label */
  icon?: React.ReactNode;
}

interface Props {
  label: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  options: SearchOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  /** Adds a first choice that clears the field */
  noneLabel?: string;
  /** Lets the user keep a typed name that isn't in the list */
  allowTyped?: boolean;
}

const MAX_SHOWN = 50;

/** A dropdown with a search box inside, for lists too long to scroll. */
export default function SearchSelect({
  label, required, optional, hint, options, value, onChange, placeholder, searchPlaceholder, emptyText, noneLabel, allowTyped,
}: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = options.find((o) => o.value === value);
  const shownValue = selected?.label ?? (allowTyped ? value : "") ?? "";

  const typed = query.trim();
  const q = typed.toLowerCase();
  const matches = q ? options.filter((o) => `${o.label} ${o.detail ?? ""} ${o.keywords ?? ""}`.toLowerCase().includes(q)) : options;
  const choices: SearchOption[] = [
    ...(noneLabel && !q ? [{ value: "", label: noneLabel }] : []),
    ...matches.slice(0, MAX_SHOWN),
    ...(allowTyped && typed.length >= 2 && !matches.some((o) => o.label.toLowerCase() === q) ? [{ value: typed, label: `Use "${typed}"` }] : []),
  ];

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };

  const choose = (next: string) => {
    onChange(next);
    close();
    buttonRef.current?.focus();
  };

  useEffect(() => {
    if (open) listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (choices.length) setActive((active + (e.key === "ArrowDown" ? 1 : choices.length - 1)) % choices.length);
    } else if (e.key === "Enter") {
      e.preventDefault(); // never submits the form
      if (choices[active]) choose(choices[active].value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
      buttonRef.current?.focus();
    }
  };

  // Leaving the field keeps a typed name, so it isn't lost by clicking elsewhere.
  const handleBlur = (e: React.FocusEvent) => {
    if (!open || rootRef.current?.contains(e.relatedTarget as Node | null)) return;
    if (allowTyped && typed.length >= 2) onChange(typed);
    close();
  };

  return (
    <div ref={rootRef} onBlur={handleBlur} className="relative flex flex-col gap-2 w-full">
      <span id={`${id}-label`} className="text-sm font-semibold text-slate-800 flex items-center gap-1">
        {label}
        {required && <Asterisk size={10} className="text-red-500 stroke-[4px]" />}
        {optional && <span className="font-normal text-gray-400">(optional)</span>}
      </span>
      <div className="relative">
        <button
          ref={buttonRef}
          id={`${id}-button`}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={`${id}-label ${id}-button`}
          // Safari doesn't focus a clicked button, so closing is left to this click and not to blur
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => (open ? close() : setOpen(true))}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-white border border-slate-300 rounded-full text-[20px] focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15 transition-all"
        >
          <span className="flex min-w-0 items-center gap-3">
            {selected?.icon}
            <span className={`truncate text-left ${shownValue || noneLabel ? "text-gray-700" : "text-gray-400"}`}>
              {shownValue || noneLabel || placeholder}
              {selected?.detail && <span className="text-base text-gray-500"> · {selected.detail}</span>}
            </span>
          </span>
          <ChevronDown size={18} className={`shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>

        {open && (
          <div className="absolute z-50 top-full left-0 right-0 mt-2 p-3 bg-white border border-slate-200 rounded-2xl shadow-xl">
            <div className="relative mb-2">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-orange pointer-events-none" />
              <input
                autoFocus
                role="combobox"
                aria-expanded
                aria-controls={`${id}-list`}
                aria-activedescendant={choices[active] ? `${id}-${active}` : undefined}
                aria-label={searchPlaceholder}
                autoComplete="off"
                maxLength={100}
                value={query}
                placeholder={searchPlaceholder}
                onChange={(e) => { setQuery(e.target.value); setActive(0); }}
                onKeyDown={handleKeyDown}
                className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-300 text-lg text-gray-900 focus:outline-none focus:border-brand-orange placeholder:text-gray-400"
              />
            </div>
            {/* Keeps the focus in the search box while the list is clicked or scrolled */}
            <ul ref={listRef} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} onMouseDown={(e) => e.preventDefault()} className="max-h-72 overflow-y-auto">
              {choices.map((choice, i) => (
                <li
                  key={`${choice.value}-${i}`}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={choice.value === value}
                  data-active={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(choice.value)}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl cursor-pointer ${i === active ? "bg-orange-50" : ""}`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    {choice.icon}
                    <span className="min-w-0">
                      <span className="block text-lg font-semibold text-gray-900 break-words">{choice.label}</span>
                      {choice.detail && <span className="block text-sm text-gray-500">{choice.detail}</span>}
                    </span>
                  </span>
                  {choice.value === value && <Check size={18} className="shrink-0 text-brand-orange" />}
                </li>
              ))}
            </ul>
            {matches.length === 0 && <p className="px-4 py-2.5 text-base text-gray-500">{emptyText}</p>}
            {matches.length > MAX_SHOWN && <p className="px-4 pt-2 text-sm text-gray-500">Showing the first {MAX_SHOWN}. Type to find more.</p>}
          </div>
        )}
      </div>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
