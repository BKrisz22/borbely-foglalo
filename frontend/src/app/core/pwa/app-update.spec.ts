import { TestBed } from '@angular/core/testing';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';

import { Message } from '../i18n/message';
import { Notifier } from '../ui/notifier';
import { AppUpdate, PAGE_RELOAD } from './app-update';

describe('AppUpdate', () => {
  const versionUpdates = new Subject<VersionEvent>();
  const unrecoverable = new Subject<unknown>();
  const reloadClicked = new Subject<void>();
  const asked: Message[] = [];
  const reload = vi.fn();

  function setup(isEnabled: boolean): AppUpdate {
    asked.length = 0;
    reload.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: SwUpdate, useValue: { isEnabled, versionUpdates, unrecoverable } },
        {
          provide: Notifier,
          useValue: {
            ask: (message: Message) => {
              asked.push(message);
              return reloadClicked;
            },
          },
        },
        { provide: PAGE_RELOAD, useValue: reload },
      ],
    });
    return TestBed.inject(AppUpdate);
  }

  const versionReady = {
    type: 'VERSION_READY',
    currentVersion: { hash: 'a' },
    latestVersion: { hash: 'b' },
  } as VersionEvent;

  it('kész új változatnál felajánlja az újratöltést, és a gombra újratölt', () => {
    setup(true).watch();

    versionUpdates.next({ type: 'VERSION_DETECTED', version: { hash: 'b' } } as VersionEvent);
    expect(asked).toEqual([]);

    versionUpdates.next(versionReady);
    expect(asked).toEqual([{ key: 'pwa.updateReady' }]);
    expect(reload).not.toHaveBeenCalled();

    reloadClicked.next();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('helyrehozhatatlan gyorsítótárnál azonnal újratölt', () => {
    setup(true).watch();
    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'teszt' });
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('service worker nélkül (fejlesztés közben) nem figyel semmit', () => {
    setup(false).watch();
    versionUpdates.next(versionReady);
    expect(asked).toEqual([]);
  });
});
