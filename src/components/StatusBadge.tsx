import type { CallState } from '../types'

const STATE_CONFIG: Record<CallState, { label: string; color: string }> = {
  idle: { label: 'Idle', color: '#888' },
  initiating: { label: 'Initiating...', color: '#f59e0b' },
  connecting: { label: 'Connecting...', color: '#f59e0b' },
  dialing: { label: 'Dialing...', color: '#3b82f6' },
  ringing: { label: 'Ringing...', color: '#8b5cf6' },
  connected: { label: 'Connected', color: '#10b981' },
  disconnected: { label: 'Disconnected', color: '#6b7280' },
  error: { label: 'Error', color: '#ef4444' },
}

interface Props {
  state: CallState
}

export function StatusBadge({ state }: Props) {
  const { label, color } = STATE_CONFIG[state]
  const isActive = ['dialing', 'ringing', 'connected', 'connecting', 'initiating'].includes(state)

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: color,
          display: 'inline-block',
          boxShadow: isActive ? `0 0 0 3px ${color}33` : 'none',
          animation: isActive ? 'pulse 1.5s infinite' : 'none',
        }}
      />
      <span style={{ fontWeight: 500, color, fontSize: 14 }}>{label}</span>
    </div>
  )
}
