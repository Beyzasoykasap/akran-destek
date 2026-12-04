import type { Request } from "express";
import type { ZodSchema } from "zod";

/** Body'yi şemaya göre parse eder; hata ZodError olarak errorHandler'a düşer */
export function parseBody<T>(req: Request, schema: ZodSchema<T>): T {
  return schema.parse(req.body);
}
