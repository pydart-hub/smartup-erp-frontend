import indexJson from "../../../docs/Level Test/JSON/index.json";
import biologyJson from "../../../docs/Level Test/JSON/biology.json";
import chemistryJson from "../../../docs/Level Test/JSON/chemistry.json";
import englishJson from "../../../docs/Level Test/JSON/english.json";
import hindiJson from "../../../docs/Level Test/JSON/hindi.json";
import malayalamJson from "../../../docs/Level Test/JSON/malayalam.json";
import mathsJson from "../../../docs/Level Test/JSON/maths.json";
import physicsJson from "../../../docs/Level Test/JSON/physics.json";

const SUBJECT_BANKS: Record<string, unknown> = {
  "docs/Level Test/JSON/biology.json": biologyJson,
  "docs/Level Test/JSON/chemistry.json": chemistryJson,
  "docs/Level Test/JSON/english.json": englishJson,
  "docs/Level Test/JSON/hindi.json": hindiJson,
  "docs/Level Test/JSON/malayalam.json": malayalamJson,
  "docs/Level Test/JSON/maths.json": mathsJson,
  "docs/Level Test/JSON/physics.json": physicsJson,
};

export function getBundledLevelExamIndex<T>(): T {
  return indexJson as unknown as T;
}

export function getBundledLevelExamSubject<T>(outputFile: string): T | null {
  const normalized = outputFile.replace(/\\/g, "/").replace(/^\.\//, "");
  const doc = SUBJECT_BANKS[normalized];
  return doc ? (doc as T) : null;
}
