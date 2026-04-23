export interface CallResponse {
  status: number
  message: string
  data: {
    phoneNumber: string
    sessionId: string
    endpointUrl: string
  }
}

export interface InitCallPayload {
  phoneNumber: string
  timeout?: number
  callerId?: string
  audio?: {
    input: string
    output: string
    transport?: 'socket' | 'webrtc'
  }
}

export type DialStatus = 'Dialing' | 'Ringing' | 'Connected' | 'Disconnected'

export type SignalingEvent =
  | { type: 'webrtc:offer'; sdp: string }
  | { type: 'webrtc:answer'; sdp: string }
  | { type: 'webrtc:ice'; candidate: RTCIceCandidateInit }
  | { type: 'webrtc:error'; code: string; message: string }

export interface CDR {
  disposition: string
  duration: number
  sessionId: string
  phoneNumber: string
}

export type CallState =
  | 'idle'
  | 'initiating'
  | 'connecting'
  | 'dialing'
  | 'ringing'
  | 'connected'
  | 'disconnected'
  | 'error'
