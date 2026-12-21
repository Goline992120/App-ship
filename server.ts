import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VALID_SERVICES = new Set([
  'Ăn Uống Ship Tận Nơi',
  'Mua Đồ Hộ',
  'Lấy Hàng — Giao Hàng',
  'Không Có Xe / Cần Đi Gấp',
]);

interface VisionOrderPayload {
  imageBase64?: unknown;
  mimeType?: unknown;
  hint?: unknown;
}

interface ParsedVisionOrder {
  serviceType: string;
  pickup: string;
  dropoff: string;
  note: string;
  estimatedKm: number;
  summary: string;
}

interface OwnerConfigRecord {
  companyName: string;
  headquartersAddress: string;
  registrationNumber: string;
  registrationDate: string;
  consumerContactName: string;
  consumerContactPhone: string;
  consumerContactEmail: string;
  zaloPhone: string;
  dispatchEmail: string;
}

interface LiveOrderEvent {
  id: string;
  code: string;
  type: 'food' | 'shopper';
  title: string;
  address: string;
  phone: string;
  itemsSummary: string;
  shippingFee: number;
  total: number;
  distanceKm: number;
  createdAt: string;
  receivedAtIso: string;
}

const DEFAULT_OWNER_RECORD: OwnerConfigRecord = {
  companyName: 'GOLINE SHIPPER — DỊCH VỤ GIAO NHẬN NHANH RẠCH GIÁ',
  headquartersAddress: 'TP. Rạch Giá, Tỉnh Kiên Giang (An Giang)',
  registrationNumber: '1702-XXXX-XX (Cập nhật trong chế độ Chủ sở hữu)',
  registrationDate: 'Cấp bởi Sở KH&ĐT tỉnh Kiên Giang',
  consumerContactName: 'Hùng Sữa (Nguyễn Phi Hùng)',
  consumerContactPhone: '0839.190.963',
  consumerContactEmail: 'hungsuashow99@gmail.com',
  zaloPhone: '0839190963',
  dispatchEmail: 'hungsuashow99@gmail.com',
};

let serverOwnerConfig: OwnerConfigRecord = { ...DEFAULT_OWNER_RECORD };
let claimedOwnerPassHash: string | null = null;
const activeOwnerTokens = new Map<string, number>();
const liveOrderLog: LiveOrderEvent[] = [];
const sseClients = new Set<Response>();
const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscodeHash(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function getEnvOwnerPasscode(): string {
  return (process.env.OWNER_ADMIN_PASSCODE ?? '').trim();
}

function issueOwnerToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeOwnerTokens.set(token, Date.now() + TOKEN_TTL_MS);
  return token;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Vui lòng mở khoá bằng mật khẩu chủ sở hữu.' });
    return;
  }
  const expiresAt = activeOwnerTokens.get(token);
  if (!expiresAt || expiresAt < Date.now()) {
    if (expiresAt) activeOwnerTokens.delete(token);
    res.status(401).json({ error: 'Phiên bảo mật đã hết hạn. Vui lòng đăng nhập lại.' });
    return;
  }
  next();
}

function maskSensitiveValue(value: string, keepPrefix = 3, keepSuffix = 2): string {
  const clean = value.trim();
  if (clean.length <= keepPrefix + keepSuffix) return '••••••';
  return `${clean.slice(0, keepPrefix)}••••••${clean.slice(-keepSuffix)}`;
}

function getMaskedOwnerSummary(config: OwnerConfigRecord) {
  const emailParts = config.consumerContactEmail.split('@');
  const maskedEmail =
    emailParts.length === 2
      ? `${emailParts[0].slice(0, 3)}•••@${emailParts[1]}`
      : maskSensitiveValue(config.consumerContactEmail, 3, 4);

  return {
    companyName: config.companyName,
    headquartersAddress: config.headquartersAddress,
    registrationNumber: maskSensitiveValue(config.registrationNumber, 4, 2),
    registrationDate: config.registrationDate,
    consumerContactName: config.consumerContactName,
    consumerContactPhone: maskSensitiveValue(config.consumerContactPhone, 4, 3),
    consumerContactEmail: maskedEmail,
    zaloPhone: config.zaloPhone,
    dispatchEmail: config.dispatchEmail,
  };
}

function broadcastNewOrder(event: LiveOrderEvent): void {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function clampDistanceKm(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return 4;
  const clamped = Math.min(20, Math.max(1, num));
  return Math.round(clamped * 2) / 2;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, brand: 'Goline Shipper' });
  });

  // Public masked owner info & lock status
  app.get('/api/owner/status', (_req: Request, res: Response) => {
    const envPass = getEnvOwnerPasscode();
    res.json({
      hasPasscodeConfigured: envPass.length > 0 || claimedOwnerPassHash !== null,
      usesEnvPasscode: envPass.length > 0,
      maskedConfig: getMaskedOwnerSummary(serverOwnerConfig),
    });
  });

  // First-run owner passcode setup (locks once claimed or when OWNER_ADMIN_PASSCODE env is set)
  app.post('/api/owner/setup', (req: Request, res: Response) => {
    if (getEnvOwnerPasscode().length > 0) {
      res.status(409).json({
        error: 'Mật khẩu chủ sở hữu đã được cấu hình qua Settings > Secrets.',
      });
      return;
    }
    if (claimedOwnerPassHash !== null) {
      res.status(409).json({ error: 'Tài khoản chủ sở hữu đã được thiết lập trước đó.' });
      return;
    }
    const rawPass = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (rawPass.length < 6 || rawPass.length > 64) {
      res.status(400).json({ error: 'Mật khẩu chủ sở hữu phải từ 6 đến 64 ký tự.' });
      return;
    }

    claimedOwnerPassHash = hashPasscode(rawPass);
    const token = issueOwnerToken();
    res.json({ token, config: serverOwnerConfig, recentOrders: liveOrderLog });
  });

  // Unlock owner vault
  app.post('/api/owner/login', (req: Request, res: Response) => {
    const rawPass = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!rawPass) {
      res.status(400).json({ error: 'Vui lòng nhập mật khẩu chủ sở hữu.' });
      return;
    }

    const envPass = getEnvOwnerPasscode();
    let valid = false;
    if (envPass.length > 0) {
      const a = Buffer.from(rawPass);
      const b = Buffer.from(envPass);
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (claimedOwnerPassHash) {
      valid = verifyPasscodeHash(rawPass, claimedOwnerPassHash);
    } else {
      res.status(409).json({
        error: 'Chưa thiết lập mật khẩu chủ sở hữu. Vui lòng tạo mật khẩu bảo mật lần đầu.',
      });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Mật khẩu không chính xác.' });
      return;
    }

    const token = issueOwnerToken();
    res.json({ token, config: serverOwnerConfig, recentOrders: liveOrderLog });
  });

  // Owner logout
  app.post('/api/owner/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) activeOwnerTokens.delete(token);
    res.json({ ok: true });
  });

  // Protected full owner info & update
  app.get('/api/owner/config', requireOwnerAuth, (_req: Request, res: Response) => {
    res.json({ config: serverOwnerConfig, recentOrders: liveOrderLog });
  });

  app.put('/api/owner/config', requireOwnerAuth, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Partial<OwnerConfigRecord>;
    serverOwnerConfig = {
      companyName: sanitizeText(body.companyName, 140) || serverOwnerConfig.companyName,
      headquartersAddress:
        sanitizeText(body.headquartersAddress, 220) || serverOwnerConfig.headquartersAddress,
      registrationNumber:
        sanitizeText(body.registrationNumber, 80) || serverOwnerConfig.registrationNumber,
      registrationDate:
        sanitizeText(body.registrationDate, 120) || serverOwnerConfig.registrationDate,
      consumerContactName:
        sanitizeText(body.consumerContactName, 100) || serverOwnerConfig.consumerContactName,
      consumerContactPhone:
        sanitizeText(body.consumerContactPhone, 30) || serverOwnerConfig.consumerContactPhone,
      consumerContactEmail:
        sanitizeText(body.consumerContactEmail, 120) || serverOwnerConfig.consumerContactEmail,
      zaloPhone: sanitizeText(body.zaloPhone, 20).replace(/\D/g, '') || serverOwnerConfig.zaloPhone,
      dispatchEmail:
        sanitizeText(body.dispatchEmail, 120) || serverOwnerConfig.dispatchEmail,
    };
    res.json({ config: serverOwnerConfig });
  });

  // Receive real-time order dispatch from customers & push to connected Owner dashboards
  app.post('/api/orders', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const code = sanitizeText(body.code, 24) || `GL-${Math.floor(1000 + Math.random() * 9000)}`;
    const type = body.type === 'shopper' ? 'shopper' : 'food';
    const title = sanitizeText(body.title, 120) || 'Đơn Goline Shipper';
    const address = sanitizeText(body.address, 220);
    const phone = sanitizeText(body.phone, 30);
    const itemsSummary = sanitizeText(body.itemsSummary, 500);

    if (!address || !phone || !itemsSummary) {
      res.status(400).json({ error: 'Thiếu thông tin bắt buộc của đơn hàng.' });
      return;
    }

    const shippingFee = Number.isFinite(Number(body.shippingFee))
      ? Math.max(0, Math.min(2000000, Math.round(Number(body.shippingFee))))
      : 15000;
    const total = Number.isFinite(Number(body.total))
      ? Math.max(shippingFee, Math.min(20000000, Math.round(Number(body.total))))
      : shippingFee;
    const distanceKm = Number.isFinite(Number(body.distanceKm))
      ? Math.max(0.1, Math.min(50, Math.round(Number(body.distanceKm) * 10) / 10))
      : 1;

    const event: LiveOrderEvent = {
      id: sanitizeText(body.id, 40) || `ord_${Date.now()}`,
      code,
      type,
      title,
      address,
      phone,
      itemsSummary,
      shippingFee,
      total,
      distanceKm,
      createdAt: sanitizeText(body.createdAt, 40) || new Date().toLocaleTimeString('vi-VN'),
      receivedAtIso: new Date().toISOString(),
    };

    liveOrderLog.unshift(event);
    if (liveOrderLog.length > 50) liveOrderLog.length = 50;
    broadcastNewOrder(event);

    const formattedOrderText = [
      `🛵 ĐƠN GOLINE SHIPPER #${event.code}`,
      `Thời gian: ${event.createdAt}`,
      `Dịch vụ / Quán: ${event.title}`,
      `Nội dung: ${event.itemsSummary}`,
      `Giao tới: ${event.address}`,
      `SĐT khách: ${event.phone}`,
      `Phí ship (~${event.distanceKm} km): ${event.shippingFee.toLocaleString('vi-VN')}đ`,
      `Tổng cộng: ${event.total.toLocaleString('vi-VN')}đ`,
    ].join('\n');

    // Optional server-side webhook relay (configured via ORDER_WEBHOOK_URL secret)
    let webhookForwarded = false;
    const webhookUrl = (process.env.ORDER_WEBHOOK_URL ?? '').trim();
    if (/^https?:\/\//i.test(webhookUrl)) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      try {
        const upstream = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'order.created',
            brand: 'Goline Shipper',
            source: sanitizeText(body.source, 24) || 'web',
            text: formattedOrderText,
            order: event,
          }),
          signal: controller.signal,
        });
        webhookForwarded = upstream.ok;
      } catch {
        webhookForwarded = false;
      } finally {
        clearTimeout(timeoutId);
      }
    }

    // Optional server-side direct Zalo OA message push (zero paste for customer!)
    let zaloAutoSent = false;
    const zaloOaToken = (process.env.ZALO_OA_ACCESS_TOKEN ?? '').trim();
    const zaloRecipientId = (process.env.ZALO_RECIPIENT_USER_ID ?? '').trim();
    if (zaloOaToken && zaloRecipientId) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      try {
        const oaRes = await fetch('https://openapi.zalo.me/v3.0/oa/message/cs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            access_token: zaloOaToken,
          },
          body: JSON.stringify({
            recipient: { user_id: zaloRecipientId },
            message: { text: formattedOrderText },
          }),
          signal: controller.signal,
        });
        zaloAutoSent = oaRes.ok;
      } catch {
        zaloAutoSent = false;
      } finally {
        clearTimeout(timeoutId);
      }
    }

    // Optional server-side Zalo Bot API push (https://bot-api.zapps.me)
    const zaloBotToken = (process.env.ZALO_BOT_TOKEN ?? '').trim();
    const zaloChatId = (process.env.ZALO_CHAT_ID ?? '').trim();
    if (!zaloAutoSent && zaloBotToken && zaloChatId) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      try {
        const botRes = await fetch(
          `https://bot-api.zapps.me/bot${encodeURIComponent(zaloBotToken)}/sendMessage`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: zaloChatId,
              text: formattedOrderText,
            }),
            signal: controller.signal,
          },
        );
        zaloAutoSent = botRes.ok;
      } catch {
        zaloAutoSent = false;
      } finally {
        clearTimeout(timeoutId);
      }
    }

    res.status(201).json({
      ok: true,
      webhookForwarded,
      zaloAutoSent,
      order: event,
      dispatch: {
        zaloPhone: serverOwnerConfig.zaloPhone,
        email: serverOwnerConfig.dispatchEmail,
      },
    });
  });

  // Protected SSE real-time incoming orders stream for authenticated Owner
  app.get('/api/orders/stream', requireOwnerAuth, (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(': connected\n\n');

    sseClients.add(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });


  app.post('/api/vision/parse-order', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra trong Settings > Secrets.',
        });
        return;
      }

      const body = (req.body ?? {}) as VisionOrderPayload;
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error: 'Định dạng ảnh chưa hỗ trợ. Vui lòng chọn ảnh JPG, PNG hoặc WebP.',
        });
        return;
      }

      if (typeof body.imageBase64 !== 'string' || body.imageBase64.trim().length < 32) {
        res.status(400).json({ error: 'Thiếu dữ liệu ảnh để phân tích.' });
        return;
      }

      const rawBase64 = body.imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '').trim();
      if (rawBase64.length > 6_000_000) {
        res.status(413).json({ error: 'Ảnh quá lớn. Vui lòng chọn ảnh dung lượng nhỏ hơn.' });
        return;
      }

      if (!/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
        res.status(400).json({ error: 'Dữ liệu ảnh không hợp lệ.' });
        return;
      }

      const userHint = sanitizeText(body.hint, 240);

      const promptText = userHint
        ? `Phân tích hình ảnh này để điền đơn giao hàng tại Rạch Giá, Kiên Giang. Ghi chú thêm của khách: "${userHint}".`
        : 'Phân tích hình ảnh này (ảnh chụp màn hình đơn hàng, thực đơn quán ăn, danh sách mua đồ, kiện hàng hoặc địa chỉ) để điền đơn giao hàng tại Rạch Giá, Kiên Giang.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: rawBase64,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Bạn là trợ lý phân tích đơn hàng bằng hình ảnh cho dịch vụ Anh Shiper CuTe tại Rạch Giá, Vĩnh Thanh, Kiên Giang. ' +
            'Hãy đọc kỹ chữ, món ăn, hàng hoá, tên quán, địa chỉ lấy và địa chỉ giao trong ảnh (nếu có). ' +
            'Trả về đúng JSON theo schema. Chỉ chọn serviceType là một trong 4 giá trị: ' +
            '"Ăn Uống Ship Tận Nơi", "Mua Đồ Hộ", "Lấy Hàng — Giao Hàng", hoặc "Không Có Xe / Cần Đi Gấp". ' +
            'Nếu không thấy địa chỉ lấy hoặc giao trong ảnh thì để chuỗi rỗng "". Viết tiếng Việt tự nhiên, ngắn gọn, rõ ràng.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              serviceType: {
                type: Type.STRING,
                description:
                  'Một trong 4 dịch vụ: Ăn Uống Ship Tận Nơi | Mua Đồ Hộ | Lấy Hàng — Giao Hàng | Không Có Xe / Cần Đi Gấp',
              },
              pickup: {
                type: Type.STRING,
                description: 'Tên quán / địa chỉ lấy hàng hoặc mua đồ nếu thấy trong ảnh, nếu không để rỗng',
              },
              dropoff: {
                type: Type.STRING,
                description: 'Địa chỉ giao hàng hoặc thông tin người nhận nếu thấy trong ảnh, nếu không để rỗng',
              },
              note: {
                type: Type.STRING,
                description: 'Danh sách món ăn, hàng hoá, số lượng và ghi chú ngắn gọn bằng tiếng Việt',
              },
              estimatedKm: {
                type: Type.NUMBER,
                description: 'Ước lượng quãng đường km trong nội thành Rạch Giá (1 đến 20, mặc định 4 nếu không rõ)',
              },
              summary: {
                type: Type.STRING,
                description: 'Tóm tắt 1 câu ngắn gọn những gì AI nhận diện được từ hình ảnh',
              },
            },
            required: ['serviceType', 'pickup', 'dropoff', 'note', 'estimatedKm', 'summary'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsedJson = JSON.parse(rawText) as Record<string, unknown>;

      const candidateService = sanitizeText(parsedJson.serviceType, 60);
      const serviceType = VALID_SERVICES.has(candidateService)
        ? candidateService
        : 'Lấy Hàng — Giao Hàng';

      const result: ParsedVisionOrder = {
        serviceType,
        pickup: sanitizeText(parsedJson.pickup, 180),
        dropoff: sanitizeText(parsedJson.dropoff, 180),
        note: sanitizeText(parsedJson.note, 280),
        estimatedKm: clampDistanceKm(parsedJson.estimatedKm),
        summary:
          sanitizeText(parsedJson.summary, 200) ||
          'Đã nhận diện thông tin đơn hàng từ hình ảnh.',
      };

      res.json(result);
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const rawMessage = typeof errObj?.message === 'string' ? errObj.message : '';

      if (status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'API key không hợp lệ hoặc chưa đủ quyền. Vui lòng kiểm tra trong Settings > Secrets.',
        });
        return;
      }

      if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'AI đang bận hoặc hết lượt tạm thời. Bạn thử lại sau ít giây nhé!',
        });
        return;
      }

      res.status(500).json({
        error: 'Không thể phân tích hình ảnh lúc này. Bạn thử chụp rõ hơn hoặc điền trực tiếp nhé.',
      });
    }
  });

  // Live nearby restaurants & menus using Gemini Interactions API + Google Maps / Search grounding
  interface NearbyPayload {
    latitude?: unknown;
    longitude?: unknown;
    wardName?: unknown;
    query?: unknown;
  }

  interface GroundedSourceItem {
    name: string;
    url: string;
    reviewSnippets?: string[];
  }

  function isSafeExternalUrl(rawUrl: unknown): rawUrl is string {
    if (typeof rawUrl !== 'string') return false;
    try {
      const parsed = new URL(rawUrl.trim());
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function extractReviewSnippets(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];
    const snippets: string[] = [];
    for (const item of raw) {
      if (typeof item === 'string') {
        const clean = sanitizeText(item, 180);
        if (clean) snippets.push(clean);
      } else if (item && typeof item === 'object') {
        const text =
          sanitizeText((item as { text?: unknown }).text, 180) ||
          sanitizeText((item as { snippet?: unknown }).snippet, 180) ||
          sanitizeText((item as { review?: unknown }).review, 180);
        if (text) snippets.push(text);
      }
      if (snippets.length >= 2) break;
    }
    return snippets;
  }

  function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  }

  function parseJsonSafely<T>(raw: string): T | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      const start = trimmed.indexOf('{');
      const end = trimmed.lastIndexOf('}');
      if (start !== -1 && end > start) {
        try {
          return JSON.parse(trimmed.slice(start, end + 1)) as T;
        } catch {
          return null;
        }
      }
      return null;
    }
  }

  app.post('/api/places/nearby', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra trong Settings > Secrets.',
        });
        return;
      }

      const body = (req.body ?? {}) as NearbyPayload;
      const lat = typeof body.latitude === 'number' ? body.latitude : Number(body.latitude);
      const lng = typeof body.longitude === 'number' ? body.longitude : Number(body.longitude);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        res.status(400).json({ error: 'Toạ độ vị trí không hợp lệ.' });
        return;
      }

      const wardName = sanitizeText(body.wardName, 80) || 'Rạch Giá, Kiên Giang';
      const searchQuery = sanitizeText(body.query, 100);

      const mapsPrompt = searchQuery
        ? `Tìm các quán ăn, quán cà phê, trà sữa hoặc cửa hàng thực tế đang có quanh khu vực ${wardName} (gần toạ độ ${lat.toFixed(5)}, ${lng.toFixed(5)}) có bán "${searchQuery}". Với mỗi quán (tối đa 6 quán), nêu rõ: tên quán, địa chỉ cụ thể, giờ mở cửa, trạng thái mở/đóng hiện tại nếu biết, điểm đánh giá sao, khoảng cách ước tính và toạ độ nếu có.`
        : `Tìm 6 quán ăn, bún cá, cơm tấm, bánh mì, quán trà sữa hoặc cà phê nổi tiếng và thực tế gần ${wardName} (toạ độ ${lat.toFixed(5)}, ${lng.toFixed(5)}). Với mỗi quán, nêu rõ: tên quán, địa chỉ cụ thể, giờ mở cửa, trạng thái mở/đóng nếu biết, điểm đánh giá sao và khoảng cách ước tính.`;

      const searchPrompt = searchQuery
        ? `Tìm thực đơn mới nhất, món nổi bật và giá tham khảo (VNĐ) cho "${searchQuery}" tại các quán ở ${wardName}, Rạch Giá, Kiên Giang.`
        : `Tìm thực đơn đặc trưng, món bán chạy và mức giá tham khảo (VNĐ) tại các quán ăn, bún cá, cơm tấm, trà sữa, cà phê nổi tiếng ở ${wardName}, Rạch Giá, Kiên Giang.`;

      const [mapsInteraction, searchInteraction] = await Promise.all([
        ai.interactions.create({
          model: 'gemini-helium',
          input: mapsPrompt,
          tools: [
            {
              type: 'google_maps',
              latitude: lat,
              longitude: lng,
            },
          ],
          generation_config: { thinking_level: 'low' },
          store: false,
        }),
        ai.interactions
          .create({
            model: 'gemini-helium',
            input: searchPrompt,
            tools: [{ type: 'google_search' }],
            generation_config: { thinking_level: 'low' },
            store: false,
          })
          .catch(() => null),
      ]);

      const mapsText = mapsInteraction.output_text ?? '';
      const searchText = searchInteraction?.output_text ?? '';

      const mapPlacesByUrl = new Map<string, GroundedSourceItem>();
      for (const step of mapsInteraction.steps ?? []) {
        if (step.type === 'google_maps_result') {
          const results = Array.isArray(step.result) ? step.result : [];
          for (const entry of results) {
            const placesList = Array.isArray(entry.places) ? entry.places : [];
            for (const place of placesList) {
              if (isSafeExternalUrl(place.url)) {
                mapPlacesByUrl.set(place.url, {
                  name: sanitizeText(place.name, 100) || 'Địa điểm Google Maps',
                  url: place.url,
                  reviewSnippets: extractReviewSnippets(place.review_snippets),
                });
              }
            }
          }
        } else if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (
                  ann.type === 'place_citation' &&
                  isSafeExternalUrl(ann.url) &&
                  !mapPlacesByUrl.has(ann.url)
                ) {
                  mapPlacesByUrl.set(ann.url, {
                    name: sanitizeText(ann.name, 100) || 'Địa điểm Google Maps',
                    url: ann.url,
                    reviewSnippets: extractReviewSnippets(ann.review_snippets),
                  });
                } else if (
                  ann.type === 'url_citation' &&
                  isSafeExternalUrl(ann.url) &&
                  !mapPlacesByUrl.has(ann.url)
                ) {
                  mapPlacesByUrl.set(ann.url, {
                    name: sanitizeText(ann.title, 100) || 'Nguồn bản đồ',
                    url: ann.url,
                  });
                }
              }
            }
          }
        }
      }

      const webSourcesByUrl = new Map<string, GroundedSourceItem>();
      if (searchInteraction) {
        for (const step of searchInteraction.steps ?? []) {
          if (step.type === 'model_output') {
            for (const block of step.content ?? []) {
              if (block.type === 'text') {
                for (const ann of block.annotations ?? []) {
                  if (
                    ann.type === 'url_citation' &&
                    isSafeExternalUrl(ann.url) &&
                    !webSourcesByUrl.has(ann.url)
                  ) {
                    webSourcesByUrl.set(ann.url, {
                      name: sanitizeText(ann.title, 100) || 'Nguồn thực đơn',
                      url: ann.url,
                    });
                  }
                }
              }
            }
          }
        }
      }

      const mapSources = Array.from(mapPlacesByUrl.values()).slice(0, 10);
      const webSources = Array.from(webSourcesByUrl.values()).slice(0, 8);

      const extractionInput = [
        `Vị trí người dùng: ${wardName} (lat: ${lat.toFixed(5)}, lng: ${lng.toFixed(5)})`,
        searchQuery ? `Từ khoá tìm kiếm: "${searchQuery}"` : 'Tìm quán ăn, đồ uống ngon gần đây',
        '--- DỮ LIỆU GOOGLE MAPS ---',
        mapsText.slice(0, 5000),
        '--- DANH SÁCH LINK GOOGLE MAPS ---',
        mapSources.map((p) => `- ${p.name}: ${p.url}`).join('\n') || '(Không có link riêng)',
        '--- DỮ LIỆU THỰC ĐƠN TỪ GOOGLE SEARCH ---',
        searchText.slice(0, 4000) || '(Không có dữ liệu bổ sung)',
      ].join('\n\n');

      const structureInteraction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Bạn là bộ chuẩn hoá dữ liệu địa điểm ẩm thực Việt Nam cho ứng dụng giao hàng tại Rạch Giá, Kiên Giang. ' +
          'Chỉ sử dụng thông tin quán ăn và địa chỉ có thật từ dữ liệu Google Maps / Google Search đã cung cấp. ' +
          'Không bịa tên quán mới ngoài dữ liệu nguồn. Nếu thiếu giá món ăn hoặc giờ mở cửa, hãy ước lượng mức giá hợp lý tại Rạch Giá (VNĐ, số nguyên) và ghi rõ trong note. ' +
          'Trả về đúng JSON theo schema. Category của quán chỉ chọn: "food", "drink", hoặc "snack". ' +
          'Category của món chỉ chọn: "Món chính", "Đồ uống", hoặc "Ăn vặt". ' +
          'Trường mapsUrl chỉ giữ URL bắt đầu bằng https:// từ danh sách link Google Maps; nếu không khớp thì để chuỗi rỗng "".',
        input: extractionInput,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: {
                type: 'string',
                description: 'Tóm tắt 1 câu ngắn gọn tiếng Việt về kết quả vừa tìm thấy',
              },
              stores: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    address: { type: 'string' },
                    category: { type: 'string', description: 'food | drink | snack' },
                    isOpen: { type: 'boolean' },
                    hours: { type: 'string' },
                    rating: { type: 'number' },
                    estimatedDistanceKm: { type: 'number' },
                    latitude: { type: 'number' },
                    longitude: { type: 'number' },
                    promoText: { type: 'string' },
                    isRecommended: { type: 'boolean' },
                    mapsUrl: { type: 'string' },
                    menuItems: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          name: { type: 'string' },
                          price: { type: 'number' },
                          category: { type: 'string', description: 'Món chính | Đồ uống | Ăn vặt' },
                          note: { type: 'string' },
                        },
                        required: ['name', 'price', 'category', 'note'],
                      },
                    },
                  },
                  required: [
                    'name',
                    'address',
                    'category',
                    'isOpen',
                    'hours',
                    'rating',
                    'estimatedDistanceKm',
                    'promoText',
                    'isRecommended',
                    'mapsUrl',
                    'menuItems',
                  ],
                },
              },
            },
            required: ['summary', 'stores'],
          },
        },
        store: false,
      });

      interface RawStructuredPayload {
        summary?: unknown;
        stores?: Array<Record<string, unknown>>;
      }

      const parsed = parseJsonSafely<RawStructuredPayload>(structureInteraction.output_text ?? '');
      const rawStores = Array.isArray(parsed?.stores) ? parsed.stores : [];

      const validDishCats = new Set(['Món chính', 'Đồ uống', 'Ăn vặt']);
      const validStoreCats = new Set(['food', 'drink', 'snack']);

      const normalizedStores = rawStores
        .map((s, idx) => {
          const name = sanitizeText(s.name, 100);
          if (!name) return null;

          const sLat = typeof s.latitude === 'number' && Number.isFinite(s.latitude) ? s.latitude : null;
          const sLng = typeof s.longitude === 'number' && Number.isFinite(s.longitude) ? s.longitude : null;
          const hasValidCoords =
            sLat !== null && sLng !== null && sLat >= -90 && sLat <= 90 && sLng >= -180 && sLng <= 180;

          const rawEstKm =
            typeof s.estimatedDistanceKm === 'number' && Number.isFinite(s.estimatedDistanceKm)
              ? s.estimatedDistanceKm
              : 1.5;

          const computedKm = hasValidCoords
            ? Math.min(25, Math.max(0.2, haversineKm(lat, lng, sLat, sLng)))
            : Math.min(25, Math.max(0.3, Math.round(rawEstKm * 10) / 10));

          const candidateUrl = typeof s.mapsUrl === 'string' ? s.mapsUrl.trim() : '';
          const safeMapsUrl = isSafeExternalUrl(candidateUrl) ? candidateUrl : '';

          const matchedSource = safeMapsUrl
            ? mapPlacesByUrl.get(safeMapsUrl)
            : mapSources.find((ms) => ms.name.toLowerCase().includes(name.toLowerCase()));

          const rawMenu = Array.isArray(s.menuItems) ? s.menuItems : [];
          const menuItems = rawMenu
            .map((m, mIdx) => {
              const obj = (m ?? {}) as Record<string, unknown>;
              const itemName = sanitizeText(obj.name, 90);
              if (!itemName) return null;
              const rawPrice = Number(obj.price);
              const price =
                Number.isFinite(rawPrice) && rawPrice >= 5000 && rawPrice <= 2000000
                  ? Math.round(rawPrice / 1000) * 1000
                  : 35000;
              const rawCat = sanitizeText(obj.category, 30);
              const category = validDishCats.has(rawCat) ? rawCat : 'Món chính';
              return {
                id: `live_item_${idx}_${mIdx}`,
                name: itemName,
                price,
                category,
                note: sanitizeText(obj.note, 120) || 'Giá tham khảo từ tìm kiếm thực tế',
              };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null)
            .slice(0, 8);

          const rawStoreCat = sanitizeText(s.category, 20);
          const category = validStoreCats.has(rawStoreCat) ? rawStoreCat : 'food';
          const rawRating = Number(s.rating);
          const rating =
            Number.isFinite(rawRating) && rawRating >= 1 && rawRating <= 5
              ? Math.round(rawRating * 10) / 10
              : 4.5;

          return {
            id: `live_${Date.now()}_${idx}`,
            name,
            address: sanitizeText(s.address, 180) || wardName,
            category,
            isOpen: typeof s.isOpen === 'boolean' ? s.isOpen : true,
            hours: sanitizeText(s.hours, 60) || '07:00 – 22:00',
            rating,
            distanceKm: computedKm,
            latitude: hasValidCoords ? sLat : undefined,
            longitude: hasValidCoords ? sLng : undefined,
            hasPromo: sanitizeText(s.promoText, 80).length > 0,
            promoText: sanitizeText(s.promoText, 80) || undefined,
            isRecommended: Boolean(s.isRecommended) || rating >= 4.4,
            isLive: true,
            mapsUrl: matchedSource?.url || safeMapsUrl || undefined,
            reviewSnippets: matchedSource?.reviewSnippets,
            menuItems,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
        .slice(0, 8);

      const now = new Date();
      const updatedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      res.json({
        stores: normalizedStores,
        mapSources,
        webSources,
        updatedAt,
        querySummary:
          sanitizeText(parsed?.summary, 200) ||
          (normalizedStores.length > 0
            ? `Đã tìm thấy ${normalizedStores.length} quán thực tế quanh ${wardName}.`
            : `Không tìm thấy quán khớp "${searchQuery}" quanh ${wardName}.`),
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const rawMessage = typeof errObj?.message === 'string' ? errObj.message : '';

      if (status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'API key không hợp lệ hoặc chưa đủ quyền. Vui lòng kiểm tra trong Settings > Secrets.',
        });
        return;
      }

      if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Hệ thống tìm kiếm đang bận. Vui lòng thử lại sau ít giây.',
        });
        return;
      }

      res.status(500).json({
        error: 'Chưa thể cập nhật dữ liệu quán trực tiếp từ bản đồ lúc này.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
