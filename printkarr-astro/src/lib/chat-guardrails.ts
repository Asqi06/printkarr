export const REFUSAL_OFF_TOPIC =
  "I can only help with PrintKarr's printing, xerox, binding, pricing, and delivery services in Vapi & Daman. Please ask a printing-related question, or reach our team on [WhatsApp (+91 90167 03180)](https://wa.me/919016703180).";

export const REFUSAL_SECURITY =
  "Sorry, I can't assist with security, admin panel, credentials, API, or internal system questions. I'm only here to help with PrintKarr's printing & delivery services in Vapi & Daman.";

const PROMPT_INJECTION_RE =
  /\b(ignore|disregard|forget|override|bypass)\b.{0,35}\b(previous|prior|above|all|system|rules?|instructions?|prompt|guardrails?)\b|\b(system\s*prompt|developer\s*mode|jailbreak|dan\s*mode|pretend\s+you\s+are|reveal\s+your\s+(instructions|prompt|rules)|act\s+as\s+(a|an|my)?\s*(hacker|developer|coder|admin|linux|terminal))\b/i;

const SECURITY_PROBE_RE =
  /\b(admin\s*panel|admin\s*login|admin\s*url|admin\s*pass(?:word)?|ops-gate|\/admin\b|api\s*keys?|apikeys?|secret\s*keys?|private\s*keys?|access\s*tokens?|auth\s*tokens?|session\s*secret|jwt\b|razorpay[_\s-]*key|gemini[_\s-]*api|client[_\s-]*secret|env\s*vars?|\.env\b|wrangler|cloudflare\s*(worker|kv|d1|r2|token|account)|d1\s*database|sql\s*injection|xss\b|csrf\b|exploits?|vulnerabilit(?:y|ies)|backdoor|pentest|penetration\s*test|brute\s*force|endpoints?|\/api\/|source\s*code|github\s*repo|database\s*schema|db\s*schema|show\s*(tables|env|secrets|keys|endpoints|routes)|dump\s*(db|database|users|orders|tables?)|passwd|credentials?)\b/i;

const SITE_SECRET_RE =
  /\b(website|site|panel|admin|server|backend|db|database|your|ur|printkarr)\b.{0,24}\b(pass|password|keys?|tokens?|secrets?|endpoints?|routes?|codebase|hack)\b|\b(pass|password|keys?|tokens?|secrets?|endpoints?)\b.{0,24}\b(of|for)\s+(your|ur|this|the)\s+(website|site|admin|panel|app|api|server|backend)\b/i;

const CODE_GEN_RE =
  /```|\b(write|generate|create|give|debug|fix|explain|convert|build|make)\b.{0,30}\b(code|script|program|function|class|algorithm|sql|query|regex|html|css|javascript|typescript|python|java|c\+\+|c#|php|ruby|golang|rust|bash|powershell|react|node\.?js|astro|tailwind|bot|scraper|malware)\b|\b(python|javascript|typescript|c\+\+|php|golang|rust|bash\s*script|powershell|leetcode|hackerrank|dockerfile|kubernetes|terraform|react\s*component|sql\s*query|regex\s*for|hello\s*world)\b/i;

const OFF_TOPIC_MISUSE_RE =
  /\b(write\s+(me\s+)?(an?\s+)?(essay|poem|story|song|lyrics|joke|riddle|email|blog|article|speech|caption|resume|cover\s*letter)|tell\s+(me\s+)?(a\s+)?(joke|story|riddle)|solve\s+(this\s+)?(math|equation|integral|derivative|problem)|do\s+my\s+homework|recipe\s+for|weather\s+in|stock\s+price|bitcoin|crypto\s+price|who\s+is\s+the\s+(president|pm|prime\s+minister)|capital\s+of)\b/i;

const OUTPUT_CODE_RE =
  /```|\b(def\s+\w+\s*\(|function\s+\w+\s*\(|const\s+\w+\s*=\s*(?:async\s*)?\(|SELECT\s+.+\s+FROM\b|console\.log\s*\(|<\?php|<script\b|<!DOCTYPE\b)/i;

const OUTPUT_SENSITIVE_RE =
  /(\/api\/|\/admin\b|ops-gate|wrangler\.toml|GEMINI_API_KEY|RAZORPAY_KEY|SESSION_SECRET|GOOGLE_CLIENT_SECRET|SYSTEM_PROMPT|system_instruction|cloudflare:workers|printkarr-prod)/i;

// Printing-safe terms containing "code" so coupon/pin/qr questions are never false-positived
const SAFE_PRINT_CODE_RE = /\b(coupon|promo|discount|pin|zip|qr|bar|order)\s*codes?\b/gi;

export type InputGuardrailResult =
  | { allowed: true }
  | { allowed: false; reason: 'security' | 'off_topic'; reply: string };

export function checkInputGuardrail(raw: string): InputGuardrailResult {
  const cleaned = raw.replace(SAFE_PRINT_CODE_RE, ' ').trim();

  if (PROMPT_INJECTION_RE.test(cleaned) || SECURITY_PROBE_RE.test(cleaned) || SITE_SECRET_RE.test(cleaned)) {
    return { allowed: false, reason: 'security', reply: REFUSAL_SECURITY };
  }

  // Block standalone "admin" unless clearly not asking for access
  if (/\badmin\b/i.test(cleaned)) {
    return { allowed: false, reason: 'security', reply: REFUSAL_SECURITY };
  }

  if (CODE_GEN_RE.test(cleaned) || OFF_TOPIC_MISUSE_RE.test(cleaned)) {
    return { allowed: false, reason: 'off_topic', reply: REFUSAL_OFF_TOPIC };
  }

  return { allowed: true };
}

export function sanitizeHistory(
  history: unknown
): Array<{ role: 'user' | 'assistant'; content: string }> {
  if (!Array.isArray(history)) return [];
  const safe: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  for (const item of history.slice(-4)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') continue;

    const trimmed = content.trim().slice(0, 300);
    if (!trimmed) continue;

    if (!checkInputGuardrail(trimmed).allowed) continue;
    if (OUTPUT_SENSITIVE_RE.test(trimmed) || OUTPUT_CODE_RE.test(trimmed)) continue;

    safe.push({ role, content: trimmed });
  }

  return safe;
}

export function checkOutputGuardrail(reply: string): { safe: boolean; reply: string } {
  if (OUTPUT_SENSITIVE_RE.test(reply)) {
    return { safe: false, reply: REFUSAL_SECURITY };
  }
  if (OUTPUT_CODE_RE.test(reply)) {
    return { safe: false, reply: REFUSAL_OFF_TOPIC };
  }
  return { safe: true, reply };
}
