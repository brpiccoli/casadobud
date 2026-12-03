import { readSseFrames } from './bud.sse';

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });
}

async function collect(chunks: string[]) {
  const frames = [];
  for await (const frame of readSseFrames(streamOf(chunks))) frames.push(frame);
  return frames;
}

describe('readSseFrames', () => {
  it('junta frames partidos em vários pedaços', async () => {
    const frames = await collect([
      'event: texto.delta\ndata: {"t":"Ol',
      'á"}\n\nevent: turno.fim\ndata: {"rodada":1}\n\n',
    ]);

    expect(frames).toEqual([
      { event: 'texto.delta', data: '{"t":"Olá"}' },
      { event: 'turno.fim', data: '{"rodada":1}' },
    ]);
  });

  it('ignora o heartbeat e aceita CRLF', async () => {
    const frames = await collect([': ping\n\n', 'event: erro\r\ndata: {"codigo":"X"}\r\n\r\n']);

    expect(frames).toEqual([{ event: 'erro', data: '{"codigo":"X"}' }]);
  });

  it('entrega o último frame mesmo sem a linha em branco final', async () => {
    const frames = await collect(['event: turno.fim\ndata: {}']);

    expect(frames).toEqual([{ event: 'turno.fim', data: '{}' }]);
  });
});
