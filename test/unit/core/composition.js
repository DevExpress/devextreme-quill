import Block from '../../../blots/block';
import Composition from '../../../core/composition';
import Emitter from '../../../core/emitter';

function getEmitterMock() {
  let emitCallCount = 0;
  const emitArgs = [];

  return {
    getMockInfo: () => ({
      emitCallCount,
      emitArgs,
    }),
    emitter: {
      emit: (eventName, event) => {
        emitCallCount += 1;
        emitArgs.push({
          eventName,
          event,
        });
      },
    },
  };
}

function getScrollMock(target) {
  const addEventListenerCallsArgs = [];
  let batchStartCallCount = 0;
  let batchEndCallCount = 0;

  return {
    getAddEventListenerArgs: () => ({
      addEventListenerCallsArgs,
    }),
    getMockInfo: () => ({
      batchEndCallCount,
      batchStartCallCount,
      addEventListenerCallsArgs,
    }),
    scroll: {
      domNode: {
        addEventListener: (name, callback) => {
          addEventListenerCallsArgs.push({
            name,
            callback,
          });
        },
      },
      find: () => {
        return new Block({ query() {} }, target);
      },
      batchStart: () => {
        batchStartCallCount += 1;
      },
      batchEnd: () => {
        batchEndCallCount += 1;
      },
    },
  };
}

describe('composition events', function () {
  it('subscription on compositionstart and compositionend events should be', function () {
    const scrollMock = getScrollMock({});

    new Composition(scrollMock.scroll, {});

    const { addEventListenerCallsArgs } = scrollMock.getAddEventListenerArgs();

    expect(addEventListenerCallsArgs.length).toStrictEqual(2);

    expect(addEventListenerCallsArgs[0].name).toStrictEqual('compositionstart');
    expect(typeof addEventListenerCallsArgs[0].callback).toStrictEqual('function');

    expect(addEventListenerCallsArgs[1].name).toStrictEqual('compositionend');
    expect(typeof addEventListenerCallsArgs[1].callback).toStrictEqual('function');
  });

  describe('events triggering', function () {
    let emitMock;
    let scrollMock;
    let eventArg;
    let composition;

    beforeEach(function () {
      const target = document.createElement('p');
      emitMock = getEmitterMock();

      scrollMock = getScrollMock(target);

      eventArg = {
        target,
      };

      composition = new Composition(
        scrollMock.scroll,
        emitMock.emitter,
      );
    });

    it('batchStart should be called when compositionstart event triggered', function () {
      const { addEventListenerCallsArgs } = scrollMock.getAddEventListenerArgs();

      addEventListenerCallsArgs[0].callback(eventArg);

      const { emitCallCount, emitArgs } = emitMock.getMockInfo();
      const { batchStartCallCount } = scrollMock.getMockInfo();

      expect(batchStartCallCount).toStrictEqual(1);
      expect(emitCallCount).toStrictEqual(2);
      expect(emitArgs[0].eventName).toStrictEqual(Emitter.events.COMPOSITION_BEFORE_START);
      expect(emitArgs[1].eventName).toStrictEqual(Emitter.events.COMPOSITION_START);
    });

    it('batchEnd should be called when compositionend event triggered', function () {
      const { addEventListenerCallsArgs } = scrollMock.getAddEventListenerArgs();

      addEventListenerCallsArgs[0].callback(eventArg);
      addEventListenerCallsArgs[1].callback(eventArg);

      const { emitCallCount, emitArgs } = emitMock.getMockInfo();
      const { batchEndCallCount } = scrollMock.getMockInfo();

      expect(batchEndCallCount).toStrictEqual(1);
      expect(emitCallCount).toStrictEqual(4);
      expect(emitArgs[2].eventName).toStrictEqual(Emitter.events.COMPOSITION_BEFORE_END);
      expect(emitArgs[3].eventName).toStrictEqual(Emitter.events.COMPOSITION_END);
    });

    it('isCompositionInProgress should return false when composition is not started', function () {
      const isCompositionStarted = composition.isCompositionInProgress();

      expect(isCompositionStarted).toStrictEqual(false);
    });

    it('isCompositionInProgress should return true when composition is started', function () {
      const { addEventListenerCallsArgs } = scrollMock.getAddEventListenerArgs();

      addEventListenerCallsArgs[0].callback(eventArg);

      const isCompositionStarted = composition.isCompositionInProgress();

      expect(isCompositionStarted).toStrictEqual(true);
    });

    it('isCompositionInProgress should return false when composition is ended', function () {
      const { addEventListenerCallsArgs } = scrollMock.getAddEventListenerArgs();

      addEventListenerCallsArgs[0].callback(eventArg);
      addEventListenerCallsArgs[1].callback(eventArg);

      const isCompositionStarted = composition.isCompositionInProgress();

      expect(isCompositionStarted).toStrictEqual(false);
    });
  });
});
