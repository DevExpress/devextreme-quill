import Quill from '../../../core/quill';
import { initialize } from '../../helpers/unit';

describe('Emitter', function () {
  let quill;

  it('handleDOM is called on event handling', function () {
    quill = initialize(Quill, '');
    vi.spyOn(quill.emitter, 'handleDOM').mockImplementation(() => {});

    const event = new Event('click');
    document.dispatchEvent(event);

    expect(quill.emitter.handleDOM).toHaveBeenCalledWith(event);
  });

  it('handleDOM is called on event handling if quill container is in shadowDOM', function () {
    const shadowContainer = document.body.appendChild(document.createElement('div'));
    try {
      shadowContainer.attachShadow({ mode: 'open' });
      shadowContainer.shadowRoot.innerHTML = '<div></div>';
      const quillContainer = shadowContainer.shadowRoot.querySelector('div');

      quill = initialize(Quill, '', quillContainer);
      vi.spyOn(quill.emitter, 'handleDOM').mockImplementation(() => {});

      const event = new Event('click', { bubbles: true });
      shadowContainer.dispatchEvent(event);

      expect(quill.emitter.handleDOM).toHaveBeenCalledWith(event);
    } finally {
      shadowContainer.remove();
    }
  });
});
