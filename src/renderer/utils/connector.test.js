// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import connector from '@/renderer/utils/connector';

function installIpc() {
  const ipc = {
    listen: vi.fn(),
    load: vi.fn(),
    registerMenu: vi.fn(),
    restart: vi.fn(),
    returnInput: vi.fn(),
    saveConfig: vi.fn(),
  };
  window.ipc = ipc;
  return ipc;
}

describe('connector', () => {
  let ipc;

  beforeEach(() => {
    ipc = installIpc();
  });

  it('starts listening and loads on ready', () => {
    connector.ready();
    expect(ipc.listen).toHaveBeenCalledTimes(1);
    expect(ipc.load).toHaveBeenCalledTimes(1);
  });

  it('dispatches registered actions', () => {
    const handler = vi.fn();
    connector.register('demo-action', handler);
    connector.ready();
    const dispatch = ipc.listen.mock.calls.at(-1)[0];
    dispatch({ action: 'demo-action', data: { value: 1 } });
    expect(handler).toHaveBeenCalledWith({ value: 1 });
  });

  it('swallows errors from unknown actions', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    connector.ready();
    const dispatch = ipc.listen.mock.calls.at(-1)[0];
    expect(() => dispatch({ action: 'nope', data: {} })).not.toThrow();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('forwards menu registration and commands', () => {
    const cb = vi.fn();
    connector.registerMenu(cb);
    expect(ipc.registerMenu).toHaveBeenCalledWith(cb);

    connector.restart();
    expect(ipc.restart).toHaveBeenCalled();

    connector.returnInput('key', 42);
    expect(ipc.returnInput).toHaveBeenCalledWith('key', 42);

    connector.saveConfig({ a: 1 });
    expect(ipc.saveConfig).toHaveBeenCalledWith({ a: 1 });
  });
});
