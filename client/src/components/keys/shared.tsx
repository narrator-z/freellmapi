import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import type { ApiKeyModel, Platform, ProviderQuotaState } from '../../../../shared/types'
import { ExternalLink } from 'lucide-react'
import { useI18n } from '@/i18n'

export interface PlatformEntry { value: string; label: string; url: string; keyless?: boolean; hidden?: boolean }

// Small "Get API key" external link shown next to a provider (#137).
export function GetKeyLink({ url }: { url: string }) {
  const { t } = useI18n()
  if (!url) return null
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
    >
      {t('keys.getApiKey')}
      <ExternalLink className="size-3" />
    </a>
  )
}

// Specialist platforms bill a real account, so the key form spells out the
// one-line setup instead of leaving the user to infer it from the key format.
export function SpecialistKeyHelp({ platform }: { platform: string }) {
  if (platform === 'apiverve') return <p className="text-xs text-muted-foreground">
    Paste your apv_ API key. The Free plan shares 200 credits/month across APIs. Embeddings accept up to four texts per request. Sentiment is explicit only.
  </p>
  if (platform === 'cloudinary') return <p className="text-xs text-muted-foreground">
    Enable the free Image Generation add-on, then paste cloudinary://API_KEY:API_SECRET@CLOUD_NAME. Use a free environment without paid overages. 50 credits/month shared across image models.
  </p>
  if (platform === 'replicavox') return <p className="text-xs text-muted-foreground">
    Use only your own Free key for personal, non-commercial speech. Select replicavox-signature-v1 explicitly on localhost with your unified key. No shared access or automatic fallback.
  </p>;
  if (platform === 'nyckel') return <p className="text-xs text-muted-foreground">
    Copy Text Sentiment Analyzer into your account, then paste clientId:clientSecret:functionId. Use an account without paid overages. 100 free calls/month shared. Only explicit sentiment requests are sent.
  </p>
  return null
}

// Platform list fetched from server (GET /api/keys/platforms). Driven by the
// provider registry: upstream hand-maintained providers + catalog auto-registered.
// Falls back to a static list while the request is in flight.
const FALLBACK_PLATFORMS: PlatformEntry[] = [
  { value: 'aclide', label: 'ACLIDE (shared monthly credits)', url: 'https://aclide.com/en/dashboard/api-keys', hidden: true },
  { value: 'speka', label: 'Speka ($1 shared monthly credits)', url: 'https://speka.me/dashboard/keys' },
  { value: 'kenari', label: 'Kenari (shared daily free chat and images)', url: 'https://kenari.id' },
  { value: 'kiosapi', label: 'KiosAPI (shared daily free chat)', url: 'https://kiosapi.id/dashboard/keys' },
  { value: 'beatapi', label: 'BeatAPI (JEV decisions; temporary free offer)', url: 'https://beatapi.io' },
  // #1804: decision-only and keyless. Listed here so the Keys page can add the
  // anonymous sentinel the decision router needs to consider them configured.
  { value: 'halx', label: 'HAL-X (keyless decisions)', url: 'https://hal-x.ai', keyless: true },
  { value: 'aisense', label: 'AI SENSE (keyless decisions)', url: 'https://www.aisense.no/free-public-api-decide-api-endpoint', keyless: true },
  { value: 'classifierdev', label: 'classifier.dev (keyless decisions)', url: 'https://classifier.dev/developers', keyless: true },
  { value: 'tanod', label: 'Tanod (keyless, shared daily calls)', url: 'https://tanod.dev/pricing/', keyless: true },
  { value: 'nutrient', label: 'Nutrient (use Free with paid overages off)', url: 'https://dashboard.nutrient.io' },
  { value: 'apinex', label: 'APINex (shared daily free chat and decisions)', url: 'https://apinex.bond/keys' },
  { value: 'onomeo', label: 'onomeo (30 free calls / 5 hours, shared)', url: 'https://onomeo.com/dashboard' },
  { value: 'iteracompute', label: 'IteraCompute (30M free tokens / month, shared)', url: 'https://iteracompute.com/free/' },
  { value: 'typhoon', label: 'Typhoon (free research API)', url: 'https://playground.opentyphoon.ai' },
  { value: 'plugsky', label: 'Plugsky (free chat aliases)', url: 'https://plugsky.com/dashboard' },
  { value: 'inferbase', label: 'Inferbase (shared monthly and daily allowance)', url: 'https://inferbase.ai' },
  { value: 'simplellm', label: 'SimpleLLM (shared hourly and daily free quota)', url: 'https://app.simplellm.eu' },
  { value: 'llmtr', label: 'LLMTR (daily free-model quotas)', url: 'https://llmtr.com' },
  { value: 'gizmo', label: 'Gizmo (monthly free-model requests)', url: 'https://gizmoplatforms.com/developers' },
  { value: 'blockrun', label: 'BlockRun (zero-priced models)', url: 'https://user.blockrun.ai/dashboard/keys' },
  { value: 'moondream', label: 'Moondream ($5 shared monthly credits)', url: 'https://moondream.ai/c/cloud/api-keys' },
  { value: 'jamai', label: 'JamAI Base (monthly ELLM allowance)', url: 'https://cloud.jamaibase.com' },
  { value: 'nabh', label: 'nabh.cloud (50 shared monthly credits)', url: 'https://app.nabh.cloud' },
  { value: 'novai', label: 'NovAI (daily free chat + video quota)', url: 'https://aiapi-pro.com' },
  { value: 'apify', label: 'Apify (Free plan · shared monthly credit for video, images and embeddings)', url: 'https://console.apify.com/settings/integrations' },
  { value: 'varosity', label: 'Varosity (one-time $1.50 starter credit)', url: 'https://varosity.ai/app/keys/api-keys' },
  { value: 'speechflow', label: 'SpeechFlow (file transcription)', url: 'https://speechflow.io' },
  { value: 'sttai', label: 'STT.ai (file transcription, optional key)', url: 'https://stt.ai/account/#tab-api', keyless: true },
  { value: '60db', label: '60db (Free plan · shared monthly chat, speech and decision credits)', url: 'https://60db.ai' },
  { value: 'meldport', label: 'Meldport (monthly free tokens)', url: 'https://console.meldport.com' },
  { value: 'rime', label: 'Rime (shared monthly TTS / transcription credits)', url: 'https://app.rime.ai' },
  { value: 'typecast', label: 'Typecast (15K credits/month; non-commercial, attribution required)', url: 'https://studio.typecast.ai/developers/api' },
  { value: 'cartesia', label: 'Cartesia (20K shared credits/month; non-commercial Free plan)', url: 'https://play.cartesia.ai/keys' },
  { value: 'silvr', label: 'SilvR AI ($3.50 shared daily allowance)', url: 'https://dashboard.silvrai.net' },
  { value: 'replicavox', label: 'Replicavox (personal TTS only; local, explicit model)', url: 'https://www.replicavox.com/' },
  { value: 'freetts', label: 'FreeTTS (personal use only; watermarked TTS)', url: 'https://freetts.org/dashboard?section=api-keys' },
  { value: 'voidai', label: 'VoidAI (daily credits; verified Discord required)', url: 'https://voidai.app/dashboard/settings' },
  { value: 'meganova', label: 'MegaNova (interactive only; turn off paid overages)', url: 'https://console.meganova.ai' },
  { value: 'munito', label: 'Munito AI (daily free chat; use an unfunded, phone-verified account)', url: 'https://console.munito.ai/keys' },
  { value: 'freeinference', label: 'FreeInference (research; requests logged)', url: 'https://freeinference.org' },
  { value: 'freemodel', label: 'FreeModel (monthly allowance; Telegram verification)', url: 'https://freemodel.in/dashboard' },
  { value: 'google', label: 'Google AI Studio', url: 'https://aistudio.google.com/apikey' },
  { value: 'groq', label: 'Groq', url: 'https://console.groq.com/keys' },
  { value: 'cerebras', label: 'Cerebras', url: 'https://cloud.cerebras.ai' },
  { value: 'sail', label: 'Sail Research ($5 monthly with payment method)', url: 'https://app.sailresearch.com' },
  { value: 'electronhub', label: 'ElectronHub (shared weekly credits)', url: 'https://app.electronhub.ai' },
  { value: 'experiential', label: 'Experiential Labs (shared monthly credits)', url: 'https://platform.experientiallabs.ai' },
  { value: 'router9', label: 'Router9 (shared monthly credits)', url: 'https://www.router9.com' },
  { value: 'septor', label: 'Septor Labs (daily free-model quota)', url: 'https://septorlabs.com/dashboard' },
  { value: 'clod', label: 'CLōD (shared daily free requests)', url: 'https://app.clod.io' },
  { value: 'speechify', label: 'Speechify (monthly free TTS characters)', url: 'https://platform.speechify.ai' },
  { value: 'freeai', label: 'Free.ai (speech, transcription and embeddings)', url: 'https://free.ai/account/#api-keys' },
  { value: 'roboflow', label: 'Roboflow (CLIP embeddings; shared monthly credits)', url: 'https://app.roboflow.com' },
  { value: 'blaze', label: 'BlazeAPI (daily free tokens; Discord verification)', url: 'https://blazeapi.org/dashboard' },
  { value: 'lucidity', label: 'Lucidity Composite (daily free-model requests)', url: 'https://composite.lucidity.sh' },
  { value: 'airforce', label: 'Api.Airforce (daily free requests; 1 per minute)', url: 'https://api.airforce' },
  { value: 'dreamprompting', label: 'DreamPrompting (rolling 24h free tokens and requests)', url: 'https://dreamprompting.com' },
  { value: 'waterfall', label: 'Waterfall (community free models)', url: 'https://getwaterfall.org', hidden: true },
  { value: 'bai', label: 'B.AI (promotional free model)', url: 'https://b.ai' },
  { value: 'radeon', label: 'AMD Radeon Cloud (free shared models)', url: 'https://developer.amd.com.cn/radeon/tokenfactory' },
  { value: 'nvidia', label: 'NVIDIA NIM', url: 'https://build.nvidia.com/settings/api-keys' },
  { value: 'mistral', label: 'Mistral', url: 'https://console.mistral.ai/api-keys/' },
  { value: 'openrouter', label: 'OpenRouter', url: 'https://openrouter.ai/keys' },
  { value: 'cohere', label: 'Cohere', url: 'https://dashboard.cohere.com/api-keys' },
  { value: 'cloudflare', label: 'Cloudflare Workers AI', url: 'https://dash.cloudflare.com' },
  { value: 'zhipu', label: 'Zhipu AI (Z.ai)', url: 'https://z.ai/manage-apikey/apikey-list' },
  { value: 'ollama', label: 'Ollama Cloud', url: 'https://ollama.com/settings/keys' },
  { value: 'kilo', label: 'Kilo Gateway (no key needed)', url: 'https://app.kilo.ai', keyless: true },
  { value: 'pollinations', label: 'Pollinations', url: 'https://enter.pollinations.ai' },
  { value: 'ovh', label: 'OVH AI Endpoints (no key needed)', url: 'https://endpoints.ai.cloud.ovh.net', keyless: true },
  { value: 'llm7', label: 'LLM7 (anon ok)', url: 'https://llm7.io' },
  { value: 'huggingface', label: 'HuggingFace Router', url: 'https://huggingface.co/settings/tokens' },
  { value: 'hfspaces', label: 'Hugging Face Spaces (image and video · shared daily GPU time)', url: 'https://huggingface.co/settings/tokens', keyless: true },
  { value: 'opencode', label: 'OpenCode Zen (paid models only)', url: 'https://opencode.ai/auth' },
  { value: 'agnes', label: 'Agnes AI (free key)', url: 'https://platform.agnes-ai.com' },
  { value: 'reka', label: 'Reka (prepaid credits)', url: 'https://platform.reka.ai' },
  { value: 'siliconflow', label: 'SiliconFlow (image + TTS)', url: 'https://siliconflow.com' },
  { value: 'routeway', label: 'Routeway (free key)', url: 'https://routeway.ai' },
  { value: 'bazaarlink', label: 'BazaarLink (free key)', url: 'https://bazaarlink.ai' },
  { value: 'ainative', label: 'AINative Studio (paid credits)', url: 'https://ainative.studio', hidden: true },
  { value: 'aion', label: 'Aion Labs (free key)', url: 'https://www.aionlabs.ai' },
  { value: 'requesty', label: 'Requesty (free key)', url: 'https://www.requesty.ai' },
  { value: 'navy', label: 'NavyAI (free key)', url: 'https://api.navy' },
  { value: 'nara', label: 'NaraRouter (free key)', url: 'https://router.bynara.id' },
  { value: 'sealion', label: 'SEA-LION (free key)', url: 'https://sea-lion.ai' },
  { value: 'orcarouter', label: 'OrcaRouter (free key)', url: 'https://www.orcarouter.ai' },
  { value: 'unorouter', label: 'UnoRouter (free key)', url: 'https://unorouter.com' },
  { value: 'xkiro', label: 'xKiro (free key)', url: 'https://xkiro.com' },
  // AnyAPI advertises 100K tokens/day free, but live testing on 2026-08-10
  // could not get a single free-tier request served (see
  // CATALOG-ANYAPI-SMOKE-2026-08-10 in the ops repo). No quota claim until
  // their free tier demonstrably works.
  { value: 'anyapi', label: 'AnyAPI (free key)', url: 'https://anyapi.ai' },
  // Free during the beta with no rate limit, then 5K in + 1K out tokens/hour, 2026-11-10.
  { value: 'puter', label: 'Puter (use a dedicated free account token)', url: 'https://puter.com/dashboard' },
  { value: 'cheapllm', label: 'cheapllm.shop (free: DeepSeek V4.1 Flash)', url: 'https://cheapllm.shop/signup' },
  // Free plan, no card: `auto` and `hrllm`, 20 requests/minute, 2026-11-23.
  { value: 'llmkiwi', label: 'LLM.kiwi (free: auto router)', url: 'https://llm.kiwi/dashboard' },
  // Free models in a mixed free/paid relay; some need a linked Discord, 2026-11-23.
  { value: 'tokenreply', label: 'TokenReply (free models)', url: 'https://www.tokenreply.com/console/token' },  { value: 'modelscope', label: 'ModelScope (free key, needs Aliyun cn binding)', url: 'https://modelscope.cn/my/myaccesstoken' },
  { value: 'aihorde', label: 'AI Horde (no key needed, slow)', url: 'https://aihorde.net/register', keyless: true },
  // Chinese domestic providers. All four gate API access behind real-name
  // verification on the cloud account, so the label says so up front rather
  // than letting a user mint a key that 401s on every call (the ModelScope
  // lesson, #581). LongCat is the one that takes an overseas email signup.
  { value: 'qianfan', label: 'Baidu Qianfan (free ERNIE, needs cn real-name)', url: 'https://console.bce.baidu.com/qianfan/overview' },
  { value: 'volcengine', label: 'Volcengine Ark (free daily, needs cn real-name)', url: 'https://console.volcengine.com/ark' },
  { value: 'longcat', label: 'LongCat (free daily, email signup ok)', url: 'https://longcat.chat/platform' },
  { value: 'xfyun', label: 'iFlytek Spark (free Lite, needs cn real-name)', url: 'https://console.xfyun.cn' },
  // Mirrored from upstream's static registry (#1804, #1917, #1938). The server
  // has no /api/keys/platforms route, so this fallback IS what users see when
  // that request 404s — labels/URLs must stay in sync with upstream.
  { value: 'halx', label: 'HAL-X (keyless decisions)', url: 'https://hal-x.ai', keyless: true },
  { value: 'aisense', label: 'AI SENSE (keyless decisions)', url: 'https://www.aisense.no/free-public-api-decide-api-endpoint', keyless: true },
  { value: 'zro', label: 'Zro / MoonMath.ai (shared daily free usage)', url: 'https://zro.moonmath.ai/api-keys' },
  { value: 'varosity', label: 'Varosity (one-time $1.50 starter credit)', url: 'https://varosity.ai/app/keys/api-keys' },
  { value: 'rime', label: 'Rime (shared monthly TTS / transcription credits)', url: 'https://app.rime.ai' },
  { value: 'typecast', label: 'Typecast (15K credits/month; non-commercial, attribution required)', url: 'https://studio.typecast.ai/developers/api' },
  { value: 'cartesia', label: 'Cartesia (20K shared credits/month; non-commercial Free plan)', url: 'https://play.cartesia.ai/keys' },
  { value: 'silvr', label: 'SilvR AI ($3.50 shared daily allowance)', url: 'https://dashboard.silvrai.net' },
  { value: 'freetts', label: 'FreeTTS (personal use only; watermarked TTS)', url: 'https://freetts.org/dashboard?section=api-keys' },
  { value: 'freeinference', label: 'FreeInference (research; requests logged)', url: 'https://freeinference.org' },
  { value: 'freemodel', label: 'FreeModel (monthly allowance; Telegram verification)', url: 'https://freemodel.in/dashboard' },
  { value: 'powertokens', label: 'PowerTokens (free: glm-4.7-flash)', url: 'https://www.powertokens.ai' },
]

// Static platform registry consumed by upstream-derived pure helpers such as
// `groupProviders` in client/src/lib/providers.ts, which iterate a fixed
// PLATFORMS list to seed the grouped provider view. The fork stays
// registry-driven at runtime via `usePlatforms()` (GET /api/keys/platforms,
// falling back to this same list), but the static alias is required so those
// helpers keep working without an async hook.
//
// Typed as upstream declares it — `{ value: Platform; ... }[]` — because the
// upstream helpers assign `p.value` straight into `Platform`-typed fields
// (ProviderSummary.platform / GroupedProvider.platform). The fork's own
// `PlatformEntry.value` is deliberately the wider `string` (the API list can
// carry catalog-auto-registered platforms outside the union), so the narrow
// view is applied here, at the single point where upstream expects it.
type StaticPlatformEntry = { value: Platform; label: string; url: string; keyless?: boolean; hidden?: boolean }
export const PLATFORMS: StaticPlatformEntry[] =
  FALLBACK_PLATFORMS as unknown as StaticPlatformEntry[]

/** Providers a new user can pick. `hidden` entries (aclide, waterfall) keep
 *  their metadata for saved keys but stay out of the add-provider pickers. */
export const LISTED_PLATFORMS: StaticPlatformEntry[] = PLATFORMS.filter(p => !p.hidden)

// Sort platforms alphabetically by label so long lists (Search / Add key
// dropdown) are scannable instead of in raw provider-registry order.
function sortPlatforms(ps: PlatformEntry[]): PlatformEntry[] {
  return [...ps].sort((a, b) =>
    a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }),
  )
}

export function usePlatforms(): PlatformEntry[] {
  const { data } = useQuery<PlatformEntry[]>({
    queryKey: ['platforms'],
    queryFn: () => apiFetch('/api/keys/platforms'),
    staleTime: 5 * 60 * 1000,
    placeholderData: FALLBACK_PLATFORMS,
  })
  return sortPlatforms(data?.length ? data : FALLBACK_PLATFORMS)
}

// 'custom' is configured through its own form (base URL + model), not the
// generic key dropdown — but it still appears in the grouped provider list.
export const CUSTOM_GROUP: { value: string; label: string; url: string } = {
  value: 'custom',
  label: 'Custom (OpenAI-compatible)',
  url: '',
}

export const CUSTOM_MODEL_KIND_LABEL: Record<ApiKeyModel['kind'], string> = {
  chat: 'keys.customTypeChat',
  embedding: 'keys.customTypeEmbedding',
  image: 'keys.customTypeImage',
  audio: 'keys.customTypeAudio',
  transcription: 'keys.customTypeTranscription',
  search: 'keys.customTypeSearch',
  decision: 'keys.customTypeDecision',
}

export function customModelDeleteKey(model: ApiKeyModel): string {
  return `${model.kind}:${model.id}`
}

export function customModelDeletePath(model: ApiKeyModel): string {
  if (model.kind === 'chat') return `/api/models/custom/${model.id}`
  if (model.kind === 'embedding') return `/api/embeddings/custom/${model.id}`
  return `/api/media/custom/${model.id}`
}

export const statusDot: Record<string, string> = {
  healthy: 'bg-emerald-500',
  rate_limited: 'bg-amber-500',
  invalid: 'bg-rose-500',
  error: 'bg-rose-500',
  unknown: 'bg-muted-foreground/40',
}

export const statusLabelKey: Record<string, string> = {
  healthy: 'status.healthy',
  rate_limited: 'status.rateLimited',
  invalid: 'status.invalid',
  error: 'status.error',
  unknown: 'status.unchecked',
}

export interface HealthPlatform {
  platform: string
  totalKeys: number
  healthyKeys: number
  rateLimitedKeys: number
  invalidKeys: number
  errorKeys: number
  unknownKeys: number
}

export interface HealthData {
  platforms: HealthPlatform[]
  keys: { id: number; platform: string; status: string; lastCheckedAt: string | null; lastHealthyAt?: string | null; lastHealthError: string | null }[]
  quotaStates: ProviderQuotaState[]
}
