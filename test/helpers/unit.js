import isEqual from '../../utils/is_equal';
import Editor from '../../core/editor';
import Emitter from '../../core/emitter';
import Selection from '../../core/selection';
import Scroll from '../../blots/scroll';
import Quill, { globalRegistry } from '../../core/quill';

const div = document.createElement('div');
div.id = 'test-container';
document.body.appendChild(div);

window.onerror = function (msg) {
  return msg === 'Script error.';
};

export let container;

beforeEach(function () {
  div.innerHTML = '<div></div>';
  container = div.firstChild;
});

expect.extend({
  toEqualHTML: compareHTML,
  toBeApproximately: compareApproximately,
});

export function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function compareApproximately(actual, expected, tolerance) {
  const pass = Math.abs(actual - expected) <= tolerance;
  return {
    pass,
    message: () => `${actual} is ${pass ? '' : 'not'} approximately ${expected}`,
  };
}

function compareHTML(actual, expected, ignoreClassId, ignoreUI = true) {
  const [div1, div2] = [actual, expected].map(function (html) {
    if (html instanceof HTMLElement) {
      html = html.innerHTML;
    }
    const container = document.createElement('div');
    container.innerHTML = html.replace(/\n\s*/g, '');
    // Heuristic for if DOM 'fixed' our input HTML
    if (
      container.innerHTML.replace(/\s/g, '').length
      !== html.replace(/\s/g, '').length
    ) {
      console.error('Invalid markup', html);
      throw new Error('Invalid markup passed to compareHTML');
    }
    if (ignoreUI) {
      Array.from(container.querySelectorAll('.ql-ui')).forEach((node) => {
        node.remove();
      });
    }
    return container;
  });
  let ignoredAttributes = [
    'width',
    'height',
    'data-row',
    'data-tablelite-row',
    'data-table-row',
    'data-tablelite-header-row',
    'data-table-header-row',
    'data-tablelite-cell',
    'data-table-cell',
    'data-tabletextalign',
    'data-tableborder',
    'data-tablebordercolor',
    'data-tableborderstyle',
    'data-tableborderwidth',
    'data-tablewidth',
    'data-tableheight',
    'data-tablebackgroundcolor',
    'data-cellwidth',
    'data-cellheight',
    'data-cellborder',
    'data-cellbordercolor',
    'data-cellborderstyle',
    'data-cellborderwidth',
    'data-cellpadding',
    'data-cellpaddingtop',
    'data-cellpaddingbottom',
    'data-cellpaddingleft',
    'data-cellpaddingright',
    'data-cellbackgroundcolor',
    'data-celltextalign',
    'data-cellverticalalign',
    'contenteditable',
  ];
  if (ignoreClassId) {
    ignoredAttributes = ignoredAttributes.concat(['class', 'id']);
  }
  const message = compareNodes(div1, div2, ignoredAttributes);
  if (message != null) {
    console.error(div1.innerHTML);
    console.error(div2.innerHTML);
    return { pass: false, message: () => message };
  }
  return { pass: true, message: () => 'HTMLs equal' };
}

function compareNodes(node1, node2, ignoredAttributes = []) {
  if (node1.nodeType !== node2.nodeType) {
    return `Expected nodeType '${node1.nodeType}' to equal '${node2.nodeType}'`;
  }
  if (node1.nodeType === node1.ELEMENT_NODE) {
    if (node1.tagName !== node2.tagName) {
      return `Expected tagName '${node1.tagName}' to equal '${node2.tagName}'`;
    }
    const [attr1, attr2] = [node1, node2].map(function (node) {
      return Array.from(node.attributes || []).reduce(function (attr, elem) {
        if (ignoredAttributes.indexOf(elem.name) < 0) {
          attr[elem.name] = elem.name === 'style' ? elem.value.trim() : elem.value;
        }
        return attr;
      }, {});
    });
    if (!isEqual(attr1, attr2)) {
      return `Expected attributes ${JSON.stringify(attr1)} to equal ${JSON.stringify(attr2)}`;
    }
    if (node1.childNodes.length !== node2.childNodes.length) {
      return `Expected node childNodes length '${node1.childNodes.length}' to equal '${node2.childNodes.length}'`;
    }
    if (node1.childNodes.length === 0) return null;
    let message = '';
    if (
      Array.from(node1.childNodes).some(function (child1, i) {
        message = compareNodes(child1, node2.childNodes[i], ignoredAttributes);
        return message;
      })
    ) {
      return message;
    }
  } else if (node1.data !== node2.data) {
    return `Expected node text '${node1.data}' to equal '${node2.data}'`;
  }
  return null;
}

const MockComposition = {
  isCompositionInProgress: () => false,
};

export function initialize(component, html, target = container, options = {}) {
  if (typeof html === 'object') {
    target.innerHTML = html.html;
  } else {
    target.innerHTML = html.replace(/\n\s*/g, '');
  }
  if (component === HTMLElement) return target;
  if (component === Quill) return new Quill(target, options);
  const emitter = new Emitter();
  const scroll = new Scroll(globalRegistry, target, { emitter });
  if (component === Scroll) return scroll;
  if (component === Editor) return new Editor(scroll);
  const composition = options.composition || MockComposition;
  if (component === Selection) return new Selection(scroll, emitter, composition);
  if (component[0] === Editor && component[1] === Selection) {
    return [new Editor(scroll), new Selection(scroll, emitter, composition)];
  }
  return null;
}
