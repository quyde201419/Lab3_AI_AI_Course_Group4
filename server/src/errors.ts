import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express";
import { Prisma } from "@prisma/client";

// Lab 07 – F2. Express 4 does not catch a rejected promise from an async handler: the request
// hangs and Node treats it as an unhandled rejection (which stops the process). Wrap every
// async handler so its errors reach the error middleware below.
export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}

// Registered after all routes. Full details stay in the server log; the client only gets a
// generic { errors: [...] } body, never a stack trace, file path or Prisma message.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // express.json() could not parse the body
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ errors: ["invalid JSON"] });
    return;
  }
  if (err?.type === "entity.too.large") {
    res.status(413).json({ errors: ["request body too large"] });
    return;
  }
  // P2025: the record was deleted by another request between our check and the write.
  // P2003: the event a sign-up points to no longer exists.
  if (err instanceof Prisma.PrismaClientKnownRequestError && (err.code === "P2025" || err.code === "P2003")) {
    res.status(404).json({ errors: ["event not found"] });
    return;
  }

  console.error(err);
  res.status(500).json({ errors: ["internal server error"] });
};
