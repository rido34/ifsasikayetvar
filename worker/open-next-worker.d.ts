// OpenNext generates this module during the Cloudflare build, after Next.js performs its type check.
// Keep a narrow declaration so the custom Worker wrapper remains type-checked without ts-nocheck.
declare module "*.open-next/worker.js" {
  const worker: {
    fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response>;
  };

  export const DOQueueHandler: unknown;
  export const DOShardedTagCache: unknown;
  export const BucketCachePurge: unknown;
  export default worker;
}
