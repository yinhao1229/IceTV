// 源站搜索、详情、豆瓣页面等外部元数据的正文上限；异常源返回超大正文时不整体读入内存
export const UPSTREAM_METADATA_MAX_BYTES = 8 * 1024 * 1024;

export class ResponseSizeLimitError extends Error {
  constructor(public readonly maxBytes: number) {
    super('Response body too large');
    this.name = 'ResponseSizeLimitError';
  }
}

function parseContentLength(headers: Headers): number | null {
  const raw = headers.get('content-length');
  if (!raw) {
    return null;
  }

  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function assertContentLength(headers: Headers, maxBytes: number): void {
  const contentLength = parseContentLength(headers);
  if (contentLength !== null && contentLength > maxBytes) {
    throw new ResponseSizeLimitError(maxBytes);
  }
}

export async function readArrayBufferLimited(
  response: Response,
  maxBytes: number,
): Promise<ArrayBuffer> {
  try {
    assertContentLength(response.headers, maxBytes);
  } catch (error) {
    await response.body?.cancel().catch(() => {});
    throw error;
  }

  if (!response.body) {
    return response.arrayBuffer();
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new ResponseSizeLimitError(maxBytes);
    }

    chunks.push(value);
  }

  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return output.buffer;
}

export async function readTextLimited(
  response: Response,
  maxBytes: number,
): Promise<string> {
  const buffer = await readArrayBufferLimited(response, maxBytes);
  return new TextDecoder().decode(buffer);
}

export async function readJsonLimited<T = unknown>(
  response: Response,
  maxBytes: number,
): Promise<T> {
  return JSON.parse(await readTextLimited(response, maxBytes)) as T;
}

// 部分苹果 CMS 采集接口用 18 位雪花 ID 作 vod_id（如巨量资源），超出 JS 安全整数范围，
// 直接 JSON.parse 会丢精度，再用该 ID 回查详情必然命中空结果。
// 这里把字符串之外、超出安全整数范围的整数字面量先转成字符串，ID 类字段全程按字符串传递。
const BIG_INT_MIN_DIGITS = 16;

export function parseJsonPreservingBigInts<T = unknown>(raw: string): T {
  const parts: string[] = [];
  const length = raw.length;
  let chunkStart = 0;
  let inString = false;
  let escaping = false;
  let index = 0;

  while (index < length) {
    const char = raw[index];

    if (inString) {
      if (escaping) {
        escaping = false;
      } else if (char === '\\') {
        escaping = true;
      } else if (char === '"') {
        inString = false;
      }
      index += 1;
      continue;
    }

    if (char === '"') {
      inString = true;
      index += 1;
      continue;
    }

    if (char === '-' || (char >= '0' && char <= '9')) {
      let cursor = char === '-' ? index + 1 : index;
      const digitsStart = cursor;
      while (cursor < length) {
        const digit = raw[cursor];
        if (digit < '0' || digit > '9') break;
        cursor += 1;
      }
      let afterDigit = cursor;
      while (
        afterDigit < length &&
        (raw[afterDigit] === ' ' ||
          raw[afterDigit] === '\n' ||
          raw[afterDigit] === '\r' ||
          raw[afterDigit] === '\t')
      ) {
        afterDigit += 1;
      }
      const next = raw[afterDigit];
      const endsValue =
        next === undefined || next === ',' || next === '}' || next === ']';
      if (cursor - digitsStart >= BIG_INT_MIN_DIGITS && endsValue) {
        parts.push(
          raw.slice(chunkStart, index),
          '"',
          raw.slice(index, cursor),
          '"',
        );
        chunkStart = cursor;
      }
      index = cursor > index ? cursor : index + 1;
      continue;
    }

    index += 1;
  }

  parts.push(raw.slice(chunkStart));
  return JSON.parse(parts.join('')) as T;
}

export async function readJsonPreservingBigInts<T = unknown>(
  response: Response,
  maxBytes: number,
): Promise<T> {
  return parseJsonPreservingBigInts<T>(
    await readTextLimited(response, maxBytes),
  );
}

export function createLimitedReadableStream(
  stream: ReadableStream<Uint8Array> | null,
  maxBytes: number,
): ReadableStream<Uint8Array> | null {
  if (!stream) {
    return stream;
  }

  const reader = stream.getReader();
  let total = 0;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        controller.close();
        return;
      }

      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        controller.error(new ResponseSizeLimitError(maxBytes));
        return;
      }

      controller.enqueue(value);
    },
    async cancel(reason) {
      await reader.cancel(reason);
    },
  });
}
