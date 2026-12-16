import { useState, useMemo } from "react";
import Stat from "./components/Stat";
import Detail from "./components/Detail";
import Field from "./components/Field";

const parseLines = (raw) =>
  raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

const cleanPath = (line) => line.replace(/^"+|"+$/g, "").trim();

const filenameFromPath = (p) =>
  p
    .split("\\")
    .pop()
    .replace(/\.csv$/i, "")
    .trim();

const toKey = (name) => {
  const clean = name.toLowerCase().replace(/\s+/g, " ").trim();

  // Expect "surname, first ..." — split on first comma
  const commaIdx = clean.indexOf(",");
  if (commaIdx === -1) return clean; // no comma → compare whole string

  const surname = clean.slice(0, commaIdx).trim();
  const given =
    clean
      .slice(commaIdx + 1)
      .trim()
      .split(" ")[0] || "";

  return `${surname}, ${given}`;
};

export default function Comparator() {
  const [pathsRaw, setPathsRaw] = useState("");
  const [summaryRaw, setSummaryRaw] = useState("");

  const result = useMemo(() => {
    const files = parseLines(pathsRaw).map((raw) => {
      const path = cleanPath(raw);
      const name = filenameFromPath(path);
      return { path, name, key: toKey(name) };
    });

    const summary = parseLines(summaryRaw).map((raw) => {
      const name = raw.replace(/^"+|"+$/g, "").trim();
      return { name, key: toKey(name) };
    });

    const filesByKey = new Map();
    files.forEach((f) => {
      if (!filesByKey.has(f.key)) filesByKey.set(f.key, []);
      filesByKey.get(f.key).push(f);
    });
    const summaryKeyMap = new Map(summary.map((s) => [s.key, s]));

    const inBoth = [];
    const summaryOnly = [];
    const filesOnly = [];
    const duplicateFiles = [];

    // Summary → files
    summary.forEach((s) => {
      const matches = filesByKey.get(s.key);
      if (matches) {
        inBoth.push({ summary: s, files: matches }); // files is an array now
      } else {
        summaryOnly.push(s);
      }
    });

    // Files → summary (and collect duplicate groups)
    filesByKey.forEach((arr, key) => {
      if (arr.length > 1) duplicateFiles.push({ key, files: arr });
      if (!summaryKeyMap.has(key)) {
        arr.forEach((f) => filesOnly.push(f)); // every orphan file, not just one
      }
    });

    return { inBoth, summaryOnly, filesOnly, duplicateFiles };
  }, [pathsRaw, summaryRaw]);

  return (
    <div className="min-h-screen bg-neutral-950 p-6 text-neutral-200 place-content-center">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Inputs */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field label="File paths" hint="Windows “Copy as path”">
            <textarea
              rows={12}
              className="w-full resize-none  border border-neutral-800 bg-neutral-900 p-3 font-mono text-xs text-neutral-300 placeholder-neutral-600 focus:border-neutral-600 focus:outline-none"
              value={pathsRaw}
              onChange={(e) => setPathsRaw(e.target.value)}
              placeholder={
                '"Z:\\# CSV\\11 NOV\\NOVEMBER 1\\santos, flordeliza mae bonifacio.csv"'
              }
            />
          </Field>
          <Field label="Discharge Summary" hint="SURNAME, FIRST MIDDLE">
            <textarea
              rows={12}
              className="w-full resize-none  border border-neutral-800 bg-neutral-900 p-3 font-mono text-xs text-neutral-300 placeholder-neutral-600 focus:border-neutral-600 focus:outline-none"
              value={summaryRaw}
              onChange={(e) => setSummaryRaw(e.target.value)}
              placeholder={"SANTOS, FLORDELIZA MAE BONIFACIO"}
            />
          </Field>
        </div>

        {/* Stat row */}
        <div className="grid grid-cols-4 gap-4">
          <Stat
            label="In both"
            value={result.inBoth.length}
            dot="bg-emerald-500"
          />
          <Stat
            label="Summary only"
            value={result.summaryOnly.length}
            dot="bg-rose-500"
          />
          <Stat
            label="Files only"
            value={result.filesOnly.length}
            dot="bg-amber-500"
          />
          <Stat
            label="Duplicates"
            value={result.duplicateFiles.length}
            dot="bg-violet-500"
          />
        </div>

        {/* Detail lists */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Detail
            title="In Discharge Summary Only"
            dot="bg-rose-500"
            items={result.summaryOnly.map((s) => ({
              key: s.key,
              label: s.name,
            }))}
            empty="Every summary entry has a matching file."
          />
          <Detail
            title="In Downloaded Folder only"
            dot="bg-amber-500"
            items={result.filesOnly.map((f) => ({
              key: f.key,
              label: f.name,
              title: f.path,
            }))}
            empty="Every file is accounted for."
          />
          <Detail
            title="Possible duplicates in folder"
            dot="bg-violet-500"
            items={result.duplicateFiles.flatMap((g) =>
              g.files.map((f) => ({
                key: f.path,
                label: `${f.name}   ·   shares "${g.key}"`,
                title: f.path,
              })),
            )}
            empty="No duplicate files detected."
          />
        </div>
      </div>
    </div>
  );
}
