export type Trace = (kind: 'stage' | 'command' | 'stdout' | 'stderr' | 'browser' | 'check', text: string) => void;
export function formatCommand(command: string, args: string[]) {
  const quote = (value: string) => /^[\w./:=,@+-]+$/.test(value)
    ? value : "'" + value.replaceAll("'", "'\\''") + "'";
  return [command, ...args.map(value => value.startsWith('--user=') ? '--user=<credencial temporal>' : value)].map(quote).join(' ');
}
