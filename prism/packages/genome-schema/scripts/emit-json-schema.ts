import { writeFileSync } from "node:fs";
import { genomeJsonSchema } from "../src/index";

writeFileSync(
  new URL("../competency-genome.schema.json", import.meta.url),
  JSON.stringify(genomeJsonSchema(), null, 2) + "\n",
);
console.log("wrote competency-genome.schema.json");
