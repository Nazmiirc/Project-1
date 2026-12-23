import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

export const GET = async (req) => {
  return toNextJsHandler(getAuth()).GET(req);
};

export const POST = async (req) => {
  return toNextJsHandler(getAuth()).POST(req);
};
