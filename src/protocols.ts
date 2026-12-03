export const protocols = [
  { id: 'http', name: 'HTTP', scenario: 'http4', description: 'Solicitud con identificador único y respuesta HTTP del servidor.' },
  { id: 'dns', name: 'DNS', scenario: 'dns', description: 'Resolución de un nombre nuevo y comparación con la dirección utilizada por Chrome.' },
  { id: 'tcp', name: 'TCP', scenario: 'http4', description: 'Establecimiento de la conexión que transporta la solicitud HTTP.' },
  { id: 'udp', name: 'UDP', scenario: 'webrtc', description: 'Datagramas en los puertos seleccionados por una conexión WebRTC.' },
  { id: 'ipv4', name: 'IPv4', scenario: 'http4', description: 'Navegación a 127.0.0.1 y cabeceras IPv4 de su solicitud.' },
  { id: 'ipv6', name: 'IPv6', scenario: 'ipv6', description: 'Navegación a ::1 y cabeceras IPv6 de su solicitud.' },
  { id: 'tls', name: 'TLS', scenario: 'tls', description: 'Negociación TLS del navegador y ClientHello de la conexión HTTPS.' },
  { id: 'websocket', name: 'WebSocket', scenario: 'websocket', description: 'Envío y recepción del mismo mensaje único por WebSocket.' },
  { id: 'quic', name: 'QUIC', scenario: 'quic', description: 'HTTP/3 negociado por Chrome y paquetes QUIC contra Caddy local.' },
  { id: 'stun', name: 'STUN', scenario: 'webrtc', description: 'Binding Request y su respuesta durante la conectividad WebRTC.' },
  { id: 'turn', name: 'TURN', scenario: 'turn', description: 'Asignación TURN y sesión que obliga a utilizar retransmisión.' },
  { id: 'dtls', name: 'DTLS', scenario: 'webrtc', description: 'Negociación DTLS y transporte conectado en Chrome.' },
  { id: 'sctp', name: 'SCTP', scenario: 'webrtc', description: 'Canal SCTP conectado y mensaje entregado sobre el transporte DTLS capturado.' },
  { id: 'srtp', name: 'SRTP', scenario: 'webrtc', description: 'Vídeo sintético recibido, cifrado SRTP y SSRC coincidente en el tráfico.' },
  { id: 'srtcp', name: 'SRTCP', scenario: 'webrtc', description: 'Informes remotos y estructura de control cifrada con índice SRTCP.' },
] as const;
export type Protocol = typeof protocols[number];
export function findProtocol(id: string) { return protocols.find(protocol => protocol.id === id); }
