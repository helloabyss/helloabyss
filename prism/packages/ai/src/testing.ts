// Test-only re-exports.
export * from "./index";
import { MicroLesson } from "@prism/pedagogy-engine";
import { outputSchema } from "./schema";
export const outputSchemaForTest = () => outputSchema(MicroLesson);
