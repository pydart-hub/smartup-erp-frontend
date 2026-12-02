"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { Clock, ChevronDown, ChevronUp } from "lucide-react";

export interface TimePreset {
  label: string;
  value: string; // "HH:mm" in 24-hr format
}

export interface InteractiveTimePickerProps {
  value: string; // "HH:mm" (e.g. "17:00") or ""
  onChange: (val: string) => void;
  size?: "sm" | "md";
  className?: string;
  presets?: TimePreset[];
  disabled?: boolean;
}

interface ParsedTime12 {
  hour: string;
  minute: string;
  period: "AM" | "PM";
}

function parse24To12(value: string): ParsedTime12 {
  if (value && value.includes(":")) {
    const [hStr, mStr] = value.split(":");
    const h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    if (!isNaN(h) && h >= 0 && h <= 23) {
      const period: "AM" | "PM" = h >= 12 ? "PM" : "AM";
      const h12 = h % 12 === 0 ? 12 : h % 12;
      const min = isNaN(m) ? 0 : Math.max(0, Math.min(59, m));
      return {
        hour: h12.toString().padStart(2, "0"),
        minute: min.toString().padStart(2, "0"),
        period,
      };
    }
  }
  return { hour: "", minute: "", period: "PM" };
}

function to24HourString(h12: number, min: number, period: "AM" | "PM"): string {
  let h24 = h12 % 12;
  if (period === "PM") h24 += 12;
  const clampedMin = Math.max(0, Math.min(59, min));
  return `${h24.toString().padStart(2, "0")}:${clampedMin.toString().padStart(2, "0")}`;
}

function parseFlexibleTimePaste(
  text: string,
  fallbackPeriod: "AM" | "PM"
): ParsedTime12 | null {
  const match = text.trim().match(/^(\d{1,2})\s*:?\s*(\d{2})?\s*(am|pm)?$/i);
  if (!match) return null;

  let h = parseInt(match[1], 10);
  const m = match[2] ? parseInt(match[2], 10) : 0;
  const explicitPeriod = match[3]?.toUpperCase() as "AM" | "PM" | undefined;

  if (isNaN(h) || isNaN(m) || m > 59) return null;

  let period: "AM" | "PM" = explicitPeriod ?? fallbackPeriod;
  if (!explicitPeriod) {
    if (h === 0) {
      h = 12;
      period = "AM";
    } else if (h >= 13 && h <= 23) {
      h -= 12;
      period = "PM";
    } else if (h > 23) {
      return null;
    }
  } else {
    if (h === 0) h = 12;
    if (h > 12) return null;
  }

  return {
    hour: h.toString().padStart(2, "0"),
    minute: m.toString().padStart(2, "0"),
    period,
  };
}

export function InteractiveTimePicker({
  value,
  onChange,
  size = "sm",
  className = "",
  disabled = false,
}: InteractiveTimePickerProps) {
  const initial = parse24To12(value);

  const [hourDraft, setHourDraft] = useState(initial.hour);
  const [minDraft, setMinDraft] = useState(initial.minute);
  const [period, setPeriod] = useState<"AM" | "PM">(initial.period);
  const [hasFocus, setHasFocus] = useState(false);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const hourRef = useRef<HTMLInputElement>(null);
  const minRef = useRef<HTMLInputElement>(null);
  const periodRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Ref-backed values prevent stale closures when .focus() triggers onBlur synchronously
  const latestHourRef = useRef(initial.hour);
  const latestMinRef = useRef(initial.minute);
  const latestPeriodRef = useRef<"AM" | "PM">(initial.period);

  // Tracks whether the next typed digit replaces the segment's current value
  const freshHourRef = useRef(true);
  const freshMinRef = useRef(true);

  const updateHour = useCallback((next: string) => {
    latestHourRef.current = next;
    setHourDraft(next);
  }, []);

  const updateMin = useCallback((next: string) => {
    latestMinRef.current = next;
    setMinDraft(next);
  }, []);

  const updatePeriod = useCallback((next: "AM" | "PM") => {
    latestPeriodRef.current = next;
    setPeriod(next);
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync local drafts when external value changes and neither input is actively focused
  useEffect(() => {
    const active = document.activeElement;
    if (active === hourRef.current || active === minRef.current) return;
    const next = parse24To12(value);
    updateHour(next.hour);
    updateMin(next.minute);
    updatePeriod(next.period);
  }, [value, updateHour, updateMin, updatePeriod]);

  const commitTime = useCallback(
    (hStr: string, mStr: string, p: "AM" | "PM") => {
      if (!hStr && !mStr) {
        onChange("");
        return;
      }
      const hNum = parseInt(hStr, 10);
      if (isNaN(hNum) || hNum < 1 || hNum > 12) return;
      const mNum = mStr ? Math.max(0, Math.min(59, parseInt(mStr, 10) || 0)) : 0;
      onChange(to24HourString(hNum, mNum, p));
    },
    [onChange]
  );

  const stepHour = useCallback(
    (delta: 1 | -1) => {
      const current = parseInt(latestHourRef.current, 10) || 12;
      const next =
        delta === 1
          ? current >= 12
            ? 1
            : current + 1
          : current <= 1
          ? 12
          : current - 1;
      const padded = next.toString().padStart(2, "0");
      const nextMin = latestMinRef.current || "00";
      updateHour(padded);
      if (!latestMinRef.current) updateMin(nextMin);
      freshHourRef.current = true;
      commitTime(padded, nextMin, latestPeriodRef.current);
    },
    [commitTime, updateHour, updateMin]
  );

  const stepMinute = useCallback(
    (delta: number) => {
      const current = parseInt(latestMinRef.current, 10) || 0;
      const next = (current + delta + 60) % 60;
      const padded = next.toString().padStart(2, "0");
      const nextHour = latestHourRef.current || "12";
      updateMin(padded);
      if (!latestHourRef.current) updateHour(nextHour);
      freshMinRef.current = true;
      commitTime(nextHour, padded, latestPeriodRef.current);
    },
    [commitTime, updateHour, updateMin]
  );

  const processHourDigit = useCallback(
    (digit: string) => {
      const d = parseInt(digit, 10);
      if (isNaN(d)) return;

      const curMin = latestMinRef.current;
      const curPeriod = latestPeriodRef.current;

      if (freshHourRef.current) {
        if (d >= 2 && d <= 9) {
          const padded = `0${d}`;
          const nextMin = curMin || "00";
          updateHour(padded);
          if (!curMin) updateMin(nextMin);
          freshHourRef.current = true;
          commitTime(padded, nextMin, curPeriod);
          freshMinRef.current = true;
          minRef.current?.focus();
          minRef.current?.select();
        } else {
          // 0 or 1: wait for a possible second digit
          updateHour(digit);
          freshHourRef.current = false;
        }
        return;
      }

      // Second digit of hour
      const curHour = latestHourRef.current;
      let hNum = parseInt(`${curHour}${digit}`, 10);
      let nextPeriod = curPeriod;

      if (hNum === 0) {
        hNum = 12;
      } else if (hNum >= 13 && hNum <= 23) {
        hNum -= 12;
        nextPeriod = "PM";
        updatePeriod(nextPeriod);
      } else if (hNum > 23) {
        hNum = 12;
      }

      const padded = hNum.toString().padStart(2, "0");
      const nextMin = curMin || "00";
      updateHour(padded);
      if (!curMin) updateMin(nextMin);
      freshHourRef.current = true;
      commitTime(padded, nextMin, nextPeriod);
      freshMinRef.current = true;
      minRef.current?.focus();
      minRef.current?.select();
    },
    [commitTime, updateHour, updateMin, updatePeriod]
  );

  const processMinDigit = useCallback(
    (digit: string) => {
      const d = parseInt(digit, 10);
      if (isNaN(d)) return;

      const curHour = latestHourRef.current;
      const curPeriod = latestPeriodRef.current;

      if (freshMinRef.current) {
        if (d >= 6 && d <= 9) {
          const padded = `0${d}`;
          const nextHour = curHour || "12";
          updateMin(padded);
          if (!curHour) updateHour(nextHour);
          freshMinRef.current = true;
          commitTime(nextHour, padded, curPeriod);
          periodRef.current?.focus();
        } else {
          // 0-5: wait for second digit
          updateMin(digit);
          freshMinRef.current = false;
        }
        return;
      }

      // Second digit of minute
      const curMin = latestMinRef.current;
      const combined = Math.min(59, parseInt(`${curMin}${digit}`, 10));
      const padded = combined.toString().padStart(2, "0");
      const nextHour = curHour || "12";
      updateMin(padded);
      if (!curHour) updateHour(nextHour);
      freshMinRef.current = true;
      commitTime(nextHour, padded, curPeriod);
      periodRef.current?.focus();
    },
    [commitTime, updateHour, updateMin]
  );

  // Fallback for mobile / IME keyboards where e.key may be "Unidentified"
  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputData = (e.nativeEvent as InputEvent).data;
    if (inputData && /^\d+$/.test(inputData)) {
      for (const ch of inputData) {
        processHourDigit(ch);
      }
      return;
    }
    const raw = e.target.value.replace(/\D/g, "");
    if (raw === "") {
      updateHour("");
      freshHourRef.current = true;
      if (!latestMinRef.current) onChange("");
      return;
    }
    processHourDigit(raw.slice(-1));
  };

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputData = (e.nativeEvent as InputEvent).data;
    if (inputData && /^\d+$/.test(inputData)) {
      for (const ch of inputData) {
        processMinDigit(ch);
      }
      return;
    }
    const raw = e.target.value.replace(/\D/g, "");
    if (raw === "") {
      updateMin("");
      freshMinRef.current = true;
      if (!latestHourRef.current) onChange("");
      return;
    }
    processMinDigit(raw.slice(-1));
  };

  const handleHourBlur = () => {
    setHasFocus(false);
    freshHourRef.current = true;

    const curHour = latestHourRef.current;
    const curMin = latestMinRef.current;
    const curPeriod = latestPeriodRef.current;

    if (!curHour) {
      if (curMin) {
        const fallback = parse24To12(value).hour || "12";
        updateHour(fallback);
        commitTime(fallback, curMin, curPeriod);
      }
      return;
    }

    if (curHour.length === 2) {
      const hNum = parseInt(curHour, 10);
      if (hNum >= 1 && hNum <= 12) return;
    }

    let hNum = parseInt(curHour, 10);
    if (isNaN(hNum) || hNum < 1) hNum = 12;
    if (hNum > 12) hNum = 12;
    const padded = hNum.toString().padStart(2, "0");
    const nextMin = curMin ? curMin.padStart(2, "0") : "00";
    updateHour(padded);
    if (!curMin) updateMin(nextMin);
    commitTime(padded, nextMin, curPeriod);
  };

  const handleMinBlur = () => {
    setHasFocus(false);
    freshMinRef.current = true;

    const curHour = latestHourRef.current;
    const curMin = latestMinRef.current;
    const curPeriod = latestPeriodRef.current;

    if (!curMin) {
      if (curHour) {
        updateMin("00");
        commitTime(curHour, "00", curPeriod);
      }
      return;
    }

    if (curMin.length === 2) {
      const mNum = parseInt(curMin, 10);
      if (mNum >= 0 && mNum <= 59) return;
    }

    const mNum = Math.min(59, Math.max(0, parseInt(curMin, 10) || 0));
    const padded = mNum.toString().padStart(2, "0");
    updateMin(padded);
    if (curHour) commitTime(curHour, padded, curPeriod);
  };

  const setPeriodAndCommit = (nextP: "AM" | "PM") => {
    updatePeriod(nextP);
    if (latestHourRef.current) {
      commitTime(latestHourRef.current, latestMinRef.current || "00", nextP);
    }
  };

  const handleTogglePeriod = () => {
    if (disabled) return;
    setPeriodAndCommit(latestPeriodRef.current === "AM" ? "PM" : "AM");
  };

  const handleHourKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      processHourDigit(e.key);
      return;
    }
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      updateHour("");
      freshHourRef.current = true;
      if (!latestMinRef.current) onChange("");
      return;
    }
    if (e.key === "a" || e.key === "A") {
      e.preventDefault();
      setPeriodAndCommit("AM");
      return;
    }
    if (e.key === "p" || e.key === "P") {
      e.preventDefault();
      setPeriodAndCommit("PM");
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      stepHour(e.key === "ArrowUp" ? 1 : -1);
      return;
    }
    if (e.key === "ArrowRight" || e.key === ":") {
      e.preventDefault();
      freshMinRef.current = true;
      minRef.current?.focus();
      minRef.current?.select();
    }
  };

  const handleMinKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      processMinDigit(e.key);
      return;
    }
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      if (latestMinRef.current === "") {
        freshHourRef.current = true;
        hourRef.current?.focus();
        hourRef.current?.select();
      } else {
        updateMin("");
        freshMinRef.current = true;
        if (!latestHourRef.current) onChange("");
      }
      return;
    }
    if (e.key === "a" || e.key === "A") {
      e.preventDefault();
      setPeriodAndCommit("AM");
      return;
    }
    if (e.key === "p" || e.key === "P") {
      e.preventDefault();
      setPeriodAndCommit("PM");
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const step = e.shiftKey ? 5 : 1;
      stepMinute(e.key === "ArrowUp" ? step : -step);
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      freshHourRef.current = true;
      hourRef.current?.focus();
      hourRef.current?.select();
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      periodRef.current?.focus();
    }
  };

  const handlePeriodKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === "a" || e.key === "A") {
      e.preventDefault();
      setPeriodAndCommit("AM");
    } else if (e.key === "p" || e.key === "P") {
      e.preventDefault();
      setPeriodAndCommit("PM");
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      handleTogglePeriod();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      freshMinRef.current = true;
      minRef.current?.focus();
      minRef.current?.select();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    const result = parseFlexibleTimePaste(pasted, latestPeriodRef.current);
    if (!result) return;
    e.preventDefault();
    updateHour(result.hour);
    updateMin(result.minute);
    updatePeriod(result.period);
    freshHourRef.current = true;
    freshMinRef.current = true;
    commitTime(result.hour, result.minute, result.period);
  };

  const toggleDropdown = () => {
    if (disabled) return;
    if (!dropdownOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const dropdownWidth = 216;
      const estimatedHeight = 132;
      const left = Math.min(
        rect.left,
        window.innerWidth - dropdownWidth - 12
      );
      const openUpward =
        rect.bottom + 6 + estimatedHeight > window.innerHeight &&
        rect.top - 6 - estimatedHeight > 8;
      setPopoverPos({
        top: openUpward ? rect.top - estimatedHeight - 6 : rect.bottom + 6,
        left: Math.max(12, left),
      });
    }
    setDropdownOpen((prev) => !prev);
  };

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setDropdownOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [dropdownOpen]);

  const isMd = size === "md";
  const spinnerHour = hourDraft ? parseInt(hourDraft, 10) : "--";
  const spinnerMin = minDraft ? minDraft.padStart(2, "0") : "--";

  return (
    <div
      ref={containerRef}
      className={`inline-flex items-center border transition-all bg-surface ${
        isMd
          ? "h-9 px-2 gap-1 rounded-[10px] text-xs sm:text-sm"
          : "h-7 px-1 gap-0.5 rounded-[6px] text-[11px]"
      } ${
        hasFocus || dropdownOpen
          ? "border-primary ring-1 ring-primary/30"
          : "border-border-input hover:border-primary/50"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""} ${className}`}
    >
      <Clock
        className={`${
          isMd ? "h-3.5 w-3.5 mr-0.5" : "h-3 w-3 mr-0.5"
        } text-primary flex-shrink-0`}
      />

      {/* Hour Input */}
      <input
        ref={hourRef}
        type="text"
        inputMode="numeric"
        disabled={disabled}
        value={hourDraft}
        placeholder="--"
        aria-label="Hour"
        onFocus={(e) => {
          setHasFocus(true);
          freshHourRef.current = true;
          e.currentTarget.select();
        }}
        onMouseUp={(e) => {
          e.preventDefault();
          freshHourRef.current = true;
          e.currentTarget.select();
        }}
        onBlur={handleHourBlur}
        onChange={handleHourChange}
        onKeyDown={handleHourKeyDown}
        onPaste={handlePaste}
        className={`${
          isMd ? "w-6 text-xs sm:text-sm" : "w-[18px] text-[11px]"
        } bg-transparent text-center font-bold text-text-primary placeholder:text-text-tertiary focus:outline-none focus:bg-primary/10 rounded tabular-nums`}
      />

      <span className="text-text-tertiary font-bold select-none leading-none">
        :
      </span>

      {/* Minute Input */}
      <input
        ref={minRef}
        type="text"
        inputMode="numeric"
        disabled={disabled}
        value={minDraft}
        placeholder="--"
        aria-label="Minute"
        onFocus={(e) => {
          setHasFocus(true);
          freshMinRef.current = true;
          e.currentTarget.select();
        }}
        onMouseUp={(e) => {
          e.preventDefault();
          freshMinRef.current = true;
          e.currentTarget.select();
        }}
        onBlur={handleMinBlur}
        onChange={handleMinChange}
        onKeyDown={handleMinKeyDown}
        onPaste={handlePaste}
        className={`${
          isMd ? "w-6 text-xs sm:text-sm" : "w-[18px] text-[11px]"
        } bg-transparent text-center font-bold text-text-primary placeholder:text-text-tertiary focus:outline-none focus:bg-primary/10 rounded tabular-nums`}
      />

      {/* AM / PM Toggle */}
      <button
        ref={periodRef}
        type="button"
        disabled={disabled}
        onClick={handleTogglePeriod}
        onKeyDown={handlePeriodKeyDown}
        title="Click or press A/P to switch AM/PM"
        className={`rounded font-bold transition-colors cursor-pointer select-none focus:outline-none focus:ring-1 focus:ring-primary/50 ${
          isMd ? "px-1.5 py-0.5 text-[10px] ml-0.5" : "px-1 py-0 text-[9px] ml-0.5"
        } ${
          period === "PM"
            ? "bg-primary/15 text-primary hover:bg-primary/25"
            : "bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 hover:bg-amber-200/70"
        }`}
      >
        {period}
      </button>

      {/* Dropdown Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={toggleDropdown}
        title="Choose hour and minute"
        aria-label="Open time chooser"
        aria-expanded={dropdownOpen}
        className={`flex items-center justify-center rounded text-text-tertiary hover:text-primary hover:bg-surface-muted transition-colors cursor-pointer ${
          isMd ? "p-0.5 ml-0.5" : "p-0"
        }`}
      >
        <ChevronDown
          className={`${isMd ? "h-3.5 w-3.5" : "h-3 w-3"} transition-transform ${
            dropdownOpen ? "rotate-180 text-primary" : ""
          }`}
        />
      </button>

      {/* Dropdown Time Stepper Popover */}
      {mounted &&
        dropdownOpen &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: `${popoverPos.top}px`, left: `${popoverPos.left}px` }}
            className="fixed z-50 w-[216px] bg-surface border border-border-card rounded-xl shadow-xl p-3 text-text-primary select-none"
          >
            {/* Hour : Minute Spinner + AM/PM Radio */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {/* Hour Column */}
                <div className="flex flex-col w-[46px] border border-border-input rounded-md overflow-hidden bg-surface">
                  <button
                    type="button"
                    onClick={() => stepHour(1)}
                    aria-label="Increase hour"
                    className="h-6 flex items-center justify-center text-text-tertiary hover:text-primary hover:bg-surface-muted border-b border-border-light transition-colors cursor-pointer"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <div className="h-9 flex items-center justify-center text-base font-bold text-text-primary tabular-nums">
                    {spinnerHour}
                  </div>
                  <button
                    type="button"
                    onClick={() => stepHour(-1)}
                    aria-label="Decrease hour"
                    className="h-6 flex items-center justify-center text-text-tertiary hover:text-primary hover:bg-surface-muted border-t border-border-light transition-colors cursor-pointer"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="text-base font-bold text-text-tertiary">:</span>

                {/* Minute Column */}
                <div className="flex flex-col w-[46px] border border-border-input rounded-md overflow-hidden bg-surface">
                  <button
                    type="button"
                    onClick={() => stepMinute(1)}
                    aria-label="Increase minute"
                    className="h-6 flex items-center justify-center text-text-tertiary hover:text-primary hover:bg-surface-muted border-b border-border-light transition-colors cursor-pointer"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <div className="h-9 flex items-center justify-center text-base font-bold text-text-primary tabular-nums">
                    {spinnerMin}
                  </div>
                  <button
                    type="button"
                    onClick={() => stepMinute(-1)}
                    aria-label="Decrease minute"
                    className="h-6 flex items-center justify-center text-text-tertiary hover:text-primary hover:bg-surface-muted border-t border-border-light transition-colors cursor-pointer"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* AM / PM Radio Buttons */}
              <div className="flex flex-col gap-2 pl-1">
                {(["AM", "PM"] as const).map((p) => {
                  const selected = period === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPeriodAndCommit(p)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
                    >
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                          selected
                            ? "border-primary"
                            : "border-border-input"
                        }`}
                      >
                        {selected && (
                          <span className="w-2 h-2 rounded-full bg-primary" />
                        )}
                      </span>
                      <span className={selected ? "text-text-primary font-bold" : "text-text-tertiary"}>
                        {p}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
