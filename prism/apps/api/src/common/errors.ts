import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import type { z } from "zod";

export function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const r = schema.safeParse(body);
  if (!r.success) {
    throw new BadRequestException({ message: "Validation failed", issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
  }
  return r.data;
}

export const notFound = (what: string) => new NotFoundException(`${what} not found`);
export const conflict = (msg: string, details?: unknown) => new ConflictException(details ? { message: msg, details } : msg);
export const forbidden = (msg: string) => new ForbiddenException(msg);
export const badRequest = (msg: string, details?: unknown) => new BadRequestException(details ? { message: msg, details } : msg);

export function must<T>(v: T | undefined | null, what: string): T {
  if (v === undefined || v === null) throw notFound(what);
  return v;
}
