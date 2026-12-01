import { installStreamPolyfills } from '@/app/api/test-utils/stream-polyfills';

import {
  assertContentLength,
  createLimitedReadableStream,
  parseJsonPreservingBigInts,
  readJsonLimited,
  readJsonPreservingBigInts,
  readTextLimited,
  ResponseSizeLimitError,
} from '../proxy-response-limits';

installStreamPolyfills();

function createResponse(body: string): Response {
  return new Response(body);
}

describe('proxy response limits', () => {
  it('rejects content-length values over the limit', () => {
    const headers = new Headers({ 'content-length': '10' });

    expect(() => assertContentLength(headers, 9)).toThrow(
      ResponseSizeLimitError,
    );
  });

  it('reads bodies within the limit', async () => {
    const response = createResponse('hello');

    await expect(readTextLimited(response, 5)).resolves.toBe('hello');
  });

  it('rejects bodies that exceed the limit while reading', async () => {
    const response = createResponse('hello');

    await expect(readTextLimited(response, 4)).rejects.toThrow(
      ResponseSizeLimitError,
    );
  });

  it('cancels the upstream reader when streamed JSON exceeds the limit without Content-Length', async () => {
    const cancel = jest.fn();
    const chunks = ['{"ok":', 'true}'].map((chunk) =>
      new TextEncoder().encode(chunk),
    );
    let chunksSent = 0;
    const response = new Response(
      new ReadableStream<Uint8Array>(
        {
          pull(controller) {
            if (chunksSent < chunks.length) {
              controller.enqueue(chunks[chunksSent++]);
            } else {
              controller.close();
            }
          },
          cancel,
        },
        { highWaterMark: 0 },
      ),
    );
    expect(response.headers.has('content-length')).toBe(false);

    await expect(readJsonLimited(response, 10)).rejects.toThrow(
      ResponseSizeLimitError,
    );
    expect(chunksSent).toBe(2);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('rejects streams that exceed the limit while forwarding', async () => {
    const response = createResponse('hello');
    const stream = createLimitedReadableStream(response.body, 4);
    const reader = stream!.getReader();

    await expect(reader.read()).rejects.toThrow(ResponseSizeLimitError);
  });

  describe('parseJsonPreservingBigInts', () => {
    it('keeps snowflake vod_id exact instead of losing precision', () => {
      const parsed = parseJsonPreservingBigInts<{
        list: { vod_id: unknown; vod_name: string }[];
      }>('{"list":[{"vod_id":630917506441150468,"vod_name":"遮天"}]}');

      expect(parsed.list[0].vod_id).toBe('630917506441150468');
      expect(parsed.list[0].vod_name).toBe('遮天');
    });

    it('keeps short numeric ids as numbers', () => {
      const parsed = parseJsonPreservingBigInts<{ vod_id: unknown }>(
        '{"vod_id":12345}',
      );

      expect(parsed.vod_id).toBe(12345);
    });

    it('does not rewrite digits inside string values', () => {
      const parsed = parseJsonPreservingBigInts<{
        a: string;
        b: string[];
        c: string;
      }>(
        '{"a":"630917506441150468","b":["630917506441150468"],"c":"x,63091750644115046,9"}',
      );

      expect(parsed.a).toBe('630917506441150468');
      expect(parsed.b).toEqual(['630917506441150468']);
      expect(parsed.c).toBe('x,63091750644115046,9');
    });

    it('handles nested arrays of large ids', () => {
      const parsed = parseJsonPreservingBigInts<{ ids: unknown[] }>(
        '{"ids":[630917506441150468,647628720907026693]}',
      );

      expect(parsed.ids).toEqual(['630917506441150468', '647628720907026693']);
    });

    it('handles formatting whitespace around large ids', () => {
      const parsed = parseJsonPreservingBigInts<{ vod_id: unknown }>(`{
        "vod_id": 630917506441150468
      }`);

      expect(parsed.vod_id).toBe('630917506441150468');
    });
  });

  it('reads big-int-safe JSON from a response body', async () => {
    const response = createResponse('{"vod_id":630917506441150468}');

    await expect(
      readJsonPreservingBigInts<{ vod_id: unknown }>(response, 1024),
    ).resolves.toEqual({ vod_id: '630917506441150468' });
  });
});
