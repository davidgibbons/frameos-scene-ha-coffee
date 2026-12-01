// @name Home Assistant Coffee
// @background #1a120d
// @refresh 60
// How old the coffee in the pot is. Reads one Home Assistant entity (the
// Entity setting, an input_datetime) with the account's Home Assistant
// settings, and draws a mug that empties as the pot goes stale.

function brewedAt(entity: string): { at?: number; time?: string; error?: string } {
  const url = String(frameos.getSetting('homeAssistant', 'url') || '').trim().replace(/\/+$/, '')
  const token = String(frameos.getSetting('homeAssistant', 'accessToken') || '').trim()
  if (!url || !token) return { error: 'Set the Home Assistant URL and access token in FrameOS: Settings, Home Assistant.' }
  const reply = frameos.httpRequest(`${url}/api/states/${entity}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    timeoutMs: 8000,
  })
  if (reply.status === 401 || reply.status === 403) return { error: 'Home Assistant refused the access token.' }
  if (reply.status === 404) return { error: `${entity} is not in Home Assistant.` }
  if (reply.status !== 200) return { error: `Could not reach Home Assistant: ${reply.error || `HTTP ${reply.status}`}` }
  try {
    const entityState = JSON.parse(reply.body)
    const a = entityState.attributes || {}
    // The age comes from the epoch timestamp; the clock time from the state
    // string ("2026-12-01 07:42:00"), which is in Home Assistant's timezone, not the frame's.
    return typeof a.timestamp === 'number'
      ? { at: a.timestamp * 1000, time: String(entityState.state || '').slice(11, 16) }
      : { error: `${entity} has no date and time.` }
  } catch (e) {
    return { error: 'Home Assistant sent something that is not JSON.' }
  }
}

const ageText = (ms: number) => {
  const min = Math.max(0, Math.floor(ms / 60000))
  if (min < 1) return 'Just now'
  if (min < 60) return `${min} min`
  if (min < 48 * 60) return `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`
  return `${Math.floor(min / 1440)} days`
}

// "07:42" or "19:05" to "7:42 AM" or "7:05 PM".
const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return Number.isFinite(h) && Number.isFinite(m) ? `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` : ''
}

export function get(app, context) {
  const W = context.imageWidth ?? app.frame.width
  const H = context.imageHeight ?? app.frame.height
  // Everything is sized in u, a share of the canvas: a square or portrait
  // screen stacks the mug over the words (100u tall), a wide one puts them
  // side by side (160u wide).
  const stack = W < H * 1.3
  const u = stack ? Math.min(W, H) / 100 : Math.min(W / 160, H / 100)
  const p = (n: number) => Math.round(n * u)

  const entity = String(app.state.entity || 'input_datetime.coffee_brewed_at').trim()
  const { at, time, error } = brewedAt(entity)
  if (!at)
    return (
      <div className={`flex w-full h-full items-center justify-center text-center p-[${p(8)}px] bg-[#1a120d] text-[#c9b8a8] text-[${p(5)}px]`}>
        {error}
      </div>
    )

  // Stage ends, in hours, from the scene's settings: no rebuild to change them.
  const setting = (name: string, fallback: number) => {
    const value = Number(app.state[name])
    return Number.isFinite(value) && value > 0 ? value : fallback
  }
  const freshH = setting('freshMinutes', 30) / 60
  const goodH = setting('goodHours', 4)
  const staleH = setting('staleHours', 8)
  const sadH = setting('sadHours', 12)
  const stages: [number, string, string][] = [
    [freshH, 'Fresh pot', '#f5b971'],
    [goodH, 'Still good', '#e0a15e'],
    [staleH, 'Getting stale', '#c9824a'],
    [Infinity, 'Brew a new pot', '#e5675a'],
  ]
  const now = Date.now()
  const hours = (now - at) / 3600000
  const [, label, accent] = stages.find(([upTo]) => hours < upTo)!
  const level = Math.max(0.06, 1 - hours / staleH)
  const fresh = hours < freshH
  const sad = hours >= sadH

  // Two eyes and a frown: the top half of a ring, clipped by a box half its height.
  const ink = 'bg-[#4a2c1a]'
  const eye = <div className={`w-[${p(2.4)}px] h-[${p(2.4)}px] rounded-full ${ink}`} />
  const face = (
    <div className={`flex flex-col items-center gap-[${p(1.8)}px]`}>
      <div className={`flex flex-row gap-[${p(7)}px]`}>{eye}{eye}</div>
      <div className={`w-[${p(11)}px] h-[${p(3.5)}px] overflow-hidden`}>
        <div className={`w-[${p(11)}px] h-[${p(11)}px] rounded-full border-[${p(1.4)}px] border-[#4a2c1a]`} />
      </div>
    </div>
  )

  // The mug: steam (when fresh), a cup whose coffee drains with age, a handle, a saucer.
  const cupW = p(stack ? 30 : 44)
  const cupH = Math.round(cupW * 0.9)
  const wall = p(1.5)
  const mug = (
    <div className="flex flex-col items-center shrink-0">
      <div className={`flex items-end gap-[${p(3)}px] h-[${p(8)}px] mb-[${p(1.5)}px]`}>
        {fresh ? [5, 8, 4].map((h) => <div className={`w-[${p(1.2)}px] h-[${p(h)}px] rounded-full bg-[#5a4537]`} />) : null}
      </div>
      <div className="flex flex-row items-center">
        <div className={`flex flex-col justify-end w-[${cupW}px] h-[${cupH}px] p-[${wall}px] rounded-b-[${p(7)}px] rounded-t-[${p(1.5)}px] bg-[#e9ded3]`}>
          <div className="flex-1 flex items-center justify-center">{sad ? face : null}</div>
          <div className={`w-full h-[${Math.round((cupH - 2 * wall) * level)}px] rounded-b-[${p(5.5)}px] rounded-t-[${p(0.6)}px] bg-[#4a2c1a]`} />
        </div>
        <div className={`w-[${p(8)}px] h-[${p(14)}px] rounded-r-full border-[${p(2.4)}px] border-[#e9ded3]`} />
      </div>
      <div className={`w-[${cupW + p(14)}px] h-[${p(2)}px] mt-[${p(1.2)}px] rounded-full bg-[#3a2a20]`} />
    </div>
  )

  const words = (
    <div className={`flex flex-col ${stack ? 'items-center' : 'items-start'} gap-[${p(1)}px]`}>
      <span className={`text-[${p(4.5)}px] tracking-widest uppercase text-[#a08a78] whitespace-nowrap`}>Coffee brewed</span>
      <span className={`text-[${p(stack ? 16 : 20)}px] font-bold leading-none whitespace-nowrap text-[${accent}]`}>{ageText(now - at)}</span>
      <span className={`text-[${p(4.5)}px] text-[#c9b8a8] whitespace-nowrap`}>{`${hours < 1 / 60 ? "" : "ago · "}at ${clock(time || "")}`}</span>
      <span className={`mt-[${p(2)}px] px-[${p(3.5)}px] py-[${p(1)}px] rounded-full text-[${p(4.5)}px] font-bold whitespace-nowrap bg-[${accent}] text-[#1a120d]`}>{label}</span>
    </div>
  )

  // Pixel shift: the layout moves to one of nine spots, a new one each minute,
  // so no pixel shows the same thing all day.
  const spot = Math.floor(now / 60000) % 9
  const dx = ((spot % 3) - 1) * p(1.5)
  const dy = (Math.floor(spot / 3) - 1) * p(1.5)
  const pad = p(4)

  return (
    <div className={`flex ${stack ? 'flex-col' : 'flex-row'} w-full h-full items-center justify-center gap-[${p(stack ? 4 : 8)}px] pl-[${pad + dx}px] pr-[${pad - dx}px] pt-[${pad + dy}px] pb-[${pad - dy}px] bg-[#1a120d] overflow-hidden`}>
      {mug}
      {words}
    </div>
  )
}

// The frame schedule cannot send turnOff / turnOn itself, but it can send a
// scene's own events, so the scene passes these two on.
export function onEvent(app, context) {
  if (context.event === 'screenOff') frameos.dispatch('turnOff')
  else if (context.event === 'screenOn') frameos.dispatch('turnOn')
  return false
}
