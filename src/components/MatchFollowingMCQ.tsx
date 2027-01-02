"use client";

import React from "react";
import { Question } from "@/lib/testEngine";
import { compareAnswers } from "@/lib/utils";

interface MatchFollowingMCQProps {
  question: Question;
  selectedOption: string | undefined;
  onSelectOption: (option: string) => void;
  disabled?: boolean;
  correctAnswer?: string;
  isReview?: boolean;
  col1Header?: string;
  col2Header?: string;
}

export default function MatchFollowingMCQ({
  question,
  selectedOption,
  onSelectOption,
  disabled = false,
  correctAnswer,
  isReview = false,
  col1Header,
  col2Header,
}: MatchFollowingMCQProps) {
  const { list_1 = [], list_2 = [], options = [] } = question;
  const h1 = col1Header || "List I";
  const h2 = col2Header || "List II";

  // Auto-detect column labels from options so table markers always match the MCQ options
  const optBlob = options.join(" ");
  const usesPQRS = /\b[PQRS][\-\s\.\):]+\s*(?:\d|[ivxIVX]+|[a-dA-D])/i.test(optBlob);
  const usesNumLeft = !usesPQRS && /\b[1-4][\-\s\.\):]+\s*[A-Za-z]/i.test(optBlob);
  const usesNumRight = /\b[PQRSABCD][\-\s\.\):]+\s*[1-9]\b/i.test(optBlob);
  const usesUpperRomanRight = !usesNumRight && /\b[PQRSABCD][\-\s\.\):]+\s*(?:I|II|III|IV|V)\b/.test(optBlob);

  const getCol1Label = (idx: number) => {
    if (usesPQRS) return String.fromCharCode(80 + idx); // P, Q, R, S
    if (usesNumLeft) return String(idx + 1); // 1, 2, 3, 4
    return String.fromCharCode(65 + idx); // A, B, C, D
  };

  const getCol2Label = (idx: number) => {
    if (usesNumRight) return String(idx + 1); // 1, 2, 3, 4
    if (usesUpperRomanRight) return romanize(idx + 1).toUpperCase(); // I, II, III, IV
    return romanize(idx + 1); // i, ii, iii, iv
  };

  // Find the maximum length to iterate through rows
  const rowCount = Math.max(list_1.length, list_2.length);

  return (
    <div className="space-y-5">
      {/* Exam Style Match-the-Following Table */}
      <div className="overflow-x-auto rounded-2xl border border-border-subtle shadow-xs">
        <table className="w-full border-collapse text-sm md:text-base bg-bg-card transition-colors">
          <thead>
            <tr className="bg-bg-main/80 dark:bg-slate-800/70 border-b border-border-subtle">
              <th className="border-r border-border-subtle p-2.5 md:p-3 text-center font-bold text-text-secondary w-11 md:w-14">#</th>
              <th className="border-r border-border-subtle p-2.5 md:p-3 text-left font-bold text-text-primary">{h1}</th>
              <th className="border-r border-border-subtle p-2.5 md:p-3 text-center font-bold text-text-secondary w-11 md:w-14">#</th>
              <th className="p-2.5 md:p-3 text-left font-bold text-text-primary">{h2}</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rowCount }).map((_, idx) => (
              <tr key={idx} className="border-b last:border-b-0 border-border-subtle hover:bg-bg-main/50 dark:hover:bg-slate-800/30 transition-colors">
                <td className="border-r border-border-subtle p-2.5 md:p-3 font-bold text-teal-600 dark:text-teal-400 text-center bg-bg-main/30">
                  {getCol1Label(idx)}
                </td>
                <td className="border-r border-border-subtle p-2.5 md:p-3 text-text-primary">
                  {list_1[idx] || ""}
                </td>
                <td className="border-r border-border-subtle p-2.5 md:p-3 font-bold text-blue-600 dark:text-blue-400 text-center bg-bg-main/30">
                  {getCol2Label(idx)}
                </td>
                <td className="p-2.5 md:p-3 text-text-primary">
                  {list_2[idx] || ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 mt-4">
        {options.map((opt, idx) => {
          const isSelected = selectedOption === opt;
          const isCorrect = compareAnswers(opt, correctAnswer);
          
          let borderClass = "border-border-subtle hover:border-text-secondary hover:bg-bg-main text-text-secondary hover:text-text-primary";
          let bgClass = "";
          
          if (isReview) {
            if (isCorrect) {
              borderClass = "border-teal-500 bg-teal-50 dark:bg-teal-900/20 text-teal-900 dark:text-teal-100";
            } else if (isSelected && !isCorrect) {
              borderClass = "border-red-500 bg-red-50 dark:bg-red-900/20 text-red-900 dark:text-red-100";
            } else {
              borderClass = "border-border-subtle opacity-50";
            }
          } else if (isSelected) {
            borderClass = "border-accent-main bg-teal-50 dark:bg-teal-900/20 shadow-sm shadow-teal-500/10 text-teal-900 dark:text-teal-100";
          }

          return (
            <button
              key={idx}
              onClick={() => !disabled && onSelectOption(opt)}
              disabled={disabled || isReview}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center space-x-3 ${borderClass} ${disabled && !isReview ? "opacity-60 cursor-not-allowed" : ""}`}
            >
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  isReview ? (isCorrect ? "border-teal-500" : isSelected ? "border-red-500" : "border-border-subtle") : (isSelected ? "border-accent-main" : "border-border-subtle")
                }`}
              >
                {isReview ? (
                  isCorrect ? (
                    <div className="w-2.5 h-2.5 bg-teal-500 rounded-full" />
                  ) : isSelected ? (
                    <div className="w-2.5 h-2.5 bg-red-500 rounded-full" />
                  ) : null
                ) : (
                  isSelected && (
                    <div className="w-2.5 h-2.5 bg-accent-main rounded-full" />
                  )
                )}
              </div>
              <span className="text-sm md:text-base font-medium leading-relaxed">
                ({idx + 1}) {opt}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Helper to convert number to lowercase roman numerals
function romanize(num: number) {
  const lookup: Record<string, number> = {
    iv: 4,
    i: 1,
    v: 5,
    ix: 9,
    x: 10,
    xl: 40,
    l: 50,
    xc: 90,
    c: 100,
    cd: 400,
    d: 500,
    cm: 900,
    m: 1000,
  };
  let roman = "";
  const values = [
    { v: 10, s: "x" },
    { v: 9, s: "ix" },
    { v: 5, s: "v" },
    { v: 4, s: "iv" },
    { v: 1, s: "i" },
  ];
  let n = num;
  for (const { v, s } of values) {
    while (n >= v) {
      roman += s;
      n -= v;
    }
  }
  return roman;
}
