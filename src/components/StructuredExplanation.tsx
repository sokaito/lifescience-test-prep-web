"use client";

import React from "react";
import { ClipboardList, CheckCircle2, XCircle, Sparkles, BookOpen, GitBranch, Lightbulb } from "lucide-react";

interface StudySheetSections {
  isStudySheet: boolean;
  officialAnswer: string;
  topic: string;
  conceptBasics: string;
  visualMap: string;
  correctPoints: string[];
  incorrectPoints: string[];
  revisionPoints: string[];
  memoryTrick: string;
  extraLines: string[];
}

interface SolutionStructure {
  conceptText: string;
  studySheet: StudySheetSections | null;
  givenData: string[];
  formulas: string[];
  steps: { title: string; text: string; math?: string }[];
  interpretation: string;
  finalAnswer: string;
  examTip: string;
  source: string;
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, "").trim();
}

function parseStudySheet(conceptText: string): StudySheetSections | null {
  const hasStudyMarkers =
    /✅\s*Correct Answer Explanation:|Concept Basics:|Why Other Options Are Incorrect:/i.test(conceptText);

  if (!hasStudyMarkers) return null;

  const sheet: StudySheetSections = {
    isStudySheet: true,
    officialAnswer: "",
    topic: "",
    conceptBasics: "",
    visualMap: "",
    correctPoints: [],
    incorrectPoints: [],
    revisionPoints: [],
    memoryTrick: "",
    extraLines: [],
  };

  const lines = conceptText
    .replace(/<\/?ul>/gi, "\n")
    .replace(/<li>/gi, "\n• ")
    .replace(/<\/li>/gi, "")
    .split("\n");
  let mode:
    | "none"
    | "basics"
    | "visual"
    | "correct"
    | "incorrect"
    | "revision"
    | "memory"
    | "statement" = "none";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const plain = stripTags(line);

    if (/^✅\s*Correct Answer Explanation\s*:?$/i.test(plain)) {
      mode = "correct";
      continue;
    }
    if (/^Official Answer\s*:/i.test(plain)) {
      sheet.officialAnswer = line.replace(/^(?:<[^>]+>)*\s*Official Answer\s*:\s*/i, "").trim();
      continue;
    }
    if (/^Topic\s*:/i.test(plain)) {
      sheet.topic = plain.replace(/^Topic\s*:\s*/i, "").trim();
      continue;
    }
    if (/^(?:Concept Basics(?:\s*\([^)]*\))?|Step-by-Step Solution\s*&\s*Concept Breakdown)\s*:/i.test(plain)) {
      mode = "basics";
      const rest = line
        .replace(/^(?:<[^>]+>)*\s*(?:Concept Basics(?:\s*\([^)]*\))?|Step-by-Step Solution\s*&\s*Concept Breakdown)\s*:\s*(?:<\/[^>]+>)?\s*/i, "")
        .trim();
      if (rest) sheet.conceptBasics = rest;
      continue;
    }
    if (/^Visual\s*\/\s*Mind Map\s*:/i.test(plain)) {
      mode = "visual";
      const rest = line.replace(/^(?:<[^>]+>)*\s*Visual\s*\/\s*Mind Map\s*:\s*(?:<\/[^>]+>)?\s*/i, "").trim();
      if (rest) sheet.visualMap = rest;
      continue;
    }
    if (/^Statement Check\s*:/i.test(plain)) {
      mode = "statement";
      continue;
    }
    if (/^❌\s*Why Other Options Are Incorrect\s*:?$/i.test(plain)) {
      mode = "incorrect";
      continue;
    }
    if (/^(?:Quick Revision Notes|Key Revision Points|Key Concepts\s*&\s*Takeaways)\s*:/i.test(plain)) {
      mode = "revision";
      const rest = line
        .replace(/^(?:<[^>]+>)*\s*(?:Quick Revision Notes|Key Revision Points|Key Concepts\s*&\s*Takeaways)\s*:\s*(?:<\/[^>]+>)?\s*/i, "")
        .trim();
      if (rest) sheet.revisionPoints.push(rest.replace(/^[•\-✓]\s*/, ""));
      continue;
    }
    if (/^Memory Trick\s*:/i.test(plain)) {
      mode = "memory";
      const rest = line.replace(/^(?:<[^>]+>)*\s*Memory Trick\s*:\s*(?:<\/[^>]+>)?\s*/i, "").trim();
      if (rest) sheet.memoryTrick = rest;
      continue;
    }

    const bulletClean = line.replace(/^[•\-]\s*/, "").trim();

    if (mode === "basics") {
      // If a bullet inside basics looks like the correct option line, route it to correctPoints
      if (/^•\s*<b[^>]*>Option/i.test(line) || /^•\s*Option\s*\(/i.test(plain)) {
        mode = "correct";
        sheet.correctPoints.push(bulletClean);
      } else {
        sheet.conceptBasics = sheet.conceptBasics ? `${sheet.conceptBasics}\n${line}` : line;
      }
    } else if (mode === "visual") {
      if (/^•\s*<b[^>]*>Option/i.test(line) || /^•\s*Option\s*\(/i.test(plain)) {
        mode = "correct";
        sheet.correctPoints.push(bulletClean);
      } else {
        sheet.visualMap = sheet.visualMap ? `${sheet.visualMap}\n${line}` : line;
      }
    } else if (mode === "statement") {
      sheet.extraLines.push(bulletClean);
    } else if (mode === "correct") {
      sheet.correctPoints.push(bulletClean);
    } else if (mode === "incorrect") {
      sheet.incorrectPoints.push(bulletClean);
    } else if (mode === "revision") {
      sheet.revisionPoints.push(bulletClean.replace(/^[✓✔]\s*/, ""));
    } else if (mode === "memory") {
      sheet.memoryTrick = sheet.memoryTrick ? `${sheet.memoryTrick} ${line}` : line;
    } else {
      sheet.extraLines.push(bulletClean);
    }
  }

  return sheet;
}

function renderVisualFlowchart(visualText: string) {
  // Split single-line arrow chains into clean flowchart nodes if it's a chain like A → B → C
  const lines = visualText.split("\n").map(l => l.trim()).filter(Boolean);
  if (lines.length === 1 && lines[0].includes("→") && !lines[0].includes("<br>")) {
    const nodes = lines[0].split("→").map(n => n.trim()).filter(Boolean);
    if (nodes.length >= 2 && nodes.length <= 6) {
      return (
        <div className="flex flex-col items-center gap-1.5 py-1">
          {nodes.map((node, i) => (
            <React.Fragment key={i}>
              <div
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-800/70 text-center text-xs md:text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-xs"
                dangerouslySetInnerHTML={{ __html: node }}
              />
              {i < nodes.length - 1 && (
                <span className="text-indigo-500 dark:text-indigo-400 font-black text-sm leading-none select-none">
                  ↓
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      );
    }
  }

  return (
    <div
      className="text-slate-700 dark:text-slate-200 text-xs md:text-sm leading-relaxed whitespace-pre-wrap font-mono bg-white/80 dark:bg-slate-900/80 border border-indigo-100 dark:border-slate-800 rounded-xl p-3 overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: visualText }}
    />
  );
}

export default function StructuredExplanation({ explanation }: { explanation: string }) {
  if (!explanation) return null;

  const parseSolution = (text: string): SolutionStructure => {
    const structure: SolutionStructure = {
      conceptText: "",
      studySheet: null,
      givenData: [],
      formulas: [],
      steps: [],
      interpretation: "",
      finalAnswer: "",
      examTip: "",
      source: "",
    };

    const hasTags = /\[CONCEPT\]|\[GIVEN\]|\[FORMULA\]|\[STEPS\]|\[INTERPRETATION\]|\[ANSWER\]|\[TIP\]/i.test(text);

    if (hasTags) {
      const sections = text.split(/\[(CONCEPT|GIVEN|FORMULA|STEPS|INTERPRETATION|ANSWER|TIP|SOURCE)\]/i);

      for (let i = 1; i < sections.length; i += 2) {
        const tag = sections[i].toUpperCase();
        const content = sections[i + 1].trim();
        if (!content) continue;

        switch (tag) {
          case "CONCEPT":
            structure.conceptText = content;
            structure.studySheet = parseStudySheet(content);
            break;
          case "GIVEN":
            structure.givenData = content
              .split("\n")
              .map(s => s.trim())
              .filter(Boolean)
              .map(s => s.replace(/^•\s*/, "").trim());
            break;
          case "FORMULA":
            structure.formulas = content.split("||").map(s => s.trim()).filter(Boolean);
            break;
          case "STEPS": {
            const stepBlocks = content.split(/Step\s*(\d+)\s*:\s*/i);
            for (let j = 1; j < stepBlocks.length; j += 2) {
              const stepBody = stepBlocks[j + 1].trim();
              if (!stepBody) continue;
              const lines = stepBody.split("\n");
              const title = lines[0].trim();
              const math = lines.slice(1).join("\n").trim();
              structure.steps.push({ title, text: "", math: math || undefined });
            }
            break;
          }
          case "INTERPRETATION":
            structure.interpretation = content;
            break;
          case "ANSWER":
            structure.finalAnswer = content;
            break;
          case "TIP":
            structure.examTip = content;
            break;
          case "SOURCE":
            structure.source = content;
            break;
        }
      }
      return structure;
    }

    // Fallback plain-text parser
    let cleaned = text.replace(/\r\n/g, "\n").trim();
    cleaned = cleaned.replace(/^[\t\s•\-\*]/gm, "•");
    const lines = cleaned.split("\n");
    const paragraphs: string[] = [];
    let currentParagraph = "";

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        if (currentParagraph) {
          paragraphs.push(currentParagraph.trim());
          currentParagraph = "";
        }
        continue;
      }
      const isNewBlock =
        /^(?:Source|Note|Warning|Tip|Exam Tip|Given|Formula|Step \d+|Therefore|Hence|Thus|However|Unlike|In contrast|kcat\s*=|\bE\s*=|\b[a-zA-Z]+\s*=\s*)/i.test(line) ||
        /^•/.test(line);

      if (isNewBlock) {
        if (currentParagraph) paragraphs.push(currentParagraph.trim());
        currentParagraph = line;
      } else if (currentParagraph) {
        const lastChar = currentParagraph.trim().slice(-1);
        const isMathContinuation =
          /^[=\+\-\*\/]/.test(line) || /^[=\+\-\*\/]/.test(lastChar) || (/\d$/.test(lastChar) && /^\d/.test(line));
        currentParagraph += (isMathContinuation ? "\n" : " ") + line;
      } else {
        currentParagraph = line;
      }
    }
    if (currentParagraph) paragraphs.push(currentParagraph.trim());

    for (const para of paragraphs) {
      const lowerPara = para.toLowerCase();
      if (lowerPara.startsWith("source:")) {
        structure.source = para.replace(/^source\s*:\s*/i, "").trim();
      } else if (lowerPara.startsWith("exam tip:") || lowerPara.startsWith("tip:") || lowerPara.startsWith("note:")) {
        structure.examTip = para.replace(/^(?:exam tip|tip|note)\s*:\s*/i, "").trim();
      } else if (para.length > 35) {
        structure.conceptText = structure.conceptText ? `${structure.conceptText}\n\n${para}` : para;
      }
    }

    return structure;
  };

  const s = parseSolution(explanation);
  const sheet = s.studySheet;

  return (
    <div className="w-full bg-white dark:bg-slate-900 border-2 border-blue-300 dark:border-slate-700 rounded-3xl p-5 md:p-7 shadow-sm space-y-5 transition-all duration-300 animate-in fade-in">
      {/* Whiteboard / Study-Sheet Top Banner */}
      {sheet ? (
        <div className="flex flex-col items-center text-center pb-4 border-b-2 border-slate-200 dark:border-slate-800 space-y-2">
          <div className="inline-block px-6 py-1.5 rounded-full border-2 border-blue-600 dark:border-blue-400 bg-blue-50/60 dark:bg-blue-950/30">
            <h3 className="font-black text-base md:text-xl tracking-tight text-blue-700 dark:text-blue-300">
              {sheet.topic || "Concept Study Sheet"}
            </h3>
          </div>
          {sheet.officialAnswer && (
            <div className="text-xs md:text-sm font-semibold text-slate-600 dark:text-slate-300">
              Official Answer:{" "}
              <span dangerouslySetInnerHTML={{ __html: sheet.officialAnswer }} />
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center space-x-2.5 pb-4 border-b border-blue-200 dark:border-slate-800">
          <ClipboardList className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="font-black text-lg uppercase tracking-wider text-blue-700 dark:text-blue-400">SOLUTION</h3>
        </div>
      )}

      {/* Study-Sheet Structured Grid (Whiteboard / Notebook Style) */}
      {sheet ? (
        <div className="space-y-4">
          {/* Row 1: Concept Basics + Visual Flowchart */}
          {(sheet.conceptBasics || sheet.visualMap) && (
            <div className={`grid grid-cols-1 ${sheet.conceptBasics && sheet.visualMap ? "md:grid-cols-2" : ""} gap-4`}>
              {sheet.conceptBasics && (
                <div className="bg-sky-50/50 dark:bg-sky-950/15 border-2 border-sky-200 dark:border-sky-900/60 rounded-2xl p-4 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border border-blue-500 dark:border-blue-400 bg-white dark:bg-slate-900">
                    <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span className="font-bold text-xs md:text-sm text-blue-700 dark:text-blue-300">
                      What is the Concept?
                    </span>
                  </div>
                  <p
                    className="text-slate-700 dark:text-slate-200 text-xs md:text-sm leading-relaxed whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{ __html: sheet.conceptBasics }}
                  />
                </div>
              )}

              {sheet.visualMap && (
                <div className="bg-indigo-50/50 dark:bg-indigo-950/15 border-2 border-indigo-200 dark:border-indigo-900/60 rounded-2xl p-4 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border border-indigo-500 dark:border-indigo-400 bg-white dark:bg-slate-900">
                    <GitBranch className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span className="font-bold text-xs md:text-sm text-indigo-700 dark:text-indigo-300">
                      Visual / Quick Flowchart
                    </span>
                  </div>
                  {renderVisualFlowchart(sheet.visualMap)}
                </div>
              )}
            </div>
          )}

          {/* Optional Statement Check */}
          {sheet.extraLines.length > 0 && (
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Statement / Point Check
              </span>
              <ul className="space-y-1.5 text-xs md:text-sm text-slate-700 dark:text-slate-200">
                {sheet.extraLines.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-blue-500 font-bold shrink-0">•</span>
                    <span dangerouslySetInnerHTML={{ __html: item }} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Row 2: Side-by-Side Comparison (Correct vs Incorrect Options) */}
          {(sheet.correctPoints.length > 0 || sheet.incorrectPoints.length > 0) && (
            <div className={`grid grid-cols-1 ${sheet.correctPoints.length > 0 && sheet.incorrectPoints.length > 0 ? "md:grid-cols-2" : ""} gap-4`}>
              {sheet.correctPoints.length > 0 && (
                <div className="bg-emerald-50/50 dark:bg-emerald-950/15 border-2 border-emerald-300 dark:border-emerald-900/70 rounded-2xl p-4 space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-400 dark:border-emerald-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="font-extrabold text-xs md:text-sm" style={{ color: "#16a34a" }}>
                      Why Correct
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs md:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {sheet.correctPoints.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-black text-emerald-600 dark:text-emerald-400 shrink-0 select-none">✓</span>
                        <span dangerouslySetInnerHTML={{ __html: pt }} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {sheet.incorrectPoints.length > 0 && (
                <div className="bg-rose-50/50 dark:bg-rose-950/15 border-2 border-rose-300 dark:border-rose-900/70 rounded-2xl p-4 space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 border border-rose-400 dark:border-rose-700">
                    <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span className="font-extrabold text-xs md:text-sm" style={{ color: "#dc2626" }}>
                      Why Other Options Are Incorrect
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs md:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {sheet.incorrectPoints.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-black text-rose-600 dark:text-rose-400 shrink-0 select-none">✗</span>
                        <span dangerouslySetInnerHTML={{ __html: pt }} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Row 3: Quick Revision Notes + Memory Trick */}
          {(sheet.revisionPoints.length > 0 || sheet.memoryTrick) && (
            <div className={`grid grid-cols-1 ${sheet.revisionPoints.length > 0 && sheet.memoryTrick ? "md:grid-cols-2" : ""} gap-4`}>
              {sheet.revisionPoints.length > 0 && (
                <div className="bg-teal-50/40 dark:bg-teal-950/15 border-2 border-teal-200 dark:border-teal-900/60 rounded-2xl p-4 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border border-teal-500 dark:border-teal-400 bg-white dark:bg-slate-900">
                    <span className="text-xs select-none">📌</span>
                    <span className="font-bold text-xs md:text-sm text-teal-700 dark:text-teal-300">
                      Quick Revision Notes
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs md:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {sheet.revisionPoints.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-bold text-teal-600 dark:text-teal-400 shrink-0 select-none">✓</span>
                        <span dangerouslySetInnerHTML={{ __html: pt }} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {sheet.memoryTrick && (
                <div className="bg-purple-50/50 dark:bg-purple-950/15 border-2 border-purple-200 dark:border-purple-900/60 rounded-2xl p-4 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border border-purple-500 dark:border-purple-400 bg-white dark:bg-slate-900">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                    <span className="font-bold text-xs md:text-sm text-purple-700 dark:text-purple-300">
                      Mnemonic / Memory Trick
                    </span>
                  </div>
                  <p
                    className="text-slate-700 dark:text-slate-200 text-xs md:text-sm leading-relaxed font-medium"
                    dangerouslySetInnerHTML={{ __html: sheet.memoryTrick }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Fallback Concept Box for legacy explanations */
        s.conceptText && (
          <div className="bg-blue-50/20 dark:bg-blue-950/5 border border-blue-100 dark:border-slate-800 rounded-2xl p-5 space-y-2">
            <h4 className="flex items-center font-bold text-blue-700 dark:text-blue-400 text-sm tracking-tight gap-2">
              <span className="text-base select-none">🧠</span> Concept / Explanation
            </h4>
            <p
              className="text-slate-600 dark:text-slate-300 text-xs md:text-sm leading-relaxed whitespace-pre-wrap font-normal"
              dangerouslySetInnerHTML={{ __html: s.conceptText }}
            />
          </div>
        )
      )}

      {/* Given & Formula Two-Column Grid */}
      {(s.givenData.length > 0 || s.formulas.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {s.givenData.length > 0 && (
            <div className="bg-green-50/10 dark:bg-emerald-950/5 border border-green-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              <h4 className="flex items-center font-bold text-green-700 dark:text-green-400 text-sm tracking-tight gap-2">
                <span>📋</span> Given Data / Information
              </h4>
              <ul className="space-y-1.5 text-xs md:text-sm text-slate-700 dark:text-slate-300 font-medium">
                {s.givenData.map((data, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-slate-400 shrink-0 select-none">•</span>
                    <span dangerouslySetInnerHTML={{ __html: data }} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {s.formulas.length > 0 && (
            <div className="bg-amber-50/10 dark:bg-amber-950/5 border border-amber-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              <h4 className="flex items-center font-bold text-amber-700 dark:text-amber-400 text-sm tracking-tight gap-2">
                <span>⚖️</span> Formula / Principle Used
              </h4>
              <div
                className="py-3 px-4 bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-800 rounded-xl text-center text-sm md:text-base text-slate-800 dark:text-slate-200 shadow-xs flex items-center justify-center font-semibold"
                dangerouslySetInnerHTML={{ __html: s.formulas[0] }}
              />
              {s.formulas[1] && (
                <p
                  className="text-xs text-slate-500 dark:text-slate-400 leading-normal mt-2"
                  dangerouslySetInnerHTML={{ __html: s.formulas[1] }}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Stepwise Solution */}
      {s.steps.length > 0 && (
        <div className="bg-purple-50/20 dark:bg-purple-950/10 border-2 border-purple-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
          <h4 className="flex items-center font-bold text-purple-700 dark:text-purple-400 text-sm tracking-tight gap-2">
            <span>📋</span> Stepwise Solution
          </h4>
          <div className="flex flex-col">
            {s.steps.map((step, idx) => {
              const isLast = idx === s.steps.length - 1;
              return (
                <div key={idx} className="flex items-stretch">
                  <div className="flex flex-col items-center mr-3.5">
                    <div className="w-6 h-6 rounded-full bg-purple-600 text-white font-bold text-xs flex items-center justify-center shadow-xs shrink-0 select-none">
                      {idx + 1}
                    </div>
                    {!isLast && (
                      <div className="w-0.5 border-l-2 border-dashed border-purple-200 dark:border-purple-900/50 flex-1 my-1.5" />
                    )}
                  </div>
                  <div className="flex-1 pb-4 space-y-1.5">
                    <h5
                      className="font-bold text-purple-800 dark:text-purple-300 text-xs md:text-sm pt-0.5 leading-snug"
                      dangerouslySetInnerHTML={{ __html: step.title }}
                    />
                    {step.math && (
                      <div
                        className="p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl text-xs md:text-sm text-slate-800 dark:text-slate-200 shadow-xs overflow-x-auto max-w-full font-medium"
                        dangerouslySetInnerHTML={{ __html: step.math }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Biological Interpretation */}
      {s.interpretation && (
        <div className="bg-blue-50/20 dark:bg-blue-950/5 border border-blue-100 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
          <h4 className="flex items-center font-bold text-blue-700 dark:text-blue-400 text-sm tracking-tight gap-2">
            <span className="text-base select-none">🔍</span> Biological Interpretation / Logic
          </h4>
          <p
            className="text-slate-600 dark:text-slate-300 text-xs md:text-sm leading-relaxed font-normal italic"
            dangerouslySetInnerHTML={{ __html: s.interpretation }}
          />
        </div>
      )}

      {/* Final Answer */}
      <div className="bg-emerald-50/30 dark:bg-emerald-950/10 border-2 border-emerald-300 dark:border-emerald-900/70 rounded-2xl p-4 space-y-2 flex flex-col justify-center items-center">
        <h4 className="flex items-center justify-center font-black text-emerald-700 dark:text-emerald-400 text-xs uppercase tracking-widest gap-2">
          <span>✅</span> Final Answer
        </h4>
        <div className="flex justify-center w-full">
          <div
            className="inline-block py-2.5 px-6 bg-white dark:bg-slate-900 border-2 border-emerald-500 dark:border-emerald-700 rounded-xl font-bold text-base md:text-xl text-blue-700 dark:text-blue-300 shadow-xs text-center min-w-[180px]"
            dangerouslySetInnerHTML={{ __html: s.finalAnswer || "Correct Answer Confirmed" }}
          />
        </div>
      </div>

      {/* High-Yield Exam Tip Footer Banner */}
      {s.examTip && (
        <div className="bg-amber-100/70 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-800 rounded-2xl px-4 py-3 flex items-center gap-3 text-xs md:text-sm text-amber-950 dark:text-amber-200">
          <Lightbulb className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <div className="flex-1">
            <span className="font-black uppercase tracking-wider text-[11px] text-amber-800 dark:text-amber-300 mr-2">
              HIGH YIELD EXAM TIP:
            </span>
            <span className="font-medium" dangerouslySetInnerHTML={{ __html: s.examTip }} />
          </div>
        </div>
      )}

      {/* Source Reference Badge */}
      {s.source && (
        <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-[10px] md:text-xs">
          <span className="text-slate-500 font-black uppercase tracking-widest opacity-60 mr-1 select-none">Source:</span>
          <span className="px-2.5 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full text-slate-700 dark:text-slate-300 font-bold">
            {s.source}
          </span>
        </div>
      )}
    </div>
  );
}
